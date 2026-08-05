import "server-only";
import { env } from "@/lib/env";

export type Admin = { id: string; name: string; cardSeq: number; active: boolean };

// 管理者カードは1枚のみ（複数管理者の発行・失効UIはスコープ外）。
// 失効させたいときは .env.local の ADMIN_CARD_SEQ を+1して再起動する
// （社員側の cardSeq と同じ仕組み。旧トークンの c が一致せず自動失効する）。
export const ADMIN: Admin = { id: "a001", name: "管理者", cardSeq: env.ADMIN_CARD_SEQ, active: true };

export function findAdmin(adminId: string): Admin | undefined {
  return adminId === ADMIN.id ? ADMIN : undefined;
}
