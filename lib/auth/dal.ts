import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME, verifySession, type SessionPayload } from "@/lib/auth/session";

// Server Component / Server Action / Route Handler はすべてここを通してセッションを読む。
// proxy.ts では JWT の実検証は行わず Cookie の有無だけを見る楽観チェックにとどめ、
// 実際の検証はこの関数に一本化する。
//
// React の cache() でリクエスト内メモ化する（同一リクエスト内で複数回呼ばれても
// jwtVerify は1回しか走らない）。
export const getCurrentSession = cache(async (): Promise<SessionPayload | null> => {
  // Next.js 16: cookies() は Promise を返すため await が必須（同期アクセスは撤廃済み）
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySession(token);
});
