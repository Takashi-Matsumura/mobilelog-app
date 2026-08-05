import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/lib/env";

// NTAG に書き込む URL に載せるカードトークン。
//
// JWT ではなく自前のコンパクト形式を使う理由: NTAG213 のユーザメモリは 144 バイト
// しかなく、JWT はヘッダ + フル256bit署名で約80文字も余計に消費してしまう。
// ここは長さがそのまま焼けるかどうかを左右するため、自前形式が正当化される。
//
//   token = base64url(JSON payload) + "." + base64url(HMAC-SHA256 の先頭16byte)
//
// セッション（Cookie）側は長さ制約が無いので lib/auth/session.ts で jose の JWT を使う。

const SIGNATURE_BYTES = 16; // 128bit に切り詰め。文字数節約のためフル256bitは使わない
const MAX_TOKEN_LENGTH = 512; // 明らかに不正な長大トークンを弾く

const payloadSchema = z.object({
  v: z.literal(1),
  e: z.string().min(1), // employeeId
  c: z.number().int().nonnegative(), // cardSeq
  t: z.number().int().nonnegative(), // 発行時刻（Unix 分）
});

export type CardTokenPayload = z.infer<typeof payloadSchema>;

export type CardTokenVerifyResult =
  | { ok: true; payload: CardTokenPayload }
  | { ok: false; reason: "malformed" | "bad-signature" | "invalid-payload" };

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64url");
}

function sign(payloadB64: string): Buffer {
  return createHmac("sha256", env.HMAC_SECRET)
    .update(payloadB64)
    .digest()
    .subarray(0, SIGNATURE_BYTES);
}

/** カード発行時（管理ページ）に使う。現在時刻を "分" に丸めて payload に埋める。 */
export function issueCardToken(input: { employeeId: string; cardSeq: number }): string {
  const payload: CardTokenPayload = {
    v: 1,
    e: input.employeeId,
    c: input.cardSeq,
    t: Math.floor(Date.now() / 60_000),
  };
  const payloadB64 = base64url(JSON.stringify(payload));
  const sig = base64url(sign(payloadB64));
  return `${payloadB64}.${sig}`;
}

/** NFC/QR 着地点（app/s/[token]/route.ts）で使う。署名とペイロード形式のみを見る。
 *  社員の存在確認・cardSeq 一致・有効期限は呼び出し側（route.ts）で行う。 */
export function verifyCardToken(token: string): CardTokenVerifyResult {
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

  // 長さが違う場合 timingSafeEqual は例外を投げるため先に確認する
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

/** 発行から CARD_MAX_AGE_DAYS を超えていないか。 */
export function isCardTokenExpired(payload: CardTokenPayload): boolean {
  const issuedAtMs = payload.t * 60_000;
  const maxAgeMs = env.CARD_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  return Date.now() - issuedAtMs > maxAgeMs;
}
