import { Nfc } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/dal";
import { ReaderLoginButton } from "@/components/reader-login-button";
import { EmployeeHeader } from "@/components/employee-header";
import { RecordsList } from "@/components/report/records-list";

// トップページ = NFC / QR どちらからも到達しなかった場合の待受画面。
// 実際のログインは /s/[token] （NFCタグ or QR が指す URL）が受け持つため、
// ここには入力フォームは置かない。
//
// セッションが有効なら記録一覧をそのまま表示する（ログイン直後の画面に
// 情報量を持たせるため。ヘッダーの氏名表示とログアウト導線もここで兼ねる）。
export default async function Home() {
  const session = await getCurrentSession();

  if (session) {
    return (
      <div className="flex flex-1 flex-col">
        <EmployeeHeader employeeName={session.employeeName} />
        <RecordsList employeeId={session.employeeId} />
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
