import type { ReportRepository } from "@/lib/data/report-repository";
import type { PhotoRef, WorkReport, WorkReportDraft } from "@/lib/data/types";
import { nowIso } from "@/lib/data/util";
import { generateId } from "@/lib/utils/id";

// indexedDB が使えない環境（SSR 等）向けのフォールバック。プロセス内メモリのみで
// 永続化はしない。通常経路ではクライアントの indexedDbReportRepository が使われる。
const reports = new Map<string, WorkReport>();
const drafts = new Map<string, WorkReportDraft>();
const photos = new Map<string, { ref: PhotoRef; reportId: string; blob: Blob }>();

export const memoryReportRepository: ReportRepository = {
  async create(input) {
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
    reports.set(id, report);
    return report;
  },

  async update(id, patch) {
    const existing = reports.get(id);
    if (!existing) throw new Error(`report not found: ${id}`);
    const updated: WorkReport = { ...existing, ...patch, id, updatedAt: nowIso() };
    reports.set(id, updated);
    return updated;
  },

  async get(id) {
    return reports.get(id) ?? null;
  },

  async list(filter) {
    let values = Array.from(reports.values());
    if (filter?.employeeId) {
      values = values.filter((r) => r.employeeId === filter.employeeId);
    }
    values.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return filter?.limit ? values.slice(0, filter.limit) : values;
  },

  async remove(id) {
    reports.delete(id);
    for (const [photoId, p] of photos) {
      if (p.reportId === id) photos.delete(photoId);
    }
  },

  async saveDraft(draft) {
    drafts.set(draft.employeeId, draft);
  },

  async loadDraft(employeeId) {
    return drafts.get(employeeId) ?? null;
  },

  async clearDraft(employeeId) {
    drafts.delete(employeeId);
  },

  async putPhoto(reportId, photo) {
    const id = generateId();
    const ref: PhotoRef = { id, mimeType: photo.mimeType };
    photos.set(id, { ref, reportId, blob: photo.blob });
    const report = reports.get(reportId);
    if (report) {
      report.photoIds = [...report.photoIds, id];
      report.updatedAt = nowIso();
    }
    return ref;
  },

  async getPhotoBlob(photoId) {
    return photos.get(photoId)?.blob ?? null;
  },

  async listPhotos(reportId) {
    return Array.from(photos.values())
      .filter((p) => p.reportId === reportId)
      .map((p) => p.ref);
  },
};
