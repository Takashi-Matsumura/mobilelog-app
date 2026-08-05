import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/dal";
import { ReportForm } from "@/components/report/report-form";

export const metadata = {
  title: "業務記録 | 現場記録",
};

// proxy.ts が Cookie の有無だけを見た楽観チェックで通した後、ここで実際の
// セッション検証を行う（lib/auth/dal.ts に一本化）。
export default async function RecordPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/");

  return <ReportForm employeeId={session.employeeId} employeeName={session.employeeName} />;
}
