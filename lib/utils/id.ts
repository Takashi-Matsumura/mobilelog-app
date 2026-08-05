/**
 * ローカルで一意な ID を生成する。
 *
 * `crypto.randomUUID()` は secure context（HTTPS または localhost）でのみ
 * 利用可能。Tailscale 経由の `http://` アクセスなど secure context でない
 * 環境でも、ここで生成する ID はセッショントークンのような機密情報ではなく
 * 単なるローカルの一意キーなので、暗号学的な乱雑性を要求せず動かし続ける。
 */
export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
