"use client";

import { useEffect, useRef, useState } from "react";
import type { z } from "zod";
import { useRouter } from "next/navigation";
import { getReportRepository } from "@/lib/data";
import { workReportInputSchema } from "@/lib/data/schema";
import type { WorkReportInput } from "@/lib/data/types";
import { CLIENTS, type ClientId } from "@/lib/masters/clients";
import { WORK_TYPES, type WorkTypeId } from "@/lib/masters/work-types";
import { RESULT_STATUSES, type ResultStatusId } from "@/lib/masters/result-statuses";
import { ABNORMALITY_TYPES, type AbnormalityTypeId } from "@/lib/masters/abnormality-types";
import { ChoiceGrid } from "@/components/ui/choice-grid";
import { ChoiceChips } from "@/components/ui/choice-chips";
import { Field } from "@/components/ui/field";
import { VoiceField } from "@/components/report/voice-field";
import { PhotoField, type PendingPhoto } from "@/components/report/photo-field";
import {
  combineDateAndTimeToIso,
  isoToTimeInputValue,
  nowTimeInputValue,
  todayDateInputValue,
} from "@/lib/utils/datetime";

type FormState = {
  visitedAt: string;
  clientId: ClientId | null;
  clientNote: string;
  workTypeIds: WorkTypeId[];
  startedAtTime: string;
  endedAtTime: string;
  workSummary: string;
  resultStatus: ResultStatusId | null;
  abnormalityType: AbnormalityTypeId | null;
  followUpNeeded: boolean | null;
  followUpNote: string;
  notes: string;
};

function emptyState(): FormState {
  return {
    visitedAt: todayDateInputValue(),
    clientId: null,
    clientNote: "",
    workTypeIds: [],
    startedAtTime: "",
    endedAtTime: "",
    workSummary: "",
    resultStatus: null,
    abnormalityType: null,
    followUpNeeded: null,
    followUpNote: "",
    notes: "",
  };
}

/** ドラフト保存・送信バリデーションの両方で使う。時刻が未入力の項目は省く。 */
function toCandidate(state: FormState, employeeId: string): Partial<WorkReportInput> {
  return {
    employeeId,
    visitedAt: state.visitedAt,
    clientId: state.clientId ?? undefined,
    clientNote: state.clientNote || undefined,
    workTypeIds: state.workTypeIds,
    startedAt: state.startedAtTime
      ? combineDateAndTimeToIso(state.visitedAt, state.startedAtTime)
      : undefined,
    endedAt: state.endedAtTime
      ? combineDateAndTimeToIso(state.visitedAt, state.endedAtTime)
      : undefined,
    workSummary: state.workSummary || undefined,
    resultStatus: state.resultStatus ?? undefined,
    abnormalityType: state.abnormalityType ?? undefined,
    followUpNeeded: state.followUpNeeded ?? undefined,
    followUpNote: state.followUpNote || undefined,
    notes: state.notes || undefined,
  };
}

const FIELD_LABELS: Partial<Record<keyof WorkReportInput, string>> = {
  visitedAt: "訪問日",
  clientId: "訪問先",
  workTypeIds: "作業種別",
  startedAt: "作業時間（開始）",
  endedAt: "作業時間（終了）",
  workSummary: "作業内容",
  resultStatus: "作業結果",
  abnormalityType: "異常・不具合",
  followUpNeeded: "次回対応",
};

/** zod のデフォルトメッセージ（英語・技術的）をそのまま出さず、未入力の項目名を
 *  日本語で列挙する。フィールドを1つずつ潰すのではなく一度に全部気づけるように
 *  重複を除いた全項目を返す。 */
function describeValidationError(error: z.ZodError<WorkReportInput>): string {
  const labels = Array.from(
    new Set(
      error.issues.map((issue) => {
        const key = issue.path[0] as keyof WorkReportInput;
        return FIELD_LABELS[key] ?? String(key);
      }),
    ),
  );
  return `未入力の項目があります: ${labels.join("、")}`;
}

