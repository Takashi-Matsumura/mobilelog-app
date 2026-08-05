"use client";

import { useActionState } from "react";
import type { NfcWriteResult, NfcWriteErrorCode } from "@/lib/nfc/tag-writer";

const ERROR_MESSAGES: Record<NfcWriteErrorCode, string> = {
  "driver-unavailable": "NFCリーダーのドライバを読み込めませんでした。サーバのログを確認してください。",
  "no-reader": "リーダーが見つかりません。RC-S300 がサーバのMacに接続されているか確認してください。",
  "no-card": "カードが検出されませんでした。リーダーにタグを載せた状態でもう一度お試しください。",
  busy: "別の書き込みが実行中です。完了後にもう一度お試しください。",
  "cc-invalid": "NDEFフォーマットされていないタグです。NTAG213/215/216 をご使用ください。",
  "read-only": "このタグは書き込みロックされています。別のタグをご使用ください。",
  "too-large": "URLがタグの容量を超えています。",
  "write-failed": "書き込みに失敗しました。タグを動かさずにもう一度お試しください。",
  "verify-failed": "書き込み後の照合に失敗しました。タグが破損している可能性があります。",
  unknown: "予期しないエラーが発生しました。",
};

type WriteAction = (prevState: NfcWriteResult | null, formData: FormData) => Promise<NfcWriteResult>;

export function NfcWriteButton({ action }: { action: WriteAction }) {
  const [state, formAction, isPending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <button
        type="submit"
        disabled={isPending}
        className="min-h-tap w-full rounded-xl bg-accent text-sm font-semibold text-accent-foreground active:scale-[0.98] disabled:opacity-50"
      >
        {isPending ? "書き込み中…（リーダーにNTAGを乗せてください）" : "このNFCカードに書き込む"}
      </button>

      {state?.ok === true && (
        <p className="rounded-lg bg-accent/10 p-3 text-xs text-accent">
          UID {state.uid} に {state.bytesWritten} バイトを書き込み、照合しました。
        </p>
      )}
      {state?.ok === false && (
        <p className="rounded-lg bg-danger/10 p-3 text-xs text-danger">
          {ERROR_MESSAGES[state.code]}
          {state.detail && <span className="block text-foreground/50">{state.detail}</span>}
        </p>
      )}
    </form>
  );
}
