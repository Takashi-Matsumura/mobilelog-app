function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** <input type="date"> 用の "YYYY-MM-DD"（ローカル日付）。 */
export function todayDateInputValue(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** <input type="time"> 用の "HH:mm"（ローカル時刻）。「今」ボタンで使う。 */
export function nowTimeInputValue(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DD" + "HH:mm"（ともにローカル時刻扱い）→ ISO datetime。 */
export function combineDateAndTimeToIso(dateValue: string, timeValue: string): string {
  const [y, m, d] = dateValue.split("-").map(Number);
  const [hh, mm] = timeValue.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm).toISOString();
}

/** ISO datetime → <input type="time"> 用の "HH:mm"（ローカル時刻）。下書き復元用。 */
export function isoToTimeInputValue(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 記録一覧での表示用に短くフォーマットする。 */
export function formatDateTimeJa(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
