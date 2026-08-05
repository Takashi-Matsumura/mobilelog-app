import { timingSafeEqual } from "node:crypto";
import { notFound } from "next/navigation";
import { toDataURL } from "qrcode";
import { issueAdminToken } from "@/lib/auth/admin-token";
import { ADMIN } from "@/lib/data/admins";
import { env } from "@/lib/env";
import { estimateNdefUriRecordBytes, NTAG_CAPACITY } from "@/lib/nfc/tag-capacity";

export const metadata = {
  title: "管理者カード発行 | セットアップ",
  robots: { index: false, follow: false },
};

// このページは静的生成させない（issueAdminTokenが発行時刻を埋め込むため）。
export const dynamic = "force-dynamic";

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// 最初の管理者カードを発行するためのブートストラップ専用ページ。
// proxy.ts の matcher 対象外（/admin の外にあるため）。ADMIN_TOKEN による
// 復旧経路としてのみ機能する（/admin の日常的な保護には使わない）。
//
// 書き込みボタンはここには置かない（アクションの再認可が面倒になるため）。
// URL/QRを表示するだけで、実際の書き込みはログイン後 /admin/admin-card で行う。
export default async function SetupAdminCardPage(props: PageProps<"/setup/admin-card">) {
  const searchParams = await props.searchParams;
  const keyParam = searchParams.key;
  const key = Array.isArray(keyParam) ? keyParam[0] : keyParam;

  if (!key || !timingSafeStringEqual(key, env.ADMIN_TOKEN)) {
    notFound();
  }

  const token = issueAdminToken({ adminId: ADMIN.id, cardSeq: ADMIN.cardSeq });
  const url = `${env.NEXT_PUBLIC_CARD_BASE_URL}/a/${token}`;
  const estimatedBytes = estimateNdefUriRecordBytes(url);
  const fitsNtag213 = estimatedBytes <= NTAG_CAPACITY.NTAG213;
  const qrDataUrl = await toDataURL(url, { margin: 1, width: 240 });

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-safe pt-safe pb-safe py-8">
      <header>
        <h1 className="text-xl font-semibold text-foreground">管理者カード発行（ブートストラップ）</h1>
        <p className="mt-2 rounded-lg bg-surface p-3 text-sm leading-6 text-foreground/70">
          このURLを開く（このMacで直接、またはiPhoneでQRを読み取る）と管理者として
          ログインできます。ログイン後、
          <code className="font-mono text-foreground">/admin/admin-card</code>
          {" "}で実際のNTAGへの書き込みを行ってください。
        </p>
      </header>

      <div className="flex flex-col items-center gap-4 rounded-2xl bg-surface p-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- data URL のため next/image 非対応 */}
        <img
          src={qrDataUrl}
          alt="管理者カード QR コード"
          width={220}
          height={220}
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

      <p className="rounded-lg bg-danger/10 p-3 text-xs leading-6 text-danger">
        紛失時は <code className="font-mono">ADMIN_CARD_SEQ</code> を+1して
        devサーバを再起動すると、既存の管理者カード（このページで発行したもの含む）が
        すべて失効します。その後このページを再度開いて発行し直してください。
      </p>
    </div>
  );
}
