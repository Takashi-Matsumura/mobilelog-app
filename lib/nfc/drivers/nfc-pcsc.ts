import "server-only";
import type { CardSession, CardTransport } from "@/lib/nfc/transport";
import { NoCardError, NoReaderError, ReaderBusyError } from "@/lib/nfc/transport";

// nfc-pcsc は Node v25.9.0 でのビルド・実機通信を実機検証済み（UID取得・
// Capability Container読み取り・6C10リトライすべて成功）。
//
// `reader.read()` / `reader.write()` の高レベルAPIは使わず、`reader.transmit()`
// による生APDU送信のみ使う（lib/nfc/apdu.ts の検証済みシーケンスに一本化するため）。
// autoProcessing はデフォルト(true)のまま使う: Step1の疎通検証で、この設定のまま
// card イベントが uid を正しく含み、かつ後続の手動 transmit() も問題なく動くことを
// 確認済み。

// リクエストごとに NFC インスタンスを生成しリークを防ぐため、同時実行だけを
// モジュールスコープのフラグで排他する。
let busy = false;

interface NfcPcscCardEvent {
  uid: string;
}

interface NfcPcscReader {
  transmit(data: Buffer, responseMaxLength: number): Promise<Buffer>;
  on(event: "card", listener: (card: NfcPcscCardEvent) => void): void;
  on(event: "error", listener: (err: Error) => void): void;
}

interface NfcPcscInstance {
  on(event: "reader", listener: (reader: NfcPcscReader) => void): void;
  on(event: "error", listener: (err: Error) => void): void;
  close(): void;
}

export function createNfcPcscSession(): CardSession {
  return {
    async withCard<T>(timeoutMs: number, fn: (transport: CardTransport) => Promise<T>): Promise<T> {
      if (busy) {
        throw new ReaderBusyError();
      }
      busy = true;

      // トップレベルでimportしない: 未ビルド環境でも next build/dev が
      // 即死せず、失敗を driver-unavailable として拾えるようにするため。
      // モジュール名を変数経由にしているのは、リテラル指定の動的importだと
      // TypeScriptがアンビエント宣言より先に実体（型無し）を解決してしまうため
      // （nfc-pcscは型定義を同梱していない）。
      const nfcPcscModuleName = "nfc-pcsc";
      const { NFC } = (await import(nfcPcscModuleName)) as { NFC: new () => NfcPcscInstance };
      const nfc = new NFC();

      try {
        return await new Promise<T>((resolve, reject) => {
          let settled = false;
          const settle = (run: () => void) => {
            if (settled) return;
            settled = true;
            run();
          };

          const readerTimeoutMs = Math.min(5000, timeoutMs);
          let cardTimer: ReturnType<typeof setTimeout> | null = null;
          const readerTimer = setTimeout(() => {
            settle(() => reject(new NoReaderError()));
          }, readerTimeoutMs);

          nfc.on("reader", (reader) => {
            clearTimeout(readerTimer);
            cardTimer = setTimeout(() => {
              settle(() => reject(new NoCardError()));
            }, timeoutMs);

            reader.on("card", (card) => {
              if (settled) return;
              if (cardTimer) clearTimeout(cardTimer);

              const transport: CardTransport = {
                uid: card.uid,
                async transmit(apdu, responseMaxLength) {
                  const res = await reader.transmit(Buffer.from(apdu), responseMaxLength);
                  return new Uint8Array(res);
                },
              };

              settle(() => {
                fn(transport).then(resolve, reject);
              });
            });

            reader.on("error", (err) => {
              settle(() => reject(err));
            });
          });

          nfc.on("error", (err) => {
            settle(() => reject(err));
          });
        });
      } finally {
        nfc.close();
        busy = false;
      }
    },
  };
}
