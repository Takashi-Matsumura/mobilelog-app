"use client";

// カード再発行（cardSeq++）は既存カードを全て即座に失効させる不可逆な操作なので、
// 確認ダイアログを必須にする。
export function ReissueButton({ action }: { action: () => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (
          !confirm(
            "既存のカードはすべて失効します（このタグ以外のカードも含む）。よろしいですか？",
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="min-h-tap w-full rounded-xl border border-danger/30 bg-danger/10 text-sm font-semibold text-danger active:scale-[0.98]"
      >
        再発行して失効させる
      </button>
    </form>
  );
}
