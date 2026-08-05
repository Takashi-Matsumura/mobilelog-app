import type { Metadata, Viewport } from "next";
import "./globals.css";

// Web フォントは使わない: UI は主に日本語で、Geist は日本語グリフを持たないため
// 結局 OS 標準の日本語フォントにフォールバックする。現場は電波が不安定な想定なので、
// 効果の薄いフォントの読み込みコストを払わずシステムフォントに統一する（globals.css 参照）。

export const metadata: Metadata = {
  title: "現場記録",
  description: "NFCカードをかざして起動する社外業務記録アプリ",
};

// モバイル専用・PWA standalone 表示を前提にした viewport 設定。
// metadata.viewport / metadata.themeColor は deprecated のため、
// Next.js 16 の推奨どおり viewport export に分離する。
//
// NOTE: userScalable:false / maximumScale:1 は使わない（アクセシビリティを損なう）。
// iOS のフォーカス時自動ズームは globals.css 側で入力要素の font-size を 16px 以上に
// することで防ぐ。屋外の直射日光下での可読性を優先し colorScheme は light 固定。
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // ノッチ・ホームインジケータ領域まで描画し、env(safe-area-inset-*) で避ける
  interactiveWidget: "resizes-content", // ソフトキーボード表示時にレイアウトを縮め、下部固定バーが隠れないようにする
  colorScheme: "light",
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