export function ReportForm({
  employeeId,
  employeeName,
}: {
  employeeId: string;
  employeeName: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<FormState>(emptyState);
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const hydrated = useRef(false);

  // 下書きの復元（初回マウント時のみ）
  useEffect(() => {
    let cancelled = false;
    getReportRepository()
      .loadDraft(employeeId)
      .then((draft) => {
        if (cancelled || !draft) return;
        setState((prev) => ({
          ...prev,
          visitedAt: draft.visitedAt ?? prev.visitedAt,
          clientId: (draft.clientId as ClientId | undefined) ?? prev.clientId,
          clientNote: draft.clientNote ?? prev.clientNote,
          workTypeIds: (draft.workTypeIds as WorkTypeId[] | undefined) ?? prev.workTypeIds,
          startedAtTime: draft.startedAt ? isoToTimeInputValue(draft.startedAt) : prev.startedAtTime,
          endedAtTime: draft.endedAt ? isoToTimeInputValue(draft.endedAt) : prev.endedAtTime,
          workSummary: draft.workSummary ?? prev.workSummary,
          resultStatus: (draft.resultStatus as ResultStatusId | undefined) ?? prev.resultStatus,
          abnormalityType:
            (draft.abnormalityType as AbnormalityTypeId | undefined) ?? prev.abnormalityType,
          followUpNeeded: draft.followUpNeeded ?? prev.followUpNeeded,
          followUpNote: draft.followUpNote ?? prev.followUpNote,
          notes: draft.notes ?? prev.notes,
        }));
      })
      .finally(() => {
        hydrated.current = true;
      });
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  // 下書きの自動保存（デバウンス）。復元前の初期状態で上書きしないよう hydrated を待つ。
  useEffect(() => {
    if (!hydrated.current) return;
    const timer = setTimeout(() => {
      const candidate = toCandidate(state, employeeId);
      getReportRepository().saveDraft({
        ...candidate,
        employeeId,
        updatedAt: new Date().toISOString(),
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [state, employeeId]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setState((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit() {
    setErrorMessage(null);
    const candidate = toCandidate(state, employeeId);
    const parsed = workReportInputSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrorMessage(describeValidationError(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      const repo = getReportRepository();
      const report = await repo.create(parsed.data);

      // 写真は別ストアの Blob として保存する。フォーム本体の保存が先に
      // 成功していれば、写真の保存に失敗しても記録自体は残る。
      await Promise.all(
        photos.map((photo) =>
          repo.putPhoto(report.id, {
            blob: photo.blob,
            mimeType: photo.blob.type || "image/jpeg",
          }),
        ),
      );
      photos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));

      await repo.clearDraft(employeeId);
      router.push("/records");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col pt-safe px-safe">
      <header className="pb-2 pt-4">
        <p className="text-sm text-foreground/60">{employeeName} さん</p>
        <h1 className="text-lg font-semibold text-foreground">業務記録</h1>
      </header>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto pb-32 pt-2">
        <Field label="訪問日" required>
          <input
            type="date"
            value={state.visitedAt}
            onChange={(e) => setField("visitedAt", e.target.value)}
            className="min-h-tap rounded-xl border border-black/10 bg-surface px-3"
          />
        </Field>

        <Field label="訪問先" required>
          <ChoiceGrid choices={CLIENTS} value={state.clientId} onChange={(id) => setField("clientId", id)} />
        </Field>

        {state.clientId === "other" && (
          <Field label="訪問先（現場名など）">
            <VoiceField
              value={state.clientNote}
              onChange={(v) => setField("clientNote", v)}
              rows={2}
            />
          </Field>
        )}

        <Field label="作業種別（複数選択可）" required>
          <ChoiceChips
            choices={WORK_TYPES}
            values={state.workTypeIds}
            onChange={(ids) => setField("workTypeIds", ids)}
          />
        </Field>

        <Field label="作業時間" required>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={state.startedAtTime}
              onChange={(e) => setField("startedAtTime", e.target.value)}
              className="min-h-tap flex-1 rounded-xl border border-black/10 bg-surface px-3"
            />
            <button
              type="button"
              onClick={() => setField("startedAtTime", nowTimeInputValue())}
              className="min-h-tap rounded-xl border border-black/10 bg-surface px-3 text-sm font-medium active:scale-[0.98]"
            >
              開始=今
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={state.endedAtTime}
              onChange={(e) => setField("endedAtTime", e.target.value)}
              className="min-h-tap flex-1 rounded-xl border border-black/10 bg-surface px-3"
            />
            <button
              type="button"
              onClick={() => setField("endedAtTime", nowTimeInputValue())}
              className="min-h-tap rounded-xl border border-black/10 bg-surface px-3 text-sm font-medium active:scale-[0.98]"
            >
              終了=今
            </button>
          </div>
        </Field>

        <Field label="作業内容" required>
          <VoiceField
            value={state.workSummary}
            onChange={(v) => setField("workSummary", v)}
            rows={4}
            placeholder="実施した作業の内容"
          />
        </Field>

        <Field label="作業結果" required>
          <ChoiceGrid
            choices={RESULT_STATUSES}
            value={state.resultStatus}
            onChange={(id) => setField("resultStatus", id)}
          />
        </Field>

        <Field label="異常・不具合" required>
          <ChoiceGrid
            choices={ABNORMALITY_TYPES}
            value={state.abnormalityType}
            onChange={(id) => setField("abnormalityType", id)}
          />
        </Field>

        <Field label="次回対応" required>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={state.followUpNeeded === false}
              onClick={() => setField("followUpNeeded", false)}
              className={`min-h-tap rounded-xl border text-sm font-medium active:scale-[0.98] ${
                state.followUpNeeded === false
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-black/10 bg-surface text-foreground"
              }`}
            >
              不要
            </button>
            <button
              type="button"
              aria-pressed={state.followUpNeeded === true}
              onClick={() => setField("followUpNeeded", true)}
              className={`min-h-tap rounded-xl border text-sm font-medium active:scale-[0.98] ${
                state.followUpNeeded === true
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-black/10 bg-surface text-foreground"
              }`}
            >
              要
            </button>
          </div>
        </Field>

        {state.followUpNeeded && (
          <Field label="次回対応の内容">
            <VoiceField
              value={state.followUpNote}
              onChange={(v) => setField("followUpNote", v)}
              rows={3}
            />
          </Field>
        )}

        <Field label="特記事項">
          <VoiceField value={state.notes} onChange={(v) => setField("notes", v)} rows={3} />
        </Field>

        <Field label="写真">
          <PhotoField photos={photos} onChange={setPhotos} />
        </Field>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t border-black/10 bg-background px-safe pb-safe">
        {errorMessage && <p className="px-1 pt-2 text-sm text-danger">{errorMessage}</p>}
        <div className="flex gap-2 py-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="min-h-tap flex-1 rounded-xl bg-accent text-base font-semibold text-accent-foreground active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? "保存中…" : "記録を保存"}
          </button>
        </div>
      </div>
    </div>
  );
}
