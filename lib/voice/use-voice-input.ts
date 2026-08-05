"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import type { VoiceInputStrategy } from "@/lib/voice/types";
import { createWebSpeechStrategy } from "@/lib/voice/web-speech-strategy";
import { createRecorderStrategy } from "@/lib/voice/recorder-strategy";

export type VoiceInputState =
  | { status: "idle" }
  | { status: "warming" }
  | { status: "ready" }
  | { status: "blocked"; reason: string }
  | { status: "listening" }
  | { status: "processing" }
  | { status: "review"; text: string }
  | { status: "empty" }
  | { status: "manual" };

type Action =
  | { type: "WARM_UP_START" }
  | { type: "WARM_UP_READY" }
  | { type: "WARM_UP_BLOCKED"; reason: string }
  | { type: "PRESS" }
  | { type: "PROCESSING" }
  | { type: "RESULT_TEXT"; text: string }
  | { type: "RESULT_EMPTY" }
  | { type: "RESULT_FAILED"; reason: string }
  | { type: "GO_MANUAL" }
  | { type: "RETRY" };

function reducer(_state: VoiceInputState, action: Action): VoiceInputState {
  switch (action.type) {
    case "WARM_UP_START":
      return { status: "warming" };
    case "WARM_UP_READY":
      return { status: "ready" };
    case "WARM_UP_BLOCKED":
      return { status: "blocked", reason: action.reason };
    case "PRESS":
      return { status: "listening" };
    case "PROCESSING":
      return { status: "processing" };
    case "RESULT_TEXT":
      return { status: "review", text: action.text };
    case "RESULT_EMPTY":
      // エラーではなく正常系の分岐として扱う。もう一度押すか、下のテキスト
      // エリアに直接キーボードで入力すればよい。
      return { status: "empty" };
    case "RESULT_FAILED":
      return { status: "blocked", reason: action.reason };
    case "GO_MANUAL":
      return { status: "manual" };
    case "RETRY":
      return { status: "ready" };
  }
}

/** push-to-talk の状態機械。Web Speech → 録音+サーバASR → 手入力の3段構成。
 *  「勝手に停止」「無音」「結果ゼロ」はすべて正常系の分岐として扱い、
 *  ユーザを詰まらせない（常にテキストエリアへの直接入力に逃げられる）。 */
export function useVoiceInput() {
  const [state, dispatch] = useReducer(reducer, { status: "idle" });
  const strategyRef = useRef<VoiceInputStrategy | null>(null);

  const warmUp = useCallback(async (preferRecorder = false) => {
    dispatch({ type: "WARM_UP_START" });
    strategyRef.current?.dispose();

    const webSpeech = createWebSpeechStrategy();
    const strategy = !preferRecorder && webSpeech.isSupported() ? webSpeech : createRecorderStrategy();
    strategyRef.current = strategy;

    if (!strategy.isSupported()) {
      dispatch({ type: "WARM_UP_BLOCKED", reason: "この端末では音声入力が使えません。" });
      return;
    }

    try {
      await strategy.warmUp();
      dispatch({ type: "WARM_UP_READY" });
    } catch {
      dispatch({
        type: "WARM_UP_BLOCKED",
        reason: "マイクの使用が許可されていません。下のキーボードから入力してください。",
      });
    }
  }, []);

  const press = useCallback(() => {
    if (!strategyRef.current) return;
    // iOS では recognition.start() をユーザジェスチャ内で同期的に呼ぶ必要があるため、
    // warmUp() 済みのタイミングでここは同期的に start() を呼ぶ。
    dispatch({ type: "PRESS" });
    navigator.vibrate?.(10);
    strategyRef.current.start();
  }, []);

  const release = useCallback(async () => {
    if (!strategyRef.current) return;
    dispatch({ type: "PROCESSING" });
    try {
      const result = await strategyRef.current.stop();
      const text = result.text.trim();
      if (text.length === 0) {
        dispatch({ type: "RESULT_EMPTY" });
      } else {
        dispatch({ type: "RESULT_TEXT", text });
      }
    } catch (err) {
      const wasWebSpeech = strategyRef.current?.id === "speech-api";
      if (wasWebSpeech) {
        // network / service-not-allowed / audio-capture: 録音方式へ自動フォールバック
        await warmUp(true);
        return;
      }
      const message = err instanceof Error && err.message === "asr-unavailable"
        ? "文字起こし機能は準備中です。下のキーボードから入力してください。"
        : "音声を認識できませんでした。下のキーボードから入力してください。";
      dispatch({ type: "RESULT_FAILED", reason: message });
    }
  }, [warmUp]);

  const cancel = useCallback(() => {
    strategyRef.current?.cancel();
    dispatch({ type: "RETRY" });
  }, []);

  const goManual = useCallback(() => {
    strategyRef.current?.cancel();
    dispatch({ type: "GO_MANUAL" });
  }, []);

  const retry = useCallback(() => {
    dispatch({ type: "RETRY" });
  }, []);

  useEffect(() => {
    return () => {
      strategyRef.current?.dispose();
    };
  }, []);

  return { state, warmUp, press, release, cancel, goManual, retry };
}
