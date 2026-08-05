import { NextResponse } from "next/server";

// request.url が dev サーバの内部プロキシ経由で bind アドレス（localhost）に
// 書き換わってしまう環境があるため、実際に届いた Host ヘッダから origin を
// 組み立てる。単一プロセスで直接リクエストを受ける本番構成でも安全に動く。
export function resolveOrigin(request: Request): string {
  const host = request.headers.get("host");
  if (!host) return new URL(request.url).origin;
  const proto = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.replace(":", "");
  return `${proto}://${host}`;
}

/** /s/[token] と /a/[token] の両方から使う認証エラー着地。
 *  トークンの中身やエラーの技術的詳細は一切含めず、理由コードのみ渡す。 */
export function authErrorRedirect(request: Request, reason: string): NextResponse {
  const url = new URL(`/auth/error?c=${reason}`, resolveOrigin(request));
  const res = NextResponse.redirect(url, 303);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
