import "server-only";
import type { TranscriptionProvider } from "@/lib/asr/types";

// ASR_PROVIDER=stub のときに使う。実際の音声認識サービスには未接続だが、
// UI 側の状態遷移（録音 → アップロード中 → 文字起こし中 → 確認）を
// ASR 未接続のまま実装・検証できるようにするためのダミー実装。
export const stubTranscriptionProvider: TranscriptionProvider = {
  id: "stub",
  async transcribe() {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return {
      text: "（サンプル文字起こし）音声を受け付けました。内容を確認し、必要に応じて修正してください。",
    };
  },
};
