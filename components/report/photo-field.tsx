"use client";

import { useEffect, useState } from "react";
import { Camera, X } from "lucide-react";
import { compressImage } from "@/lib/media/compress";
import { generateId } from "@/lib/utils/id";

export type PendingPhoto = {
  id: string;
  blob: Blob;
  previewUrl: string;
};

type PhotoFieldProps = {
  photos: PendingPhoto[];
  onChange: (photos: PendingPhoto[]) => void;
  maxCount?: number;
};

// NOTE: iOS はカメラ使用中バックグラウンド NFC が動かない制約があるが、撮影は
// 記録フォーム（＝ NFC で既にセッション確立済み）の中で行うため実害はない。
export function PhotoField({ photos, onChange, maxCount = 5 }: PhotoFieldProps) {
  const [busy, setBusy] = useState(false);

  // アンマウント時に Blob URL を確実に解放する（メモリリーク対策）。
  useEffect(() => {
    return () => {
      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- アンマウント時のみ実行したいため意図的に空配列
  }, []);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    try {
      const remaining = maxCount - photos.length;
      const files = Array.from(fileList).slice(0, Math.max(0, remaining));
      const compressed = await Promise.all(
        files.map(async (file) => ({
          id: generateId(),
          blob: await compressImage(file),
        })),
      );
      const withPreview = compressed.map((p) => ({
        ...p,
        previewUrl: URL.createObjectURL(p.blob),
      }));
      onChange([...photos, ...withPreview]);
    } finally {
      setBusy(false);
    }
  }

  function removePhoto(id: string) {
    const target = photos.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    onChange(photos.filter((p) => p.id !== id));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {photos.map((photo) => (
          <div key={photo.id} className="relative h-20 w-20 overflow-hidden rounded-lg bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element -- Blob URL のため next/image 非対応 */}
            <img src={photo.previewUrl} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removePhoto(photo.id)}
              aria-label="写真を削除"
              className="absolute right-0.5 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        ))}

        {photos.length < maxCount && (
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-black/20 bg-surface text-xs text-foreground/60">
            {busy ? (
              "処理中…"
            ) : (
              <>
                <Camera className="h-5 w-5" strokeWidth={1.75} />
                追加
              </>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              disabled={busy}
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = ""; // 同じファイルを連続して選び直せるようにする
              }}
              className="hidden"
            />
          </label>
        )}
      </div>
      <p className="text-xs text-foreground/50">
        最大{maxCount}枚。撮影後に自動で縮小・圧縮されます。
      </p>
    </div>
  );
}
