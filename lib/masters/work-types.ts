import type { Choice, ChoiceOf } from "@/lib/masters/types";

// 作業種別マスタ（複数選択可）。
export const WORK_TYPES = [
  { id: "inspection", label: "定期点検" },
  { id: "breakdown", label: "故障対応" },
  { id: "repair", label: "修理" },
  { id: "installation", label: "設置・据付" },
  { id: "removal", label: "撤去" },
  { id: "adjustment", label: "調整" },
] as const satisfies readonly Choice[];

export type WorkTypeId = ChoiceOf<typeof WORK_TYPES>;
