import "server-only";
import { cache } from "react";
import type { EmployeeRepository } from "@/lib/data/employee-repository";
import { sqliteEmployeeRepository } from "@/lib/data/sqlite/employee-repository";

// cardSeq: カードの発行世代。再発行のたびに +1 すると、この値より小さい
// cardSeq を持つ古いトークンは lib/auth/card-token.ts の検証で自動的に
// 失効する（別途「失効リスト」を持つ必要がない）。

/** 実装の差し替え（SQLite → 他DB）はこの関数だけを変えれば済む。 */
export function getEmployeeRepository(): EmployeeRepository {
  return sqliteEmployeeRepository;
}

/** Server Component からの一覧・単体取得はリクエスト内でメモ化する（fs読みの重複を防ぐ）。 */
export const listEmployees = cache(async () => getEmployeeRepository().list());

export const findEmployee = cache(async (employeeId: string) => getEmployeeRepository().get(employeeId));

export type { Employee } from "@/lib/data/employee-repository";
