import Link from "next/link";
import { AlertTriangle } from "lucide-react";

const MESSAGES: Record<string, string> = {
  malformed: "カードの情報を読み取れませんでした。",
  "bad-signature": "このカードは登録されていないか、改ざんされている可能性があります。",
  "invalid-payload": "カードの情報を読み取れませんでした。",
  expired: "このカードの有効期限が切れています。管理者に再発行を依頼してください。",
  "unknown-employee": "登録されていない社員情報です。管理者にご確認ください。",
  "unknown-admin": "この管理者カードは無効です。",
  revoked: "このカードは無効化されています。新しいカードをご利用ください。",
};

const DEFAULT_MESSAGE = "ログインできませんでした。管理者にご確認ください。";

// トークンの中身やエラーの技術的詳細は一切表示しない。理由コード(c)だけを
// 人が読めるメッセージに変換する。
export default async function AuthErrorPage(props: PageProps<"/auth/error">) {
  const searchParams = await props.searchParams;
  const codeParam = searchParams.c;
  const code = Array.isArray(codeParam) ? codeParam[0] : codeParam;
  const message = (code && MESSAGES[code]) ?? DEFAULT_MESSAGE;

  return (
    <div className="flex flex-1 flex-col items-center justify-center pt-safe pb-safe px-safe bg-background text-center">
      <div
        aria-hidden
        className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-danger/10"
      >
        <AlertTriangle className="h-11 w-11 text-danger" strokeWidth={1.5} />
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-foreground">
        ログインできませんでした
      </h1>
      <p className="mt-3 max-w-xs text-base leading-7 text-foreground/70">{message}</p>

      <Link
        href="/"
        className="min-h-tap mt-8 flex w-full max-w-xs items-center justify-center rounded-xl bg-accent text-base font-semibold text-accent-foreground active:scale-[0.98]"
      >
        ログイン画面に戻る
      </Link>
    </div>
  );
}
