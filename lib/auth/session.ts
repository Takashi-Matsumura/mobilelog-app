import "server-only";
import { SignJWT, jwtVerify, errors as joseErrors } from "jose";
import { env } from "@/lib/env";

// セッション（ログイン状態）は Cookie に JWT として保持する。
// カードトークンと違い NTAG のバイト制約を受けないので、自前実装のバグ
// （alg 混同、exp 検証漏れ等）を避けるため素直に jose を使う。

export const SESSION_COOKIE_NAME = "mlog_session";
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 1勤務日。漏洩時の被害窓を限定する

const secretKey = new TextEncoder().encode(env.SESSION_SECRET);

export type SessionPayload = {
  employeeId: string;
  employeeName: string;
};

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey);
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey, { algorithms: ["HS256"] });
    if (typeof payload.employeeId !== "string" || typeof payload.employeeName !== "string") {
      return null;
    }
    return { employeeId: payload.employeeId, employeeName: payload.employeeName };
  } catch (err) {
    // 期限切れ・署名不正はいずれもログイン画面への差し戻しでよいので握りつぶす
    if (err instanceof joseErrors.JOSEError) return null;
    throw err;
  }
}

/** app/s/[token]/route.ts で NextResponse.cookies.set(...) にそのまま渡す descriptor。
 *  cookies() の副作用に頼らず Route Handler のレスポンスへ直接載せるための形にしている。 */
export function sessionCookieDescriptor(token: string) {
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // 'strict' だと NFC/QR からのトップレベル遷移で Cookie が送られず
    // 常に未ログイン扱いになってしまうため 'lax' にする。
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function clearedSessionCookieDescriptor() {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
}
