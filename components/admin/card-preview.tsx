import { toDataURL } from "qrcode";
import { estimateNdefUriRecordBytes, NTAG_CAPACITY } from "@/lib/nfc/tag-capacity";

// カードURLのQR・URL文字列・容量バッジの表示。/admin/employees/[id] と
// /admin/admin-card で共用する（旧 app/admin/cards/page.tsx から抽出）。
export async function CardPreview({ url }: { url: string }) {
  const estimatedBytes = estimateNdefUriRecordBytes(url);
  const fitsNtag213 = estimatedBytes <= NTAG_CAPACITY.NTAG213;
  const qrDataUrl = await toDataURL(url, { margin: 1, width: 220 });

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-surface p-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL のため next/image 非対応 */}
      <img
        src={qrDataUrl}
        alt="カード QR コード"
        width={200}
        height={200}
        className="rounded-lg bg-white p-2"
      />
      <p className="break-all rounded bg-background p-2 text-center font-mono text-xs text-foreground/80">
        {url}
      </p>
      <p className="text-xs">
        タグ使用量 見積もり: {estimatedBytes} バイト —{" "}
        {fitsNtag213 ? (
          <span className="text-accent">NTAG213 (144B) に収まります</span>
        ) : (
          <span className="text-danger">
            NTAG213 (144B) を超えます。NTAG215 (504B) を使用してください
          </span>
        )}
      </p>
    </div>
  );
}
