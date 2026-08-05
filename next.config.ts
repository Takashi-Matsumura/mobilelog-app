import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailscale 経由で iPhone 実機から dev サーバへアクセスするための許可リスト。
  // Mac の Tailscale IP（`tailscale status` で確認）。
  allowedDevOrigins: ["100.71.3.13"],
  // nfc-pcsc はネイティブアドオン（.node ファイルを実行時に探索する `bindings`
  // に依存）。Turbopack にバンドルさせるとその探索が壊れるため除外する。
  serverExternalPackages: ["nfc-pcsc", "@pokusew/pcsclite", "bindings"],
};

export default nextConfig;
