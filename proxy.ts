import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { ADMIN_SESSION_COOKIE_NAME } from "@/lib/auth/admin-session";

// Next.js 16: middleware.ts は deprecated → proxy.ts + `proxy` という named export。
// Node.js runtime 固定（edge 不可）。
//
// ここでは JWT の実検証はしない（Cookie の有無だけを見る楽観チェック）。
// 実際の検証は各 DAL（lib/auth/dal.ts の getCurrentSession() /
// lib/auth/admin-dal.ts の getCurrentAdmin()）に一本化している
// （Next.js 公式の認証ガイドが推奨するパターン）。

function guardAdmin(request: NextRequest): NextResponse {
  if (request.cookies.has(ADMIN_SESSION_COOKIE_NAME)) {
    return NextResponse.next();
  }
  // 401 ではなく 404: 管理ページの存在自体を外部に漏らさない
  return new NextResponse(null, { status: 404 });
}

function guardSession(request: NextRequest): NextResponse {
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  if (!hasSession) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export function proxy(request: NextRequest): NextResponse {
  if (request.nextUrl.pathname.startsWith("/admin")) {
    return guardAdmin(request);
  }
  return guardSession(request);
}

export const config = {
  // /a/:path*（管理者カード着地点）と /setup/:path*（ブートストラップ）は
  // matcher に含めない。それぞれ自前でHMAC検証・?key検証を行うため、ここで
  // ガードすると自己矛盾（Cookieを発行するはずのルートがCookie不在で弾かれる）
  // が起きる。
  matcher: ["/admin/:path*", "/record/:path*", "/records/:path*"],
};
