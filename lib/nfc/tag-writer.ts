import "server-only";
import { ApduError, GET_UID, readBinary, send, updateBinary } from "@/lib/nfc/apdu";
import { encodeNdefUriRecord, toPages, wrapInNdefTlv } from "@/lib/nfc/ndef";
import { NoCardError, NoReaderError, ReaderBusyError, type CardSession, type CardTransport } from "@/lib/nfc/transport";

const START_PAGE = 4; // page 0-3 は UID/ロック/Capability Container

export type NfcWriteOk = { ok: true; uid: string; bytesWritten: number; capacityBytes: number };

export type NfcWriteErrorCode =
  | "driver-unavailable"
  | "no-reader"
  | "no-card"
  | "busy"
  | "cc-invalid"
  | "read-only"
  | "too-large"
  | "write-failed"
  | "verify-failed"
  | "unknown";

export type NfcWriteResult = NfcWriteOk | { ok: false; code: NfcWriteErrorCode; detail?: string };

class TagWriteError extends Error {
  readonly code: NfcWriteErrorCode;
  constructor(code: NfcWriteErrorCode, detail?: string) {
    super(detail ?? code);
    this.name = "TagWriteError";
    this.code = code;
  }
}

async function readCapabilityContainer(
  transport: CardTransport,
): Promise<{ capacityBytes: number; readOnly: boolean }> {
  const cc = await send(transport, readBinary(3, 4));
  if (cc[0] !== 0xe1) {
    throw new TagWriteError("cc-invalid", `magic byte = 0x${cc[0]?.toString(16)}`);
  }
  const capacityBytes = cc[2] * 8;
  const readOnly = (cc[3] & 0xf0) !== 0; // 上位ニブルが0以外なら書き込み制限あり
  return { capacityBytes, readOnly };
}

async function verifyWrittenPages(transport: CardTransport, expected: Uint8Array): Promise<boolean> {
  const totalPages = Math.ceil(expected.length / 4);
  const readBack = new Uint8Array(totalPages * 4);
  for (let i = 0; i < totalPages; i++) {
    const page = await send(transport, readBinary(START_PAGE + i, 4));
    readBack.set(page.subarray(0, 4), i * 4);
  }
  return expected.every((byte, i) => byte === readBack[i]);
}

/**
 * NDEF URI レコードをタグに書き込む。手順:
 *   1. カード待ち（タイムアウト付き）
 *   2. Capability Container 読み取り→NDEFフォーマット確認・容量取得
 *   3. NDEF TLV構築→容量超過チェック
 *   4. page4以降へページ単位で書き込み
 *   5. 読み戻して一致確認
 */
export async function writeUriToTag(
  session: CardSession,
  url: string,
  timeoutMs: number,
): Promise<NfcWriteResult> {
  try {
    return await session.withCard(timeoutMs, async (transport) => {
      const { capacityBytes, readOnly } = await readCapabilityContainer(transport);
      if (readOnly) {
        return { ok: false, code: "read-only" as const };
      }

      const tlv = wrapInNdefTlv(encodeNdefUriRecord(url));
      if (tlv.length > capacityBytes) {
        return {
          ok: false as const,
          code: "too-large" as const,
          detail: `必要 ${tlv.length}B / 空き ${capacityBytes}B`,
        };
      }

      const pages = toPages(tlv);
      for (let i = 0; i < pages.length; i++) {
        await send(transport, updateBinary(START_PAGE + i, pages[i]));
      }

      const padded = new Uint8Array(pages.length * 4);
      pages.forEach((p, i) => padded.set(p, i * 4));

      const matches = await verifyWrittenPages(transport, padded);
      if (!matches) {
        return { ok: false as const, code: "verify-failed" as const };
      }

      return {
        ok: true as const,
        uid: transport.uid,
        bytesWritten: tlv.length,
        capacityBytes,
      };
    });
  } catch (err) {
    if (err instanceof TagWriteError) {
      return { ok: false, code: err.code, detail: err.message };
    }
    if (err instanceof NoReaderError) {
      return { ok: false, code: "no-reader" };
    }
    if (err instanceof NoCardError) {
      return { ok: false, code: "no-card" };
    }
    if (err instanceof ReaderBusyError) {
      return { ok: false, code: "busy" };
    }
    if (err instanceof ApduError) {
      return { ok: false, code: "write-failed", detail: err.message };
    }
    return { ok: false, code: "unknown", detail: err instanceof Error ? err.message : String(err) };
  }
}

/** UID のみ取得する（カード検出テスト用）。 */
export async function readTagUid(session: CardSession, timeoutMs: number): Promise<string | null> {
  try {
    return await session.withCard(timeoutMs, async (transport) => {
      await send(transport, GET_UID);
      return transport.uid;
    });
  } catch {
    return null;
  }
}
