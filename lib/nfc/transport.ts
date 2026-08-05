// ドライバ非依存の最小境界。nfc-pcsc / pcsc-mini / Python subprocess のどれでも
// この形に実装できる粒度にしてある。APDU手順・NDEFエンコード・照合ロジックは
// 100% この上に書き、ドライバは薄い層に留める。
export interface CardTransport {
  readonly uid: string;
  transmit(apdu: Uint8Array, responseMaxLength: number): Promise<Uint8Array>;
}

export interface CardSession {
  /** リーダーにカードが載るまで待ち、載ったら fn を実行して必ず後始末する。 */
  withCard<T>(timeoutMs: number, fn: (transport: CardTransport) => Promise<T>): Promise<T>;
}

export class NoReaderError extends Error {
  constructor() {
    super("no-reader");
    this.name = "NoReaderError";
  }
}

export class NoCardError extends Error {
  constructor() {
    super("no-card");
    this.name = "NoCardError";
  }
}

export class ReaderBusyError extends Error {
  constructor() {
    super("busy");
    this.name = "ReaderBusyError";
  }
}
