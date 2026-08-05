import "server-only";
import { env } from "@/lib/env";
import { stubTranscriptionProvider } from "@/lib/asr/stub-provider";
import type { TranscriptionProvider } from "@/lib/asr/types";

function resolveProvider(): TranscriptionProvider | null {
  switch (env.ASR_PROVIDER) {
    case "stub":
      return stubTranscriptionProvider;
    case "gateway":
      // TODO(phase5): Vercel AI Gateway 接続。呼び出し側（app/api/transcribe/route.ts）は
      // 無変更のまま、ここを差し替えるだけで有効化できる。
      return null;
    case "none":
    default:
      return null;
  }
}

/** 未接続（none / gateway 未実装）の場合は null を返す。
 *  呼び出し側は 501 を返し、クライアントは手入力へフォールバックする。 */
export async function transcribe(audio: {
  data: ArrayBuffer;
  mimeType: string;
}): Promise<{ text: string } | null> {
  const provider = resolveProvider();
  if (!provider) return null;
  return provider.transcribe(audio);
}
