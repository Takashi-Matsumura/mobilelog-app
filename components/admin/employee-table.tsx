"use client";

import Link from "next/link";
import type { Employee } from "@/lib/data/employees";

export type EmployeeRow = Employee & {
  toggleActiveAction: () => Promise<void>;
};

export function EmployeeTable({ employees }: { employees: EmployeeRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-surface">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-black/10 text-left text-xs text-foreground/60">
            <th className="p-3 font-medium">氏名</th>
            <th className="p-3 font-medium">ID</th>
            <th className="p-3 font-medium">ステータス</th>
            <th className="p-3 font-medium text-right">操作</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id} className="border-b border-black/5 last:border-0">
              <td className="p-3 align-middle">
                <span className="font-medium text-foreground">{employee.name}</span>
              </td>
              <td className="p-3 align-middle whitespace-nowrap text-xs text-foreground/60">
                {employee.id}
              </td>
              <td className="p-3 align-middle">
                <span
                  className={`rounded-full px-2 py-1 text-xs ${
                    employee.active ? "bg-accent/10 text-accent" : "bg-danger/10 text-danger"
                  }`}
                >
                  {employee.active ? "有効" : "無効"}
                </span>
              </td>
              <td className="p-3 align-middle">
                <div className="flex items-center justify-end gap-2">
                  <Link
                    href={`/admin/employees/${employee.id}`}
                    className="flex h-9 items-center rounded-lg border border-black/10 px-3 text-xs font-medium text-foreground/70 active:scale-[0.98]"
                  >
                    詳細
                  </Link>
                  <form
                    action={employee.toggleActiveAction}
                    onSubmit={(e) => {
                      if (
                        employee.active &&
                        !confirm(`${employee.name} を無効（退職扱い）にします。よろしいですか？`)
                      ) {
                        e.preventDefault();
                      }
                    }}
                  >
                    <button
                      type="submit"
                      className={`h-9 rounded-lg border px-3 text-xs font-semibold active:scale-[0.98] ${
                        employee.active
                          ? "border-danger/30 bg-danger/10 text-danger"
                          : "border-black/10 text-foreground/70"
                      }`}
                    >
                      {employee.active ? "無効化" : "有効化"}
                    </button>
                  </form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
