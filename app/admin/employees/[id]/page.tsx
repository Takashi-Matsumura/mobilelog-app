import Link from "next/link";
import { notFound } from "next/navigation";
import { issueCardToken } from "@/lib/auth/card-token";
import { findEmployee } from "@/lib/data/employees";
import { env } from "@/lib/env";
import { CardPreview } from "@/components/admin/card-preview";
import { ReissueButton } from "@/components/admin/reissue-button";
import { NfcWriteButton } from "@/components/admin/nfc-write-button";
import { EmployeeNameEditor } from "@/components/admin/employee-name-editor";
import {
  reissueCardAction,
  setActiveAction,
  updateEmployeeNameAction,
  writeCardAction,
} from "@/app/admin/employees/actions";

export const dynamic = "force-dynamic";

export default async function EmployeeDetailPage(props: PageProps<"/admin/employees/[id]">) {
  const { id } = await props.params;
  const employee = await findEmployee(id);
  if (!employee) {
    notFound();
  }

  const token = issueCardToken({ employeeId: employee.id, cardSeq: employee.cardSeq });
  const url = `${env.NEXT_PUBLIC_CARD_BASE_URL}/s/${token}`;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6">
      <Link href="/admin" className="text-sm font-medium text-accent">
        ← 一覧に戻る
      </Link>

      <header>
        <p className="text-xs text-foreground/60">
          {employee.id} ・ カード世代 {employee.cardSeq}
        </p>
        <EmployeeNameEditor
          name={employee.name}
          action={updateEmployeeNameAction.bind(null, employee.id)}
        />
      </header>

      <CardPreview url={url} />

      <NfcWriteButton action={writeCardAction.bind(null, employee.id)} />

      <div className="flex flex-col gap-2">
        <ReissueButton action={reissueCardAction.bind(null, employee.id)} />
        <form action={setActiveAction.bind(null, employee.id, !employee.active)}>
          <button
            type="submit"
            className="min-h-tap w-full rounded-xl border border-black/10 bg-surface text-sm font-medium text-foreground active:scale-[0.98]"
          >
            {employee.active ? "無効にする" : "有効にする"}
          </button>
        </form>
      </div>
    </div>
  );
}
