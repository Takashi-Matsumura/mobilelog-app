"use client";

const DEFAULT_MAX_DIMENSION = 1600;
const DEFAULT_QUALITY = 0.82;

/**
 * 撮影した画像をクライアント側でリサイズ・圧縮してから返す。
 * 現場写真は数MBになりがちで、IndexedDB の容量と将来のサーバ転送量に
 * 直結するため、保存前に長辺 DEFAULT_MAX_DIMENSION px 程度まで縮小する。
 */
export async function compressImage(
  file: Blob,
  options?: { maxDimension?: number; quality?: number },
): Promise<Blob> {
  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options?.quality ?? DEFAULT_QUALITY;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // デコードできない形式等はそのまま返す（呼び出し側で保存は続行させる）
    return file;
  }

  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  return blob ?? file;
}
