# 現場記録アプリ（PoC）

NFCカード（NTAG）をスマートフォンにかざして起動する、社外業務記録アプリ。管理者画面から従業員登録とNFCカード発行（実書き込み）を行える。

## セットアップ

```bash
npm install
cp .env.example .env.local
```

`.env.local` の秘密鍵はすべて `openssl rand -hex 32` で生成する:

```
HMAC_SECRET, SESSION_SECRET, ADMIN_HMAC_SECRET, ADMIN_SESSION_SECRET
```

`ADMIN_TOKEN` は好きな十分に長い文字列でよい（用途は下記「管理者カードのブートストラップ」参照）。

`NEXT_PUBLIC_CARD_BASE_URL` はNFC/QR経由でスマホがアクセスする実際のURLの基点。開発中はTailscale等で払い出したIP（`http://100.x.x.x:3000`）やlocalhostを指定する。**Preview デプロイのURLは使わない**こと（デプロイのたびに変わり、焼いたカードが数日で失効する）。

```bash
npm run dev
```

## 管理者カードのブートストラップ（最初の1枚）

管理者カードは1枚のみ（複数管理者の発行・失効UIはスコープ外）。

1. `.env.local` に `ADMIN_HMAC_SECRET` / `ADMIN_SESSION_SECRET` / `ADMIN_CARD_SEQ=1` を設定
2. `http://<base>/setup/admin-card?key=<ADMIN_TOKEN>` を開く（管理者カードのURL・QRのみ表示）
3. そのURLを開く（PCで直接、またはスマホでQRスキャン）→ `/admin` へログイン
4. `/admin/admin-card` でRC-S300に載せたNTAGへ実際に書き込む
5. 紛失時は `.env.local` の `ADMIN_CARD_SEQ` を+1してdevサーバを再起動 → 旧カード（このページで発行したもの含む）がすべて失効 → 手順2から再実行

`ADMIN_TOKEN` は「`/admin` の日常的な保護」には使わない（そちらは管理者カードでのログインのみ）。この復旧経路専用の値として、パスワードマネージャ等に保管しておく。

ログイン後は物理カードが無くても `/reader-login` からPCに接続されたNFCリーダー（RC-S300等）にカードをかざして再ログインできる（社員カード・管理者カードどちらでも使える汎用の入口）。ログアウトは各画面のヘッダーから（社員は `/`、管理者は `/admin` 配下の各ページ）。

## 従業員データ（SQLite）

`data/employees.db`（**gitignore対象**。個人名を含むためコミットしない）に永続化する。Node.js組み込みの `node:sqlite`（`DatabaseSync`）を使っており、追加のネイティブアドオン依存は無い。ファイルが無い/テーブルが空の場合は `data/employees.seed.json`（架空の3名、commit対象）から自動初期化される。

`/admin` の従業員登録フォームで氏名を入力すると、`tag004`, `tag005`... のような短いIDが自動採番される（UUID等の長いIDは使わない。NTAGに焼くURLの長さに直結するため）。

**Vercel等サーバーレス環境ではこのファイルへの書き込みは永続化されない**（ローカル運用が前提。将来の本格的なDBへの移行は `lib/data/employee-repository.ts` のインターフェースの裏を差し替えるだけで済む設計）。

## NFCカードの書き込み

`/admin/employees/[id]` と `/admin/admin-card` の「このNFCカードに書き込む」ボタンから、Sony RC-S300（PC/SC対応リーダー）経由でNTAGに直接書き込める。この操作は**Next.jsサーバプロセスが動いているマシンに物理的に接続されたリーダー**を使うため、ブラウザがどの端末（Tailscale経由のスマホ等）からアクセスしていても、書き込みはサーバ側で実行される。

- ドライバは `NFC_WRITER_DRIVER` で切り替え（既定 `nfc-pcsc`）。リーダー未接続のマシンでは `NFC_WRITER_DRIVER=off` にすると書き込みUIが非表示になり、URL/QR発行のみのモードで動く
- `nfc-pcsc` はネイティブアドオン（node-gyp）。ビルドできない環境向けの代替ドライバは未実装（`lib/nfc/transport.ts` の `CardTransport` を実装すれば追加できる設計）
- 書き込み手順・APDU・NDEFエンコードは `lib/nfc/` 配下（`ndef.ts` / `apdu.ts` / `tag-writer.ts` / `tag-reader.ts`）にドライバ非依存の形で実装されている
- `/reader-login` はこの同じPC/SCリーダーでタグを**読み取って**ログインする経路。タグの中身は物理的に書き換え可能な信頼できない入力のため、読み取ったURLはスキーム（http/https）・ホスト（localhostまたは現在の`NEXT_PUBLIC_CARD_BASE_URL`）・パス（`/s/`または`/a/`）を検証してから遷移する

## アイコン

UI上のアイコンは [lucide-react](https://lucide.dev/) を使用（絵文字は使わない）。

## アーキテクチャメモ

- 社員カードと管理者カードは完全に分離した認証系（別HMAC鍵・別セッションJWT鍵・別Cookie・別着地点ルート `/s/[token]` と `/a/[token]`）
- Next.js 16 の `proxy.ts`（旧 `middleware.ts`）はCookieの有無だけを見る楽観チェックにとどめ、実検証は各DAL（`lib/auth/dal.ts` / `lib/auth/admin-dal.ts`）とServer Action内に一本化している
- 業務記録データは端末のIndexedDBに保存（`lib/data/report-repository.ts`）。従業員マスタはサーバ側SQLite。両者ともリポジトリインターフェースの裏を差し替えるだけで将来のDB移行ができる設計

## ライセンス

[MIT](./LICENSE)
