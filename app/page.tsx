import Link from "next/link";
import { CheckCircle2, Nfc } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/dal";
import { ReaderLoginButton } from "@/components/reader-login-button";

// トップページ = NFC / QR どちらからも到達しなかった場合の待受画面。
// 実際のログインは /s/[token] （NFCタグ or QR が指す URL）が受け持つため、
// ここには入力フォームは置かない。
//
// セッションが有効なら「誰としてログインしているか」と主要導線を表示する。
export default async function Home() {
  const session = await getCurrentSession();

  if (session) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center pt-safe pb-safe px-safe bg-background text-center">
        <div
          aria-hidden
          className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-accent/10"
        >
          <CheckCircle2 className="h-11 w-11 text-accent" strokeWidth={1.5} />
        </div>
        <p className="text-sm text-foreground/60">ログイン中</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
          {session.employeeName} さん
        </h1>
        <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
          <Link
            href="/record"
            className="min-h-tap flex items-center justify-center rounded-xl bg-accent text-base font-semibold text-accent-foreground active:scale-[0.98]"
          >
            新しい記録
          </Link>
          <Link
            href="/records"
            className="min-h-tap flex items-center justify-center rounded-xl border border-black/10 bg-surface text-base font-medium text-foreground active:scale-[0.98]"
          >
            記録一覧
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center pt-safe pb-safe px-safe bg-background text-center">
      <div
        aria-hidden
        className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-accent/10"
      >
        <Nfc className="h-11 w-11 text-accent" strokeWidth={1.5} />
      </div>

      <h1 className="text-2xl font-semibold tracking-tight text-foreground">
        社員証カードをスマホにかざしてください
      </h1>

      <p className="mt-3 max-w-xs text-base leading-7 text-foreground/70">
        Android は自動で画面が開きます。iPhone
        はかざした後に表示される通知をタップしてください。
      </p>

      <div className="mt-10 w-full max-w-xs rounded-2xl bg-surface p-5 text-left text-sm leading-6 text-foreground/70">
        <p className="font-medium text-foreground">カードが使えないときは</p>
        <p className="mt-1">
          配布された QR コードを読み取ってください。同じ手順でログインできます。
        </p>
      </div>

      {/* 社員はスマホでNTAGをかざす（上のフロー）。この操作はNext.jsサーバに
          物理接続されたPC/SCリーダー用の導線で、主に管理者が/adminへ入るために使う
          （管理者カードなら /a/[token] 経由で /admin へ、社員カードなら通常の
          ログインへ——どちらに行くかはタグの中身次第）。 */}
      <div className="mt-6">
        <ReaderLoginButton variant="compact" />
      </div>
    </div>
  );
}
