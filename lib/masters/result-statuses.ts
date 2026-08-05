import type { Choice, ChoiceOf } from "@/lib/masters/types";

// 作業結果ステータスマスタ（単一選択）。
export const RESULT_STATUSES = [
  { id: "completed", label: "完了" },
  { id: "partially-completed", label: "一部完了" },
  { id: "follow-up-required", label: "継続要" },
  { id: "waiting-parts", label: "部品待ち" },
  { id: "unresolved", label: "対応不可" },
] as const satisfies readonly Choice[];

export type ResultStatusId = ChoiceOf<typeof RESULT_STATUSES>;
