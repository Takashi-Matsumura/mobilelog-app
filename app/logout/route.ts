import { NextResponse } from "next/server";
import { clearedSessionCookieDescriptor } from "@/lib/auth/session";
import { resolveOrigin } from "@/lib/http/origin";

// POST のみ受ける（GET だとリンクプリフェッチ等で意図せずログアウトしてしまう）。
export async function POST(request: Request): Promise<NextResponse> {
  const res = NextResponse.redirect(new URL("/", resolveOrigin(request)), 303);
  res.cookies.set(clearedSessionCookieDescriptor());
  return res;
}
