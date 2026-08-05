"use client";

import type { VoiceInputStrategy, VoiceResult } from "@/lib/voice/types";
import { getSpeechRecognitionCtor, isIOS, isSpeechRecognitionSupported } from "@/lib/voice/support";
import { ensureMicPermission } from "@/lib/voice/mic-permission";

export function createWebSpeechStrategy(): VoiceInputStrategy {
  let recognition: SpeechRecognition | null = null;
  let finalText = "";
  let interimText = "";
  let resolveStop: ((result: VoiceResult) => void) | null = null;
  let rejectStop: ((err: Error) => void) | null = null;

  function createRecognition(): SpeechRecognition {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) throw new Error("SpeechRecognition is not supported");
    const rec = new Ctor();
    rec.lang = "ja-JP";
    rec.interimResults = true;
    // iOS の continuous は実質破綻している（マイクが止まらない・結果が返らない）ため、
    // iOS では false にして「離したら止まる」動作に寄せる。
    rec.continuous = !isIOS();
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalText += transcript;
        } else {
          interim += transcript;
        }
      }
      interimText = interim;
    };

    // 無音タイムアウトや OS 都合の自動終了は正常系として扱う（onend に一本化）。
    // network / service-not-allowed / audio-capture のみ呼び出し側にフォールバックを促す。
    rec.onerror = (event) => {
      if (
        event.error === "network" ||
        event.error === "service-not-allowed" ||
        event.error === "audio-capture"
      ) {
        rejectStop?.(new Error(event.error));
        rejectStop = null;
        resolveStop = null;
      }
    };

    rec.onend = () => {
      if (resolveStop) {
        resolveStop({ text: (finalText + interimText).trim(), source: "speech-api" });
        resolveStop = null;
        rejectStop = null;
      }
    };

    return rec;
  }

  return {
    id: "speech-api",

    isSupported() {
      return isSpeechRecognitionSupported();
    },

    async warmUp() {
      await ensureMicPermission();

      // 初回認識失敗の既知問題を緩和するための空回し1回。失敗しても致命的ではない。
      try {
        await new Promise<void>((resolve) => {
          const probe = createRecognition();
          probe.onstart = () => probe.abort();
          probe.onend = () => resolve();
          probe.onerror = () => resolve();
          probe.start();
        });
      } catch {
        // ignore
      }
    },

    start() {
      finalText = "";
      interimText = "";
      recognition = createRecognition();
      recognition.start();
    },

    stop() {
      return new Promise<VoiceResult>((resolve, reject) => {
        if (!recognition) {
          resolve({ text: "", source: "speech-api" });
          return;
        }
        resolveStop = resolve;
        rejectStop = reject;
        recognition.stop();
      });
    },

    cancel() {
      resolveStop = null;
      rejectStop = null;
      recognition?.abort();
      recognition = null;
    },

    dispose() {
      recognition?.abort();
      recognition = null;
    },
  };
}
