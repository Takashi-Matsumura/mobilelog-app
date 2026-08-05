import "server-only";
import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { env } from "@/lib/env";

// node:sqlite は Node.js 組み込み（Node 22.5+）。追加のネイティブアドオン依存を
// 増やさずに済むため、better-sqlite3 等ではなくこちらを使う。
// 同期APIだが、この管理者ツールは低頻度・低並行のアクセスしか想定していないため
// 問題にならない。

let db: DatabaseSync | null = null;

function resolvePath(p: string): string {
  if (path.isAbsolute(p)) return p;
  // パスが実行時まで静的に確定しないため、Turbopackのファイルトレーサが
  // プロジェクト全体を追跡対象にしてしまう（デプロイ肥大化の原因）。
  // このモジュールはローカルSQLite永続化専用（将来DBへ移行予定）で、そもそも
  // Vercel等サーバーレス環境では意味を持たないため無視してよい。
  return path.join(/* turbopackIgnore: true */ process.cwd(), p);
}

type SeedEmployee = { id: string; name: string; cardSeq: number; active: boolean };

function seedFromFile(database: DatabaseSync): void {
  const seedPath = resolvePath("data/employees.seed.json");
  // ローカルSQLite永続化専用（本番のVercel等サーバーレス環境では意味を持たない）
  // ため、Turbopackのファイルトレーサ肥大化警告は無視してよい。
  if (!existsSync(/* turbopackIgnore: true */ seedPath)) return;

  const seed = JSON.parse(readFileSync(/* turbopackIgnore: true */ seedPath, "utf8")) as {
    employees: SeedEmployee[];
  };
  // OR IGNORE: dev の Fast Refresh / 複数ワーカーで getDb() の初回呼び出しが
  // 競合し、複数の呼び出しが同時に「テーブルが空」と判定してseedしようとしても
  // 例外で落ちないようにする（id の重複挿入を黙って無視するだけで安全）。
  const insert = database.prepare(
    "INSERT OR IGNORE INTO employees (id, name, card_seq, active) VALUES (?, ?, ?, ?)",
  );
  for (const employee of seed.employees) {
    insert.run(employee.id, employee.name, employee.cardSeq, employee.active ? 1 : 0);
  }
}

export function getDb(): DatabaseSync {
  if (db) return db;

  const dbPath = resolvePath(env.EMPLOYEE_SQLITE_PATH);
  mkdirSync(/* turbopackIgnore: true */ path.dirname(dbPath), { recursive: true });

  db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      card_seq INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1
    )
  `);

  const row = db.prepare("SELECT COUNT(*) AS count FROM employees").get() as { count: number };
  if (row.count === 0) {
    seedFromFile(db);
  }

  return db;
}
