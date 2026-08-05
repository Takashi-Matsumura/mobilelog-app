import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { WorkReport, WorkReportDraft } from "@/lib/data/types";

export type PhotoRecord = {
  id: string;
  reportId: string;
  mimeType: string;
  remoteUrl?: string;
  blob: Blob;
};

interface MobileLogDB extends DBSchema {
  reports: {
    key: string;
    value: WorkReport;
    indexes: { "by-employee": string; "by-visitedAt": string };
  };
  drafts: {
    key: string; // employeeId（1社員1下書き）
    value: WorkReportDraft;
  };
  photos: {
    key: string;
    value: PhotoRecord;
    indexes: { "by-report": string };
  };
}

const DB_NAME = "mobilelog";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<MobileLogDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<MobileLogDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MobileLogDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const reports = db.createObjectStore("reports", { keyPath: "id" });
        reports.createIndex("by-employee", "employeeId");
        reports.createIndex("by-visitedAt", "visitedAt");

        db.createObjectStore("drafts", { keyPath: "employeeId" });

        const photos = db.createObjectStore("photos", { keyPath: "id" });
        photos.createIndex("by-report", "reportId");
      },
    });
  }
  return dbPromise;
}
