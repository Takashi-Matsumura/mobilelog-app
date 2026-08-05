import Link from "next/link";
import { issueAdminToken } from "@/lib/auth/admin-token";
import { ADMIN } from "@/lib/data/admins";
import { env } from "@/lib/env";
import { CardPreview } from "@/components/admin/card-preview";
import { NfcWriteButton } from "@/components/admin/nfc-write-button";
import { writeAdminCardAction } from "@/app/admin/admin-card/actions";

export const metadata = { title: "管理者カード | 管理者" };
export const dynamic = "force-dynamic";

// ブートストラップ（/setup/admin-card）とスペア作成の両方で使う。
export default async function AdminCardPage() {
  const token = issueAdminToken({ adminId: ADMIN.id, cardSeq: ADMIN.cardSeq });
  const url = `${env.NEXT_PUBLIC_CARD_BASE_URL}/a/${token}`;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6">
      <Link href="/admin" className="text-sm font-medium text-accent">
        ← 一覧に戻る
      </Link>

      <h1 className="text-lg font-semibold text-foreground">管理者カード</h1>
      <CardPreview url={url} />
      <NfcWriteButton action={writeAdminCardAction} />
    </div>
  );
}
