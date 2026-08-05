import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentAdmin } from "@/lib/auth/admin-dal";

export const metadata = {
  robots: { index: false, follow: false },
};

// proxy.ts の楽観チェック（Cookie の有無だけ）に加え、ここで実際のセッション検証を
// 行う（二重防御。Next.js公式ガイドの推奨パターン）。
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-black/10 px-safe pt-safe py-3">
        <div>
          <p className="text-xs text-foreground/60">管理者</p>
          <p className="text-sm font-semibold text-foreground">{admin.adminName}</p>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/admin" className="text-foreground/70 underline">
            一覧
          </Link>
          <Link href="/admin/employees/new" className="text-foreground/70 underline">
            新規登録
          </Link>
          <Link href="/admin/admin-card" className="text-foreground/70 underline">
            管理者カード
          </Link>
          <form action="/admin/logout" method="post">
            <button type="submit" className="text-danger underline">
              ログアウト
            </button>
          </form>
        </nav>
      </header>
      <main className="flex flex-1 flex-col px-safe pb-safe">{children}</main>
    </div>
  );
}
