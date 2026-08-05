import type { CardTransport } from "@/lib/nfc/transport";

const RESPONSE_BUFFER_SIZE = 256; // 受信バッファは常に余裕を持たせる（APDUのLeバイトとは別概念）

export class ApduError extends Error {
  readonly sw1: number;
  readonly sw2: number;

  constructor(sw1: number, sw2: number) {
    super(`APDU failed: SW=${sw1.toString(16).padStart(2, "0")}${sw2.toString(16).padStart(2, "0")}`);
    this.name = "ApduError";
    this.sw1 = sw1;
    this.sw2 = sw2;
  }
}

export const GET_UID = Uint8Array.of(0xff, 0xca, 0x00, 0x00, 0x00);

export function readBinary(page: number, len = 0x10): Uint8Array {
  return Uint8Array.of(0xff, 0xb0, 0x00, page, len);
}

export function updateBinary(page: number, fourBytes: Uint8Array): Uint8Array {
  if (fourBytes.length !== 4) {
    throw new Error("updateBinary はちょうど4バイトを要求します");
  }
  return Uint8Array.of(0xff, 0xd6, 0x00, page, 0x04, ...fourBytes);
}

function statusWord(res: Uint8Array): { sw1: number; sw2: number } {
  return { sw1: res[res.length - 2], sw2: res[res.length - 1] };
}

/**
 * APDUを送信しSWを検査する。SW=6CXX（Wrong Length）の場合、正しい長さ(XX)で
 * 1回だけ自動的に再送する。
 *
 * ★ RC-S300実機の癖: Read Binary で Le=4 を指定すると SW=6C10 を返す
 *   （NTAG の READ コマンドが常に16バイト=4ページ分を返すため）。正しい長さ
 *   0x10 で再送すると通る。Update Binary（Le なしの case-3 APDU）はこの問題を
 *   起こさない。Python(pyscard) / Node(nfc-pcsc) の両方で実機確認済み。
 */
export async function send(transport: CardTransport, apdu: Uint8Array): Promise<Uint8Array> {
  let res = await transport.transmit(apdu, RESPONSE_BUFFER_SIZE);
  let { sw1, sw2 } = statusWord(res);
  if (sw1 === 0x90 && sw2 === 0x00) return res.subarray(0, res.length - 2);

  if (sw1 === 0x6c) {
    const retryApdu = Uint8Array.of(apdu[0], apdu[1], apdu[2], apdu[3], sw2);
    res = await transport.transmit(retryApdu, RESPONSE_BUFFER_SIZE);
    ({ sw1, sw2 } = statusWord(res));
    if (sw1 === 0x90 && sw2 === 0x00) return res.subarray(0, res.length - 2);
  }

  throw new ApduError(sw1, sw2);
}
