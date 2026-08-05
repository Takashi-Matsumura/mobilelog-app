"use server";

import { getCurrentAdmin } from "@/lib/auth/admin-dal";
import { issueAdminToken } from "@/lib/auth/admin-token";
import { ADMIN } from "@/lib/data/admins";
import { env } from "@/lib/env";
import { writeCardUrl } from "@/lib/nfc";
import type { NfcWriteResult } from "@/lib/nfc/tag-writer";

export async function writeAdminCardAction(
  _prevState: NfcWriteResult | null,
  _formData: FormData,
): Promise<NfcWriteResult> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error("認証が必要です。管理者カードで再ログインしてください。");
  }

  const token = issueAdminToken({ adminId: ADMIN.id, cardSeq: ADMIN.cardSeq });
  const url = `${env.NEXT_PUBLIC_CARD_BASE_URL}/a/${token}`;
  return writeCardUrl(url);
}
