import { CreditCard } from "lucide-react";
import { ReaderLoginButton } from "@/components/reader-login-button";

export const metadata = {
  title: "PCリーダーでログイン | 現場記録",
  robots: { index: false, follow: false },
};

// スマホのNFCではなく、Next.jsサーバに物理接続されたPC/SCリーダー（RC-S300等）で
// カードを読み取ってログインするための入口。社員カード・管理者カードのどちらでも
// 使える（読み取ったURLへそのまま遷移するだけで、検証は遷移先に委ねる）。
//
// proxy.ts の matcher 対象外（未ログイン状態でアクセスする入口のため）。
export default function ReaderLoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-6 px-safe pt-safe pb-safe text-center">
      <div
        aria-hidden
        className="flex h-24 w-24 items-center justify-center rounded-full bg-accent/10"
      >
        <CreditCard className="h-11 w-11 text-accent" strokeWidth={1.5} />
      </div>
      <div>
        <h1 className="text-xl font-semibold text-foreground">PCリーダーでログイン</h1>
        <p className="mt-2 text-sm leading-6 text-foreground/70">
          サーバに接続されたNFCリーダーにカードを乗せてから、下のボタンを押してください。
        </p>
      </div>
      <ReaderLoginButton />
    </div>
  );
}
