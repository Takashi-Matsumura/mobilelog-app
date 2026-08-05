// NDEF URI レコードのエンコーダ。isomorphic（"server-only" を付けない。
// tag-capacity.ts と同じくクライアントの容量見積もり表示からも呼べるようにする）。
//
// バイト構造（NFC Forum URI Record Type Definition、実機で書き込み・読み戻し検証済み）:
//   NDEFメッセージ: [0xD1, 0x01, payloadLen, 0x55('U'), abbrevCode, ...strippedUrlBytes]
//     0xD1 = MB|ME|SR|TNF(0x01 well-known), 0x01 = type長, 0x55 = 'U'(URIレコード型)
//   TLVラップ: [0x03(NDEF Message TLVタグ), len, ...NDEFメッセージ, 0xFE(終端TLV)]

// 長いプレフィックスから先に判定すること（"https://www." を "https://" として
// 誤短縮しないため）。
const URI_PREFIXES: readonly (readonly [prefix: string, code: number])[] = [
  ["https://www.", 0x02],
  ["http://www.", 0x01],
  ["https://", 0x04],
  ["http://", 0x03],
  ["tel:", 0x05],
  ["mailto:", 0x06],
];

const URI_PREFIX_BY_CODE = new Map(URI_PREFIXES.map(([prefix, code]) => [code, prefix]));

function splitUriPrefix(url: string): { code: number; rest: string } {
  for (const [prefix, code] of URI_PREFIXES) {
    if (url.startsWith(prefix)) {
      return { code, rest: url.slice(prefix.length) };
    }
  }
  return { code: 0x00, rest: url };
}

export function encodeNdefUriRecord(url: string): Uint8Array {
  const { code, rest } = splitUriPrefix(url);
  const restBytes = new TextEncoder().encode(rest);
  const payloadLen = 1 + restBytes.length; // abbrevCodeバイト + 残りのURL

  if (payloadLen > 255) {
    throw new Error("NDEF URI レコードが長すぎます（Short Record形式の上限255バイトを超えています）");
  }

  return Uint8Array.from([0xd1, 0x01, payloadLen, 0x55, code, ...restBytes]);
}

export function wrapInNdefTlv(message: Uint8Array): Uint8Array {
  if (message.length > 254) {
    // 255以上は3バイト長TLV（03 FF hi lo）が必要だが、想定URL長では到達しないため未対応
    throw new Error("NDEF メッセージが長すぎます（3バイト長TLV形式は未実装）");
  }
  return Uint8Array.from([0x03, message.length, ...message, 0xfe]);
}

/** TLVを4バイト単位のページに分割する。末尾は0x00でパディング。 */
export function toPages(tlv: Uint8Array): Uint8Array[] {
  const paddedLength = tlv.length + ((4 - (tlv.length % 4)) % 4);
  const padded = new Uint8Array(paddedLength);
  padded.set(tlv);

  const pages: Uint8Array[] = [];
  for (let i = 0; i < padded.length; i += 4) {
    pages.push(padded.subarray(i, i + 4));
  }
  return pages;
}

/** NDEF URI レコードとしてタグに書き込んだ場合の実消費バイト数（TLVラップ込み）。 */
export function ndefUriTagBytes(url: string): number {
  return wrapInNdefTlv(encodeNdefUriRecord(url)).length;
}

// --- 読み取り（デコード）。書き込みの逆変換。PCリーダーでタグを読み、
// 埋め込まれたURLへブラウザを遷移させる用途（app/reader-login）で使う。

export function decodeNdefUriRecord(record: Uint8Array): string {
  if (record[0] !== 0xd1 || record[3] !== 0x55) {
    throw new Error("URIレコードではありません");
  }
  const abbrevCode = record[4];
  const prefix = URI_PREFIX_BY_CODE.get(abbrevCode) ?? "";
  const restBytes = record.subarray(5);
  return prefix + new TextDecoder().decode(restBytes);
}

export function unwrapNdefTlv(tlv: Uint8Array): Uint8Array {
  if (tlv[0] !== 0x03) {
    throw new Error("NDEF Message TLVが見つかりません");
  }
  const length = tlv[1];
  return tlv.subarray(2, 2 + length);
}

export function decodeNdefUriFromTlv(tlv: Uint8Array): string {
  return decodeNdefUriRecord(unwrapNdefTlv(tlv));
}
