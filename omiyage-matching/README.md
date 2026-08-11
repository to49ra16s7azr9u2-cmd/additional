# お土産マッチング（仮）— プロトタイプ

「自分の国籍 / 相手の国籍 / 人間関係 / 用途 / 予算・人数 / 持ち運び方法」の6条件で、失敗しないお土産・手土産を検索し、口コミを共有できるグローバル対応プラットフォームのプロトタイプ。

## 起動

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # 本番ビルド
npm run typecheck
```

## ディレクトリ構成

```
app/
  layout.tsx                     ルートレイアウト
  page.tsx                       検索ウィザード / 結果 / 投稿フォームのオーケストレーション
  globals.css                    カラーパレット・丸みのあるカード・ボタンの共通クラス
  api/products/search/route.ts   GET /api/products/search?q=&country=  多国籍EC横断検索
  api/suggest/route.ts           GET /api/suggest?q=&country=          ハイブリッドサジェスト
src/
  types/index.ts                 User / Souvenir / Review / NormalizedProduct 等の型定義
  lib/
    unlock.ts                    isUnlocked() ほか見放題期限の判定
    transportSafety.ts           filterByTransportSafety() 持ち運び安全判定
    ecClients.ts                 楽天 / Amazon / Mercado Libre / Coupang / Skimlinks のクライアント
    searchGlobalProducts.ts      対象国に応じたEC APIルーター＆正規化
    hybridSuggest.ts             内部DB × EC API の並行検索・重複排除
    matching.ts                  6条件クロス検索のスコアリング
    format.ts                    通貨・ラベルの整形
  data/mock.ts                   デモ用のインメモリデータ
  components/                    UIコンポーネント
db/schema.sql                    Supabase (PostgreSQL) スキーマ + トリガー + RLS
```

## 主要ロジック

### 1. 持ち運び安全判定 — `filterByTransportSafety(souvenirs, transportMethod)`

| 持ち運び方法 | 判定内容 |
| --- | --- |
| `flight_carryon`（国際線・手荷物のみ） | `is_liquid: true` の商品を**自動除外**し、除外件数を結果画面に警告表示 |
| `flight_checked`（預け荷物OK） | `is_fragile: true` に破損注意の警告アイコンを表示 |
| `train_or_car`（新幹線・車） | `temperature_zone` が常温以外、または賞味期限が短い商品に注意喚起 |

### 2. ギブ＆テイク型の閲覧制御 — `isUnlocked(user)`

`users.unlocked_until` が現在時刻より未来なら開示。口コミを1件投稿すると「投稿日時 + 30日間」に更新される。DB側は `trg_extend_unlock_on_review` トリガーが同じ処理を担い、クライアントは `extendUnlockPeriod()` で楽観的更新する。

- **ロック中**: 商品名・画像・価格帯・★評価・購入ボタンのみ。口コミ本文は `backdrop-blur` ですりガラス化し、アンロック誘導モーダルへ導線。
- **見放題中**: 6条件クロス検索結果、口コミ全文、渡した時の反応、失敗談をフル開示。

### 3. ハイブリッド商品検索サジェスト — `hybridSuggest()`

内部DBとマルチEC APIを `Promise.all` で並行呼び出しし、1つのドロップダウンに統合する。

1. 内部DBの商品（口コミあり）を優先表示
2. 商品コード（`rakuten_item_code` / `amazon_asin` / …）の一致と、NFKC正規化した商品名の一致で重複を自動排除
3. 該当が0件のときだけ「＋ 新規商品として登録する」を最下部に表示

### 4. グローバルマルチアフィリエイト — `searchGlobalProducts(query, targetCountry)`

| 対象国 | 呼び出すAPI |
| --- | --- |
| JP | 楽天商品検索API + Amazon PA-API (JP) |
| US | Amazon PA-API (US) |
| UK / DE / FR / IT / ES | Amazon PA-API (各リージョン) + Skimlinks API |
| MX | Mercado Libre API + Amazon MX |
| KR | Coupang Partners API |

取得結果はすべて `NormalizedProduct`（ID / プラットフォーム / 国コード / 商品名 / 通貨付き価格 / 画像URL / アフィリエイトURL）に正規化される。1つのAPIが失敗しても他の結果は返る。

> `src/lib/ecClients.ts` の各クライアントは現在ダミー実装（`mockFetch`）。本番では各関数内のコメントに記載した実エンドポイントへの `fetch` に差し替え、認証情報を環境変数から読む。

### 5. 半匿名口コミ

本名は保存・表示せず、`author_nickname`（ペンネーム）と `author_attribute`（`{ summary: "30代男性・メキシコ駐在員", duration: "1年" }`）で表示する。`author_uid` は内部的な紐付けのみに使い、UIには出さない。

## デザイン

- プライマリ `#FF8A00` / アクセント `#2ECC71` / ベース `#FAF9F6`
- カードの角丸 20px（`rounded-card`）、柔らかいドロップシャドウ（`shadow-soft` / `shadow-softlg`）
- 大きなアイコン付きのステッパーウィザード（選択と同時に次ステップへ自動遷移）

## データ層の差し替え

現状はデモ用に `src/data/mock.ts` のインメモリデータを参照している。本番では以下を差し替える。

- `searchInternalSouvenirs()` → Supabase の `souvenirs` テーブルへのクエリ
- `app/page.tsx` の `MOCK_CURRENT_USER` → Supabase Auth（Google / LINE）のセッション
- 口コミ投稿の `setReviews` → `reviews` テーブルへの INSERT（トリガーが `unlocked_until` を更新）
