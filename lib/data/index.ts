import type { ReportRepository } from "@/lib/data/report-repository";
import { indexedDbReportRepository } from "@/lib/data/indexeddb/report-repository";
import { memoryReportRepository } from "@/lib/data/memory/report-repository";

let cached: ReportRepository | null = null;

/** コンポーネントは実装を直接 import せず、必ずこのファクトリ経由で取得する。
 *  実装の差し替え（IndexedDB → サーバ）はこの関数だけを変えれば済む。 */
export function getReportRepository(): ReportRepository {
  if (!cached) {
    cached = typeof indexedDB === "undefined" ? memoryReportRepository : indexedDbReportRepository;
  }
  return cached;
}

export type { ReportRepository, ReportListFilter } from "@/lib/data/report-repository";
export type { WorkReport, WorkReportInput, WorkReportDraft, PhotoRef, SyncState } from "@/lib/data/types";
