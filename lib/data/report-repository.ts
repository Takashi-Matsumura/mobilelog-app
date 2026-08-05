import type { PhotoRef, WorkReport, WorkReportDraft, WorkReportInput } from "@/lib/data/types";

export type ReportListFilter = {
  employeeId?: string;
  limit?: number;
};

/**
 * 記録データの唯一の契約。IndexedDB 実装（PoC）→ サーバ実装への差し替えを
 * 成立させるため、以下を守ること:
 *   - 全メソッド async（将来のネットワーク呼び出しと同じ形にしておく）
 *   - ID はクライアント生成（lib/utils/id.ts の generateId()）。「DB が採番する」
 *     前提を作らない。crypto.randomUUID() は secure context 限定のため、
 *     非HTTPS環境でも動くフォールバックを介して呼ぶこと
 *   - list() は素のフィルタオブジェクトのみ。特定実装のクエリ DSL を漏らさない
 *   - レコードは完全にシリアライズ可能（日時は ISO 文字列、Date/class を持たない）
 */
export interface ReportRepository {
  create(input: WorkReportInput): Promise<WorkReport>;
  update(id: string, patch: Partial<WorkReportInput>): Promise<WorkReport>;
  get(id: string): Promise<WorkReport | null>;
  list(filter?: ReportListFilter): Promise<WorkReport[]>;
  remove(id: string): Promise<void>;

  saveDraft(draft: WorkReportDraft): Promise<void>;
  loadDraft(employeeId: string): Promise<WorkReportDraft | null>;
  clearDraft(employeeId: string): Promise<void>;

  /** 写真は別ストアの Blob として保持し、レコード側は photoIds のみ持つ。 */
  putPhoto(reportId: string, photo: { blob: Blob; mimeType: string }): Promise<PhotoRef>;
  getPhotoBlob(photoId: string): Promise<Blob | null>;
  listPhotos(reportId: string): Promise<PhotoRef[]>;
}
