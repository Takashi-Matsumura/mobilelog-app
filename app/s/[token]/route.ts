import { NextResponse } from "next/server";
import { isCardTokenExpired, verifyCardToken } from "@/lib/auth/card-token";
import { findEmployee } from "@/lib/data/employees";
import { sessionCookieDescriptor, signSession } from "@/lib/auth/session";
import { authErrorRedirect, resolveOrigin } from "@/lib/http/origin";

// NFC カード（NDEF URI レコード）または QR コードの着地点。
// Server Component ではなく Route Handler にしているのは、Cookie の書き込みが
// Server Function / Route Handler からしかできないため（cookies() の set は
// Server Component からは呼べない）。
//
// この Route Handler はアプリ全体で最もセキュリティ上重要な箇所の一つ
// （管理者版は app/a/[token]/route.ts）。失敗時の理由はエラーページの理由
// コードとしてのみ返し、トークンの中身は一切レスポンス・ログに出さない。

export async function GET(
  request: Request,
  ctx: RouteContext<"/s/[token]">,
): Promise<NextResponse> {
  // Next.js 16: params は Promise なので await が必須
  const { token } = await ctx.params;

  const verified = verifyCardToken(token);
  if (!verified.ok) {
    return authErrorRedirect(request, verified.reason);
  }
  const { payload } = verified;

  if (isCardTokenExpired(payload)) {
    return authErrorRedirect(request, "expired");
  }

  const employee = await findEmployee(payload.e);
  if (!employee || !employee.active) {
    return authErrorRedirect(request, "unknown-employee");
  }

  // カード連番が現在の発行世代と一致しない = 再発行済みの旧カード
  if (payload.c !== employee.cardSeq) {
    return authErrorRedirect(request, "revoked");
  }

  const sessionToken = await signSession({
    employeeId: employee.id,
    employeeName: employee.name,
  });

  // 303 でトップへ: GET に確実に落とし、履歴エントリを置換してトークン付き URL が
  // ブラウザ履歴に残りにくくする
  const res = NextResponse.redirect(new URL("/", resolveOrigin(request)), 303);
  res.cookies.set(sessionCookieDescriptor(sessionToken));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
