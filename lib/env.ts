import "server-only";
import { z } from "zod";

// 起動時に一度だけ環境変数を検証する。値が壊れているまま実行時に気づくのを防ぐ。
const envSchema = z.object({
  HMAC_SECRET: z.string().min(32, "HMAC_SECRET は openssl rand -hex 32 で生成してください"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET は openssl rand -hex 32 で生成してください"),
  // /setup/admin-card 専用（管理者カード紛失時の唯一の復旧経路）。
  // /admin の日常的な保護には使わない。
  ADMIN_TOKEN: z.string().min(8, "ADMIN_TOKEN は十分な長さの値にしてください"),
  NEXT_PUBLIC_CARD_BASE_URL: z.string().url(),
  CARD_MAX_AGE_DAYS: z.coerce.number().int().positive().default(400),
  ASR_PROVIDER: z.enum(["none", "stub", "gateway"]).default("stub"),
  EMPLOYEE_SQLITE_PATH: z.string().default("data/employees.db"),

  // 管理者カードトークンの署名鍵。社員用 HMAC_SECRET とは別値にすることで、
  // 片方の鍵が漏れてももう片方の偽造はできない。
  ADMIN_HMAC_SECRET: z.string().min(32, "ADMIN_HMAC_SECRET は openssl rand -hex 32 で生成してください"),
  // 管理者セッションJWTの署名鍵。社員用 SESSION_SECRET とは別値。
  ADMIN_SESSION_SECRET: z
    .string()
    .min(32, "ADMIN_SESSION_SECRET は openssl rand -hex 32 で生成してください"),
  // 管理者カードの発行世代。紛失時はこれを+1して再起動すると旧カードが自動失効する。
  ADMIN_CARD_SEQ: z.coerce.number().int().positive().default(1),
  NFC_WRITER_DRIVER: z.enum(["nfc-pcsc", "pcsc-mini", "off"]).default("nfc-pcsc"),
  NFC_WRITE_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(
    `環境変数の検証に失敗しました。.env.local を確認してください:\n${issues}`,
  );
}

export const env = parsed.data;
