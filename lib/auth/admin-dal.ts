import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE_NAME,
  verifyAdminSession,
  type AdminSessionPayload,
} from "@/lib/auth/admin-session";

// /admin 配下の Server Component / Server Action はすべてここを通して
// 管理者セッションを読む。proxy.ts では Cookie の有無だけを見る楽観チェックに
// とどめ、実際の検証はこの関数に一本化する（lib/auth/dal.ts と同じパターン）。
export const getCurrentAdmin = cache(async (): Promise<AdminSessionPayload | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminSession(token);
});
