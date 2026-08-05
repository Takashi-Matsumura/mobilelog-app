import "server-only";
import { env } from "@/lib/env";
import { writeUriToTag, type NfcWriteResult } from "@/lib/nfc/tag-writer";
import { readTagUrl, type NfcReadResult } from "@/lib/nfc/tag-reader";
import { createNfcPcscSession } from "@/lib/nfc/drivers/nfc-pcsc";
import type { CardSession } from "@/lib/nfc/transport";

function getSession(): CardSession | null {
  switch (env.NFC_WRITER_DRIVER) {
    case "nfc-pcsc":
      return createNfcPcscSession();
    case "pcsc-mini":
      // TODO: nfc-pcsc がビルドできない環境向けのフォールバック。
      // CardTransport の実装を差し替えるだけで済む設計にしてある。
      return null;
    case "off":
    default:
      return null;
  }
}

export function isNfcWriterAvailable(): boolean {
  return env.NFC_WRITER_DRIVER !== "off";
}

/** NFCカードにURLを書き込む。ドライバが未設定/未対応の場合は driver-unavailable を返す。 */
export async function writeCardUrl(url: string): Promise<NfcWriteResult> {
  const session = getSession();
  if (!session) {
    return { ok: false, code: "driver-unavailable" };
  }
  return writeUriToTag(session, url, env.NFC_WRITE_TIMEOUT_MS);
}

/** リーダーに載っているカードのURLを読み取る（PC接続リーダーでのログイン用）。
 *  社員カード・管理者カードのどちらでもよい。URL自体の正当性はここでは検証せず、
 *  呼び出し側でそのURLへ遷移させることで /s/[token] または /a/[token] の
 *  Route Handler に検証を委ねる。 */
export async function readCardUrl(): Promise<NfcReadResult> {
  const session = getSession();
  if (!session) {
    return { ok: false, code: "driver-unavailable" };
  }
  return readTagUrl(session, env.NFC_WRITE_TIMEOUT_MS);
}
