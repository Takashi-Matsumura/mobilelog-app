import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";

// 管理者カードトークン。lib/auth/card-token.ts（社員用）と同じコンパクト形式だが、
// 完全に分離するため署名鍵とpayloadのキー名を変える:
//   - 署名鍵: ADMIN_HMAC_SECRET（HMAC_SECRETとは別値）
//   - payload: {v, a: 管理者ID, c, t}（社員用は e キー。鍵が別なので署名段階で
//     弾けるが、万一.env.localの設定ミスで同じ値が入っても、zodスキーマが
//     a必須・e不可のため社員カードが管理者トークンとして解釈される経路が
//     構造的に存在しない）

const SIGNATURE_BYTES = 16;
const MAX_TOKEN_LENGTH = 512;

const payloadSchema = z.object({
  v: z.literal(1),
  a: z.string().min(1), // adminId
  c: z.number().int().nonnegative(), // cardSeq
  t: z.number().int().nonnegative(), // 発行時刻（Unix分）
});

export type AdminTokenPayload = z.infer<typeof payloadSchema>;

export type AdminTokenVerifyResult =
  | { ok: true; payload: AdminTokenPayload }
  | { ok: false; reason: "malformed" | "bad-signature" | "invalid-payload" };

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64url");
}

function sign(payloadB64: string): Buffer {
  return createHmac("sha256", env.ADMIN_HMAC_SECRET)
    .update(payloadB64)
    .digest()
    .subarray(0, SIGNATURE_BYTES);
}

export function issueAdminToken(input: { adminId: string; cardSeq: number }): string {
  const payload: AdminTokenPayload = {
    v: 1,
    a: input.adminId,
    c: input.cardSeq,
    t: Math.floor(Date.now() / 60_000),
  };
  const payloadB64 = base64url(JSON.stringify(payload));
  const sig = base64url(sign(payloadB64));
  return `${payloadB64}.${sig}`;
}

export function verifyAdminToken(token: string): AdminTokenVerifyResult {
  if (token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
    return { ok: false, reason: "malformed" };
  }

  const dotIndex = token.indexOf(".");
  if (dotIndex === -1) {
    return { ok: false, reason: "malformed" };
  }

  const payloadB64 = token.slice(0, dotIndex);
  const sigB64 = token.slice(dotIndex + 1);
  if (!payloadB64 || !sigB64) {
    return { ok: false, reason: "malformed" };
  }

  const expectedSig = sign(payloadB64);
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sigB64, "base64url");
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (actualSig.length !== expectedSig.length || !timingSafeEqual(actualSig, expectedSig)) {
    return { ok: false, reason: "bad-signature" };
  }

  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch {
    return { ok: false, reason: "malformed" };
  }

  const parsed = payloadSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, reason: "invalid-payload" };
  }

  return { ok: true, payload: parsed.data };
}

export function isAdminTokenExpired(payload: AdminTokenPayload): boolean {
  const issuedAtMs = payload.t * 60_000;
  const maxAgeMs = env.CARD_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  return Date.now() - issuedAtMs > maxAgeMs;
}
