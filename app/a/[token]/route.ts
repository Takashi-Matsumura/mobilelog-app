import { NextResponse } from "next/server";
import { isAdminTokenExpired, verifyAdminToken } from "@/lib/auth/admin-token";
import { findAdmin } from "@/lib/data/admins";
import { adminSessionCookieDescriptor, signAdminSession } from "@/lib/auth/admin-session";
import { authErrorRedirect, resolveOrigin } from "@/lib/http/origin";

// 管理者カード（NDEF URI レコード）または QR コードの着地点。app/s/[token]/route.ts
// （社員用）のミラーだが、意図的に /admin の外に置いている: proxy.ts は
// /admin/:path* を「mlog_admin_session Cookie の有無」でガードするため、もし
// この着地点自体を /admin 配下に置くと「Cookieを発行するはずのルートが
// Cookie が無いという理由で弾かれる」チキンエッグ問題が起きる。
export async function GET(
  request: Request,
  ctx: RouteContext<"/a/[token]">,
): Promise<NextResponse> {
  const { token } = await ctx.params;

  const verified = verifyAdminToken(token);
  if (!verified.ok) {
    return authErrorRedirect(request, verified.reason);
  }
  const { payload } = verified;

  if (isAdminTokenExpired(payload)) {
    return authErrorRedirect(request, "expired");
  }

  const admin = findAdmin(payload.a);
  if (!admin || !admin.active) {
    return authErrorRedirect(request, "unknown-admin");
  }

  if (payload.c !== admin.cardSeq) {
    return authErrorRedirect(request, "revoked");
  }

  const sessionToken = await signAdminSession({ adminId: admin.id, adminName: admin.name });

  const res = NextResponse.redirect(new URL("/admin", resolveOrigin(request)), 303);
  res.cookies.set(adminSessionCookieDescriptor(sessionToken));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
