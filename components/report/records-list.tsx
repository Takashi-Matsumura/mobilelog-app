"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";
import { getReportRepository } from "@/lib/data";
import type { WorkReport, WorkReportDraft } from "@/lib/data/types";
import { CLIENTS } from "@/lib/masters/clients";
import { WORK_TYPES } from "@/lib/masters/work-types";
import { RESULT_STATUSES } from "@/lib/masters/result-statuses";
import { formatDateTimeJa } from "@/lib/utils/datetime";

function labelOf(choices: readonly { id: string; label: string }[], id: string): string {
  return choices.find((c) => c.id === id)?.label ?? id;
}

export function RecordsList({ employeeId }: { employeeId: string }) {
  const [reports, setReports] = useState<WorkReport[] | null>(null);
  const [draft, setDraft] = useState<WorkReportDraft | null>(null);

  useEffect(() => {
    let cancelled = false;
    const repo = getReportRepository();
    repo.list({ employeeId }).then((data) => {
      if (!cancelled) setReports(data);
    });
    repo.loadDraft(employeeId).then((data) => {
      if (!cancelled) setDraft(data);
    });
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-safe pt-safe pb-safe py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">記録一覧</h1>
        <Link
          href="/record"
          className="min-h-tap flex items-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground active:scale-[0.98]"
        >
          + 新しい記録
        </Link>
      </div>

      {draft && (
        <Link
          href="/record"
          className="flex items-center justify-between rounded-2xl border border-success/30 bg-success/10 p-4"
        >
          <div>
            <p className="text-sm font-medium text-success">下書きがあります</p>
            <p className="mt-0.5 text-xs text-foreground/60">
              {draft.clientId ? labelOf(CLIENTS, draft.clientId) : "未入力の記録"} ・ 続きから入力する
            </p>
          </div>
        </Link>
      )}

      {reports === null && <p className="text-sm text-foreground/60">読み込み中…</p>}

      {reports !== null && reports.length === 0 && (
        <div className="rounded-2xl bg-surface p-6 text-center text-sm text-foreground/60">
          まだ記録がありません。
        </div>
      )}

      <ul className="flex flex-col gap-3">
        {reports?.map((report) => (
          <li key={report.id} className="rounded-2xl bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="font-medium text-foreground">
                {labelOf(CLIENTS, report.clientId)}
              </p>
              <span className="text-xs text-foreground/60">
                {formatDateTimeJa(report.createdAt)}
              </span>
            </div>
            <p className="mt-1 text-xs text-foreground/60">
              {report.workTypeIds.map((id) => labelOf(WORK_TYPES, id)).join(" / ")}
              {" ・ "}
              {labelOf(RESULT_STATUSES, report.resultStatus)}
            </p>
            <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{report.workSummary}</p>
            {report.photoIds.length > 0 && (
              <p className="mt-2 flex items-center gap-1 text-xs text-foreground/50">
                <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                写真 {report.photoIds.length}枚
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
