import { getDb } from "@/lib/data/indexeddb/db";
import type { ReportRepository } from "@/lib/data/report-repository";
import type { PhotoRef, WorkReport } from "@/lib/data/types";
import { workReportSchema } from "@/lib/data/schema";
import { nowIso } from "@/lib/data/util";
import { generateId } from "@/lib/utils/id";

// IndexedDB 実装（PoC）。読み戻し時は zod で検証し、壊れたレコードがあっても
// 画面全体をクラッシュさせず該当レコードだけ除外する（スキーマ変更後の
// 「一覧が真っ白」を防ぐ）。
export const indexedDbReportRepository: ReportRepository = {
  async create(input) {
    const db = await getDb();
    const id = generateId();
    const timestamp = nowIso();
    const report: WorkReport = {
      ...input,
      id,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncState: "local",
      photoIds: [],
    };
    await db.put("reports", report);
    return report;
  },

  async update(id, patch) {
    const db = await getDb();
    const existing = await db.get("reports", id);
    if (!existing) throw new Error(`report not found: ${id}`);
    const updated: WorkReport = { ...existing, ...patch, id: existing.id, updatedAt: nowIso() };
    await db.put("reports", updated);
    return updated;
  },

  async get(id) {
    const db = await getDb();
    const raw = await db.get("reports", id);
    if (!raw) return null;
    const parsed = workReportSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  },

  async list(filter) {
    const db = await getDb();
    const records = filter?.employeeId
      ? await db.getAllFromIndex("reports", "by-employee", filter.employeeId)
      : await db.getAll("reports");

    const valid = records
      .map((r) => workReportSchema.safeParse(r))
      .filter((r) => r.success)
      .map((r) => r.data)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return filter?.limit ? valid.slice(0, filter.limit) : valid;
  },

  async remove(id) {
    const db = await getDb();
    const photos = await db.getAllFromIndex("photos", "by-report", id);
    const tx = db.transaction(["reports", "photos"], "readwrite");
    await Promise.all([
      tx.objectStore("reports").delete(id),
      ...photos.map((p) => tx.objectStore("photos").delete(p.id)),
      tx.done,
    ]);
  },

  async saveDraft(draft) {
    const db = await getDb();
    await db.put("drafts", draft);
  },

  async loadDraft(employeeId) {
    const db = await getDb();
    return (await db.get("drafts", employeeId)) ?? null;
  },

  async clearDraft(employeeId) {
    const db = await getDb();
    await db.delete("drafts", employeeId);
  },

  async putPhoto(reportId, photo) {
    const db = await getDb();
    const id = generateId();
    await db.put("photos", { id, reportId, mimeType: photo.mimeType, blob: photo.blob });

    const report = await db.get("reports", reportId);
    if (report) {
      await db.put("reports", {
        ...report,
        photoIds: [...report.photoIds, id],
        updatedAt: nowIso(),
      });
    }

    const ref: PhotoRef = { id, mimeType: photo.mimeType };
    return ref;
  },

  async getPhotoBlob(photoId) {
    const db = await getDb();
    const record = await db.get("photos", photoId);
    return record?.blob ?? null;
  },

  async listPhotos(reportId) {
    const db = await getDb();
    const records = await db.getAllFromIndex("photos", "by-report", reportId);
    return records.map((r) => ({ id: r.id, mimeType: r.mimeType, remoteUrl: r.remoteUrl }));
  },
};
