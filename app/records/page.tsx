import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/dal";
import { RecordsList } from "@/components/report/records-list";

export const metadata = {
  title: "記録一覧 | 現場記録",
};

export default async function RecordsPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/");

  return <RecordsList employeeId={session.employeeId} />;
}
