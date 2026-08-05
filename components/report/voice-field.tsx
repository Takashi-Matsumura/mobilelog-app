"use client";

import { useEffect, useRef, useState } from "react";
import { Mic } from "lucide-react";
import { useVoiceInput } from "@/lib/voice/use-voice-input";

type VoiceFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
};

const STATUS_LABEL: Partial<Record<string, string>> = {
  warming: "マイクを準備しています…",
  ready: "マイクのボタンを押しながら話してください",
  listening: "話してください…（離すと確定）",
  processing: "認識しています…",
  review: "内容を確認・修正してください",
  empty: "聞き取れませんでした。もう一度お試しいただくか、下に直接入力してください",
};

/** push-to-talk の音声入力フィールド。テキストエリアは常に直接編集可能にしてあり、
 *  音声認識に頼らずキーボードだけで完結させることもできる（3段目のフォールバック）。 */
export function VoiceField({ value, onChange, placeholder, rows = 4 }: VoiceFieldProps) {
  const { state, warmUp, press, release, cancel, goManual } = useVoiceInput();
  const warmedRef = useRef(false);
  const [pendingText, setPendingText] = useState("");
  // "review" に入った瞬間の認識結果だけを pendingText に取り込みたい（以後は
  // ユーザの手直しを優先する）。effect 経由の setState はカスケード再描画の
  // 原因になるため、レンダー中に直接調整する（React 公式に推奨されるパターン。
  // ref はレンダー中に読み書きできないため state で「前回同期した値」を持つ）。
  const [syncedReviewText, setSyncedReviewText] = useState<string | null>(null);
  if (state.status === "review" && syncedReviewText !== state.text) {
    setSyncedReviewText(state.text);
    setPendingText(state.text);
  } else if (state.status !== "review" && syncedReviewText !== null) {
    setSyncedReviewText(null);
  }

  // フィールドが画面に出た時点でマイク許可を先に済ませておく。
  // pointerdown ハンドラ内で start() を同期的に呼えるようにするため。
  useEffect(() => {
    if (!warmedRef.current) {
      warmedRef.current = true;
      void warmUp();
    }
  }, [warmUp]);

  function confirmResult() {
    onChange(pendingText);
    cancel(); // -> ready
  }

  const canPress = state.status === "ready" || state.status === "empty" || state.status === "review";
  const showMicButton = state.status !== "manual";
  const statusLabel = STATUS_LABEL[state.status];

  return (
    <div className="flex flex-col gap-2">
      {showMicButton && (
        <button
          type="button"
          disabled={state.status === "warming" || state.status === "processing"}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            if (canPress) press();
          }}
          onPointerUp={() => {
            if (state.status === "listening") void release();
          }}
          onPointerCancel={() => {
            if (state.status === "listening") cancel();
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={`no-callout min-h-tap flex items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors disabled:opacity-50 ${
            state.status === "listening"
              ? "border-danger bg-danger text-white"
              : "border-accent bg-accent/10 text-accent"
          }`}
        >
          <Mic className="h-4 w-4" strokeWidth={1.75} />
          {state.status === "listening" ? "話してください（離すと確定）" : "押しながら話す"}
        </button>
      )}

      {statusLabel && <p className="text-xs text-foreground/60">{statusLabel}</p>}

      {state.status === "blocked" && <p className="text-xs text-danger">{state.reason}</p>}

      <textarea
        value={state.status === "review" ? pendingText : value}
        onChange={(e) => {
          if (state.status === "review") {
            setPendingText(e.target.value);
          } else {
            onChange(e.target.value);
          }
        }}
        placeholder={placeholder}
        rows={rows}
        className="rounded-xl border border-black/10 bg-surface p-3"
      />

      {state.status === "review" && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={confirmResult}
            className="min-h-tap flex-1 rounded-xl bg-accent text-sm font-semibold text-accent-foreground active:scale-[0.98]"
          >
            確定
          </button>
          <button
            type="button"
            onClick={cancel}
            className="min-h-tap flex-1 rounded-xl border border-black/10 bg-surface text-sm font-medium active:scale-[0.98]"
          >
            もう一度
          </button>
        </div>
      )}

      {showMicButton && (
        <button type="button" onClick={goManual} className="self-start text-xs text-foreground/50 underline">
          キーボードで入力する
        </button>
      )}
    </div>
  );
}
