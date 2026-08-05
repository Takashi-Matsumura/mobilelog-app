import { ndefUriTagBytes } from "@/lib/nfc/ndef";

// NTAG のユーザメモリ容量（バイト）。NDEF メッセージはこの中に収める必要がある。
// 実際の書き込み時はタグから読んだ Capability Container の値を正とし
// （lib/nfc/tag-writer.ts）、ここは UI 上の事前見積もりの保守的な既定値として使う。
export const NTAG_CAPACITY = {
  NTAG213: 144,
  NTAG215: 504,
  NTAG216: 888,
} as const;

export type NtagModel = keyof typeof NTAG_CAPACITY;

/**
 * NDEF URI レコードとしてタグに書き込んだ場合の実消費バイト数を見積もる。
 * lib/nfc/ndef.ts の実エンコーダに委譲しているため、実際に書き込むバイト数と
 * 常に一致する（"https://" 以外のプレフィックス短縮も正しく反映される）。
 */
export function estimateNdefUriRecordBytes(url: string): number {
  return ndefUriTagBytes(url);
}

export function fitsOnTag(url: string, model: NtagModel): boolean {
  return estimateNdefUriRecordBytes(url) <= NTAG_CAPACITY[model];
}
