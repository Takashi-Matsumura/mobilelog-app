import "server-only";
import { ApduError, readBinary, send } from "@/lib/nfc/apdu";
import { decodeNdefUriFromTlv } from "@/lib/nfc/ndef";
import { env } from "@/lib/env";
import {
  NoCardError,
  NoReaderError,
  ReaderBusyError,
  type CardSession,
  type CardTransport,
} from "@/lib/nfc/transport";

const START_PAGE = 4;

export type NfcReadErrorCode =
  | "driver-unavailable"
  | "no-reader"
  | "no-card"
  | "busy"
  | "no-ndef"
  | "unsafe-url"
  | "read-failed"
  | "unknown";

export type NfcReadResult =
  | { ok: true; url: string; uid: string }
  | { ok: false; code: NfcReadErrorCode; detail?: string };

function isAllowedCardHost(hostname: string): boolean {
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  try {
    return hostname === new URL(env.NEXT_PUBLIC_CARD_BASE_URL).hostname;
  } catch {
    return false;
  }
}

/**
 * タグの中身は物理的に書き換え可能な入力である以上、信頼できない。
 * ここで通す URL は以下すべてを満たすものに限定する:
 *   - スキームが http/https（`javascript:` 等をタグに書き込まれ、クライアント側の
 *     window.location.href 代入で実行されてしまう経路を塞ぐ。XSS対策）
 *   - ホストが localhost/127.0.0.1、または現在の NEXT_PUBLIC_CARD_BASE_URL の
 *     ホストと一致する（任意の外部サイトへ誘導されるフィッシング/オープン
 *     リダイレクトを塞ぐ。ホストを変更した場合は既存カードの再発行が必要になるが、
 *     それは意図した挙動——ホストを変えたら古いカードは信頼しない）
 *   - パスがこのアプリ自身のトークン検証ルート（/s/ または /a/）
 */
function isSafeCardUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  if (!isAllowedCardHost(parsed.hostname)) return false;
  if (!parsed.pathname.startsWith("/s/") && !parsed.pathname.startsWith("/a/")) return false;
  return true;
}

async function readNdefUrl(transport: CardTransport): Promise<string> {
  // 先頭4バイト（TLVタグ+長さ）だけ先に読み、全体のページ数を割り出す。
  const header = await send(transport, readBinary(START_PAGE, 4));
  if (header[0] !== 0x03) {
    throw new Error("no-ndef");
  }
  const messageLength = header[1];
  const totalTlvLength = 2 + messageLength + 1; // tag+len + message + terminator
  const totalPaddedLength = totalTlvLength + ((4 - (totalTlvLength % 4)) % 4);
  const pageCount = totalPaddedLength / 4;

  const raw = new Uint8Array(pageCount * 4);
  raw.set(header, 0);
  for (let i = 1; i < pageCount; i++) {
    const page = await send(transport, readBinary(START_PAGE + i, 4));
    raw.set(page.subarray(0, 4), i * 4);
  }

  return decodeNdefUriFromTlv(raw.subarray(0, totalTlvLength));
}

/** タグに書き込まれたURLを読み取る。カードの種別（社員/管理者）は問わない。
 *  トークンの正当性（署名・有効期限・失効）検証は /s/[token] や /a/[token] の
 *  Route Handler に委ねるが、URLの形式（スキーム・パス）自体はここで検証する
 *  （isSafeCardUrl 参照。タグの中身は信頼できない入力のため）。 */
export async function readTagUrl(session: CardSession, timeoutMs: number): Promise<NfcReadResult> {
  try {
    return await session.withCard(timeoutMs, async (transport) => {
      try {
        const url = await readNdefUrl(transport);
        if (!isSafeCardUrl(url)) {
          return { ok: false as const, code: "unsafe-url" as const };
        }
        return { ok: true as const, url, uid: transport.uid };
      } catch (err) {
        if (err instanceof Error && err.message === "no-ndef") {
          return { ok: false as const, code: "no-ndef" as const };
        }
        throw err;
      }
    });
  } catch (err) {
    if (err instanceof NoReaderError) return { ok: false, code: "no-reader" };
    if (err instanceof NoCardError) return { ok: false, code: "no-card" };
    if (err instanceof ReaderBusyError) return { ok: false, code: "busy" };
    if (err instanceof ApduError) return { ok: false, code: "read-failed", detail: err.message };
    return { ok: false, code: "unknown", detail: err instanceof Error ? err.message : String(err) };
  }
}
