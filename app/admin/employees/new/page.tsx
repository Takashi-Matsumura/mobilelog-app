import Link from "next/link";
import { createEmployeeAction } from "@/app/admin/employees/actions";

export const metadata = { title: "新規登録 | 管理者" };

export default function NewEmployeePage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 py-6">
      <Link href="/admin" className="text-sm font-medium text-accent">
        ← 一覧に戻る
      </Link>

      <h1 className="text-lg font-semibold text-foreground">従業員登録</h1>
      <form action={createEmployeeAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-foreground">氏名</span>
          <input
            type="text"
            name="name"
            required
            autoFocus
            className="min-h-tap rounded-xl border border-black/10 bg-surface px-3"
          />
        </label>
        <button
          type="submit"
          className="min-h-tap rounded-xl bg-accent text-base font-semibold text-accent-foreground active:scale-[0.98]"
        >
          登録
        </button>
      </form>
    </div>
  );
}
