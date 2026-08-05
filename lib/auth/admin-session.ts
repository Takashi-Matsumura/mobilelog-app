import "server-only";
import { SignJWT, jwtVerify, errors as joseErrors } from "jose";
import { env } from "@/lib/env";

// 管理者セッション。lib/auth/session.ts（社員用）と同じ jose JWT パターンだが:
//   - 署名鍵は ADMIN_SESSION_SECRET（社員用 SESSION_SECRET とは別値）
//   - TTL は4時間（社員の12時間より短縮。高権限操作のため被害窓を絞る）
//   - role: "admin" クレームを必須で持たせ、検証側でも確認する
//   - Cookie の path は "/admin"（社員フローに漏れない）

export const ADMIN_SESSION_COOKIE_NAME = "mlog_admin_session";
const ADMIN_SESSION_TTL_SECONDS = 4 * 60 * 60;

const secretKey = new TextEncoder().encode(env.ADMIN_SESSION_SECRET);

export type AdminSessionPayload = {
  adminId: string;
  adminName: string;
};

export async function signAdminSession(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({ ...payload, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_TTL_SECONDS}s`)
    .sign(secretKey);
}

export async function verifyAdminSession(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey, { algorithms: ["HS256"] });
    if (
      payload.role !== "admin" ||
      typeof payload.adminId !== "string" ||
      typeof payload.adminName !== "string"
    ) {
      return null;
    }
    return { adminId: payload.adminId, adminName: payload.adminName };
  } catch (err) {
    if (err instanceof joseErrors.JOSEError) return null;
    throw err;
  }
}

export function adminSessionCookieDescriptor(token: string) {
  return {
    name: ADMIN_SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // 'strict' だと NFC/QR からのトップレベル遷移で Cookie が送られず
    // 常に未ログイン扱いになってしまうため 'lax' にする（社員側と同じ理由）。
    sameSite: "lax" as const,
    path: "/admin",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  };
}

export function clearedAdminSessionCookieDescriptor() {
  return {
    name: ADMIN_SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/admin",
    maxAge: 0,
  };
}
