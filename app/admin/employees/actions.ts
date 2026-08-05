"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth/admin-dal";
import { getEmployeeRepository } from "@/lib/data/employees";
import { issueCardToken } from "@/lib/auth/card-token";
import { env } from "@/lib/env";
import { writeCardUrl } from "@/lib/nfc";
import type { NfcWriteResult } from "@/lib/nfc/tag-writer";

// Server Function は独立したルートではなく、使われているページへのPOSTとして
// 扱われる（Next.js公式ドキュメント）。matcherの変更やリファクタでproxyのカバーが
// 黙って外れうるため、proxyに頼らずここでも必ず認証・認可を検証する。
async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error("認証が必要です。管理者カードで再ログインしてください。");
  }
  return admin;
}

export async function createEmployeeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    throw new Error("氏名を入力してください。");
  }

  const employee = await getEmployeeRepository().create({ name });
  revalidatePath("/admin");
  redirect(`/admin/employees/${employee.id}`);
}

export async function updateEmployeeNameAction(employeeId: string, formData: FormData): Promise<void> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    throw new Error("氏名を入力してください。");
  }

  await getEmployeeRepository().updateName(employeeId, name);
  revalidatePath("/admin");
  revalidatePath(`/admin/employees/${employeeId}`);
}

export async function reissueCardAction(employeeId: string): Promise<void> {
  await requireAdmin();
  await getEmployeeRepository().bumpCardSeq(employeeId);
  revalidatePath("/admin");
  revalidatePath(`/admin/employees/${employeeId}`);
}

export async function setActiveAction(employeeId: string, active: boolean): Promise<void> {
  await requireAdmin();
  await getEmployeeRepository().setActive(employeeId, active);
  revalidatePath("/admin");
  revalidatePath(`/admin/employees/${employeeId}`);
}

export async function writeCardAction(
  employeeId: string,
  _prevState: NfcWriteResult | null,
  _formData: FormData,
): Promise<NfcWriteResult> {
  await requireAdmin();
  const employee = await getEmployeeRepository().get(employeeId);
  if (!employee) {
    return { ok: false, code: "unknown", detail: "employee not found" };
  }

  const token = issueCardToken({ employeeId: employee.id, cardSeq: employee.cardSeq });
  const url = `${env.NEXT_PUBLIC_CARD_BASE_URL}/s/${token}`;
  return writeCardUrl(url);
}
