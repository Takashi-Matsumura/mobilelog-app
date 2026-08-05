import type { Choice, ChoiceOf } from "@/lib/masters/types";

// 訪問先マスタ（PoC: 仮データ）。実データに差し替える際はこの配列を直すだけでよい。
export const CLIENTS = [
  { id: "c001", label: "株式会社サンライズ物流 本社工場", shortLabel: "サンライズ物流 本社" },
  { id: "c002", label: "みなと製作所 第二工場", shortLabel: "みなと製作所 第二工場" },
  { id: "c003", label: "greenfield ロジスティクスセンター", shortLabel: "greenfieldロジ" },
  { id: "c004", label: "北浜フーズ 冷凍倉庫", shortLabel: "北浜フーズ 冷凍倉庫" },
  { id: "c005", label: "山手ビルディング 機械室", shortLabel: "山手ビル 機械室" },
  { id: "other", label: "その他（現場で入力）", shortLabel: "その他" },
] as const satisfies readonly Choice[];

export type ClientId = ChoiceOf<typeof CLIENTS>;
