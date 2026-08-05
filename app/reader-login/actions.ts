"use server";

import { readCardUrl } from "@/lib/nfc";
import type { NfcReadResult } from "@/lib/nfc/tag-reader";

// 認証は一切ここで行わない。タグに埋め込まれたURLを取り出すだけで、
// トークンの正当性検証は遷移先の /s/[token] または /a/[token] の
// Route Handler が担う（このアクションが読み取り対象を判断する必要はない）。
export async function readCardLoginAction(
  _prevState: NfcReadResult | null,
  _formData: FormData,
): Promise<NfcReadResult> {
  return readCardUrl();
}
