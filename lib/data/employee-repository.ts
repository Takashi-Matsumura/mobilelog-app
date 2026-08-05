export type Employee = {
  id: string;
  name: string;
  cardSeq: number;
  active: boolean;
};

/**
 * 社員マスタの唯一の契約。lib/data/report-repository.ts と同じ規約
 * （全メソッド async・完全シリアライズ可能）に従うが、1点だけ意図的に外している:
 *
 *   ★ ID は generateId()（UUID相当）を使わずサーバ側で採番する（tag001, tag002 …）。
 *     UUID(36文字) を使うと NTAG に焼く URL が約32バイト伸び、NTAG213(144B) の
 *     余裕を食い潰す。ID の短さがハードウェア制約に直結するため、
 *     「ID はクライアント生成」の原則よりバイト数を優先する。
 *
 * remove() は置かない。ID を再利用すると、廃棄済みの物理カードが新しい人物に
 * マップされる事故が起きる。退職は setActive(id, false) で扱う。
 */
export interface EmployeeRepository {
  list(): Promise<Employee[]>;
  get(id: string): Promise<Employee | null>;
  create(input: { name: string }): Promise<Employee>;
  updateName(id: string, name: string): Promise<Employee>;
  bumpCardSeq(id: string): Promise<Employee>;
  setActive(id: string, active: boolean): Promise<Employee>;
}

const ID_PREFIX = "tag";

export function nextEmployeeId(existing: readonly { id: string }[]): string {
  const max = existing.reduce((m, e) => {
    const n = Number.parseInt(e.id.slice(ID_PREFIX.length), 10);
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 0);
  return `${ID_PREFIX}${String(max + 1).padStart(3, "0")}`;
}
