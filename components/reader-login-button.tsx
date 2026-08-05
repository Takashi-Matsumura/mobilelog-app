"use client";

import { useActionState, useEffect } from "react";
import { readCardLoginAction } from "@/app/reader-login/actions";
import type { NfcReadErrorCode } from "@/lib/nfc/tag-reader";

const ERROR_MESSAGES: Record<NfcReadErrorCode, string> = {
  "driver-unavailable": "NFCリーダーのドライバを読み込めませんでした。サーバのログを確認してください。",
  "no-reader": "リーダーが見つかりません。RC-S300 がこのMacに接続されているか確認してください。",
  "no-card": "カードが検出されませんでした。リーダーにカードを載せた状態でもう一度お試しください。",
  busy: "別の読み取り/書き込みが実行中です。完了後にもう一度お試しください。",
  "no-ndef": "このタグにはURLが書き込まれていません。管理者にカードの再発行を依頼してください。",
  "unsafe-url": "読み取った内容が不正な形式です。カードが偽造・破損している可能性があります。",
  "read-failed": "読み取りに失敗しました。カードを動かさずにもう一度お試しください。",
  unknown: "予期しないエラーが発生しました。",
};

// タグの中身は物理的に書き換え可能な信頼できない入力。サーバ側
// （lib/nfc/tag-reader.ts の isSafeCardUrl）で既に検証済みだが、多層防御として
// クライアント側でも遷移直前に同じ制約を再検証する。
// NEXT_PUBLIC_CARD_BASE_URL はビルド時にインライン化される公開env。
function isAllowedCardHost(hostname: string): boolean {
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  try {
    return hostname === new URL(process.env.NEXT_PUBLIC_CARD_BASE_URL ?? "").hostname;
  } catch {
    return false;
  }
}

function isSafeCardUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  if (!isAllowedCardHost(parsed.hostname)) return false;
  if (!parsed.pathname.startsWith("/s/") && !parsed.pathname.startsWith("/a/")) return false;
  return true;
}

type ReaderLoginButtonProps = {
  /** "primary": /reader-login の主導線。"compact": / の下部に埋め込む控えめな導線
   *  （社員向けの「スマホにかざしてください」表示と競合しないよう小さくする）。 */
  variant?: "primary" | "compact";
};

export function ReaderLoginButton({ variant = "primary" }: ReaderLoginButtonProps) {
  const [state, formAction, isPending] = useActionState(readCardLoginAction, null);
  const isCompact = variant === "compact";

  // 読み取ったURLへは、Server Action内の redirect() ではなくクライアント側の
  // 遷移で移動する。埋め込みURLの origin（Tailscale IP等）が現在アクセス中の
  // originと異なる場合があり、そのケースを問題なく扱えるようにするため。
  // 管理者カードなら /a/[token] を経由して /admin へ、社員カードなら /s/[token]
  // を経由して通常のログインへ——どちらに行くかはタグの中身次第で、このボタン
  // 自身は判断しない（/admin へ行くのは管理者カードを読んだ結果に過ぎない）。
  useEffect(() => {
    if (state?.ok && isSafeCardUrl(state.url)) {
      window.location.href = state.url;
    }
  }, [state]);

  return (
    <div className={isCompact ? "flex flex-col items-center gap-1" : "flex flex-col gap-2"}>
      <form action={formAction}>
        <button
          type="submit"
          disabled={isPending}
          className={
            isCompact
              ? "text-xs text-foreground/40 underline disabled:opacity-50"
              : "min-h-tap w-full rounded-xl bg-accent text-base font-semibold text-accent-foreground active:scale-[0.98] disabled:opacity-50"
          }
        >
          {isPending
            ? "読み取り中…（カードをリーダーに乗せてください）"
            : isCompact
              ? "このPCに接続されたリーダーでカードを読み取る"
              : "カードを読み取ってログイン"}
        </button>
      </form>

      {state?.ok === false && (
        <p
          className={
            isCompact
              ? "max-w-xs text-xs text-danger"
              : "rounded-lg bg-danger/10 p-3 text-xs text-danger"
          }
        >
          {ERROR_MESSAGES[state.code]}
          {state.detail && <span className="block text-foreground/50">{state.detail}</span>}
        </p>
      )}
    </div>
  );
}
