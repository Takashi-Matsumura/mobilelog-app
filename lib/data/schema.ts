import { z } from "zod";
import type { Choice, ChoiceOf } from "@/lib/masters/types";
import { CLIENTS } from "@/lib/masters/clients";
import { WORK_TYPES } from "@/lib/masters/work-types";
import { RESULT_STATUSES } from "@/lib/masters/result-statuses";
import { ABNORMALITY_TYPES } from "@/lib/masters/abnormality-types";

// 各マスタの id 一覧を zod の enum が要求するタプル型に変換するヘルパー。
// マスタ配列を直せば、ここを経由して WorkReportInput の型・バリデーションが自動追随する。
function idsOf<T extends readonly Choice[]>(choices: T): [ChoiceOf<T>, ...ChoiceOf<T>[]] {
  return choices.map((c) => c.id) as [ChoiceOf<T>, ...ChoiceOf<T>[]];
}

export const clientIdSchema = z.enum(idsOf(CLIENTS));
export const workTypeIdSchema = z.enum(idsOf(WORK_TYPES));
export const resultStatusIdSchema = z.enum(idsOf(RESULT_STATUSES));
export const abnormalityTypeIdSchema = z.enum(idsOf(ABNORMALITY_TYPES));

export const workReportInputSchema = z.object({
  employeeId: z.string().min(1),
  visitedAt: z.string().min(1), // "YYYY-MM-DD"
  clientId: clientIdSchema,
  clientNote: z.string().optional(),
  workTypeIds: z.array(workTypeIdSchema).min(1, "作業種別を選択してください"),
  startedAt: z.string().min(1), // ISO datetime
  endedAt: z.string().min(1), // ISO datetime
  workSummary: z.string().min(1, "作業内容を入力してください"),
  resultStatus: resultStatusIdSchema,
  abnormalityType: abnormalityTypeIdSchema,
  followUpNeeded: z.boolean(),
  followUpNote: z.string().optional(),
  notes: z.string().optional(),
});

export const workReportSchema = workReportInputSchema.extend({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  syncState: z.enum(["local", "pending", "synced", "conflict"]),
  photoIds: z.array(z.string()),
});

export const workReportDraftSchema = workReportInputSchema.partial().extend({
  employeeId: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const photoRefSchema = z.object({
  id: z.string().min(1),
  mimeType: z.string().min(1),
  remoteUrl: z.string().url().optional(),
});
