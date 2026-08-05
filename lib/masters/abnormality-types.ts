import type { Choice, ChoiceOf } from "@/lib/masters/types";

// 異常・不具合の区分マスタ（単一選択、「異常なし」を既定にする）。
export const ABNORMALITY_TYPES = [
  { id: "none", label: "異常なし" },
  { id: "mechanical", label: "機械系の異常" },
  { id: "electrical", label: "電気系の異常" },
  { id: "leak", label: "漏れ（水・油・ガス等）" },
  { id: "noise-vibration", label: "異音・異常振動" },
  { id: "other", label: "その他" },
] as const satisfies readonly Choice[];

export type AbnormalityTypeId = ChoiceOf<typeof ABNORMALITY_TYPES>;
