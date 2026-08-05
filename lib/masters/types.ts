// 選択肢マスタの共通形。個々のマスタ（clients.ts 等）はこの形の配列を
// `as const satisfies Choice[]` で宣言し、ID の union 型をそこから導出する。
// マスタの中身を直せば型とバリデーションが自動的に追随する。
export type Choice = {
  id: string;
  label: string;
  /** 大きなボタンに収めるための短縮表示。省略時は label を使う。 */
  shortLabel?: string;
};

export type ChoiceOf<T extends readonly Choice[]> = T[number]["id"];
