import type { z } from "zod";
import type {
  workReportInputSchema,
  workReportSchema,
  workReportDraftSchema,
  photoRefSchema,
} from "@/lib/data/schema";

// レコードの型は zod スキーマから導出する（単一の情報源）。
// マスタ（lib/masters/*）を直すと schema.ts 経由でここまで自動的に追随する。
export type WorkReportInput = z.infer<typeof workReportInputSchema>;
export type WorkReport = z.infer<typeof workReportSchema>;
export type WorkReportDraft = z.infer<typeof workReportDraftSchema>;
export type PhotoRef = z.infer<typeof photoRefSchema>;
export type SyncState = WorkReport["syncState"];
