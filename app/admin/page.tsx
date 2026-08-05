import Link from "next/link";
import { listEmployees } from "@/lib/data/employees";
import { env } from "@/lib/env";
import { isNfcWriterAvailable } from "@/lib/nfc";

export const metadata = { title: "従業員一覧 | 管理者" };
export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const employees = await listEmployees();
  const writerAvailable = isNfcWriterAvailable();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">従業員一覧</h1>
        <Link
          href="/admin/employees/new"
          className="min-h-tap flex items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground active:scale-[0.98]"
        >
          + 新規登録
        </Link>
      </div>

      {!writerAvailable && (
        <p className="rounded-lg bg-danger/10 p-3 text-sm leading-6 text-danger">
          このサーバはNFCリーダーに接続されていません（
          <code className="font-mono">NFC_WRITER_DRIVER=off</code>）。URL/QRの発行のみ利用できます。
        </p>
      )}

      <p className="rounded-lg bg-surface p-3 text-sm leading-6 text-foreground/70">
        カードに焼くURLの基点（
        <code className="font-mono">NEXT_PUBLIC_CARD_BASE_URL</code>）は現在{" "}
        <code className="font-mono text-foreground">{env.NEXT_PUBLIC_CARD_BASE_URL}</code>
        {" "}です。
        <strong className="text-danger">Preview デプロイの URL は使わないでください</strong>
        （デプロイのたびに変わり、カードが数日で失効します）。
      </p>

      {employees.length === 0 && (
        <div className="rounded-2xl bg-surface p-6 text-center text-sm text-foreground/60">
          まだ従業員が登録されていません。
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {employees.map((employee) => (
          <li key={employee.id}>
            <Link
              href={`/admin/employees/${employee.id}`}
              className="flex items-center justify-between rounded-2xl bg-surface p-4"
            >
              <div>
                <p className="font-medium text-foreground">{employee.name}</p>
                <p className="text-xs text-foreground/60">
                  {employee.id} ・ カード世代 {employee.cardSeq}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-1 text-xs ${
                  employee.active ? "bg-accent/10 text-accent" : "bg-danger/10 text-danger"
                }`}
              >
                {employee.active ? "有効" : "無効"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
