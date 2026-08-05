import type { MetadataRoute } from "next";

// PWA manifest（ホーム画面追加 → standalone 表示のみが目的。
// Service Worker / オフラインキャッシュは PoC 対象外。
//
// NOTE: icons は PoC 段階のプレースホルダとして favicon.ico を流用している。
// 本番投入前に 192x192 / 512x512 の maskable アイコンを用意して差し替えること。
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "現場記録",
    short_name: "現場記録",
    description: "NFCカードをかざして起動する社外業務記録アプリ",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
