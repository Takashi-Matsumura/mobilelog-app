"use client";

import type { VoiceInputStrategy, VoiceResult } from "@/lib/voice/types";
import { isMediaRecorderSupported, pickAudioMimeType } from "@/lib/voice/support";
import { ensureMicPermission } from "@/lib/voice/mic-permission";

/** Web Speech が使えない・失敗した端末向けのフォールバック。
 *  録音した音声を /api/transcribe に送り、サーバ側で文字起こしする。 */
export function createRecorderStrategy(): VoiceInputStrategy {
  let mimeType: string | undefined;
  let activeStream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let chunks: BlobPart[] = [];
  let startPromise: Promise<void> | null = null;

  return {
    id: "server-asr",

    isSupported() {
      return isMediaRecorderSupported();
    },

    async warmUp() {
      await ensureMicPermission();
      mimeType = pickAudioMimeType();
    },

    start() {
      chunks = [];
      startPromise = navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
        activeStream = stream;
        recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) chunks.push(event.data);
        };
        recorder.start();
      });
    },

    async stop(): Promise<VoiceResult> {
      await startPromise;
      if (!recorder) return { text: "", source: "server-asr" };

      const stopped = new Promise<void>((resolve) => {
        recorder!.onstop = () => resolve();
      });
      if (recorder.state !== "inactive") recorder.stop();
      await stopped;

      activeStream?.getTracks().forEach((track) => track.stop());
      activeStream = null;

      const blob = new Blob(chunks, { type: mimeType ?? "audio/webm" });
      chunks = [];
      if (blob.size === 0) return { text: "", source: "server-asr" };

      const formData = new FormData();
      formData.append("audio", blob, "voice-input");
      const res = await fetch("/api/transcribe", { method: "POST", body: formData });

      if (res.status === 501) throw new Error("asr-unavailable");
      if (!res.ok) throw new Error("asr-failed");

      const data = (await res.json()) as { text?: string };
      return { text: data.text ?? "", source: "server-asr" };
    },

    cancel() {
      if (recorder && recorder.state !== "inactive") recorder.stop();
      activeStream?.getTracks().forEach((track) => track.stop());
      activeStream = null;
      chunks = [];
    },

    dispose() {
      activeStream?.getTracks().forEach((track) => track.stop());
      activeStream = null;
      recorder = null;
    },
  };
}
