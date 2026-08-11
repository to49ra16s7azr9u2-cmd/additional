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
  layout.tsx                     ルートレイアウト（LocaleProvider / metadataBase）
  page.tsx                       検索ウィザード / 結果 / 投稿フォームのオーケストレーション
  globals.css                    カラーパレット・丸みのあるカード・ボタンの共通クラス
  omiyage/[...slug]/page.tsx     自動SEOページ（国籍×用途×持ち運び, SSG + ISR）
  ranking/[category]/page.tsx    カテゴリ別ランキング（SSG + ISR）
  sitemap.ts / robots.ts         自動生成ページを含むサイトマップ
  api/products/search/route.ts   GET /api/products/search?q=&country=  多国籍EC横断検索
  api/suggest/route.ts           GET /api/suggest?q=&country=          ハイブリッドサジェスト
  api/payment/checkout/route.ts  POST 500円プランの決済セッション作成
src/
  types/index.ts                 User / Souvenir / Review / NormalizedProduct / Payment 等
  lib/
    unlock.ts                    isUnlocked() ほか見放題期限の判定
    payment.ts                   500円 / 1ヶ月プランの決済セッションと確定処理
    stats.ts                     課金導線の前に出すコンテンツ数の集計
    transportSafety.ts           filterByTransportSafety() 持ち運び安全判定
    ecClients.ts                 楽天 / Amazon / Mercado Libre / Coupang / Skimlinks のクライアント
    searchGlobalProducts.ts      対象国に応じたEC APIルーター＆正規化
    hybridSuggest.ts             内部DB × EC API の並行検索・重複排除
    matching.ts                  6条件クロス検索のスコアリング
    crossCountry.ts              「同じ条件の他の国の例」＋条件緩和ラダー
    ranking.ts                   カテゴリ別ランキングの自動集計
    seo.ts                       SEOページのスラッグ設計・組み合わせ抽出・内部リンク
    i18n.ts                      UI文言辞書とドメイン列挙値のローカライズ
    translate.ts                 口コミの機械翻訳とキャッシュ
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

### 2. 閲覧制御 — `isUnlocked(user)` と2つのアンロック経路

`users.unlocked_until` が現在時刻より未来なら開示。獲得経路は `unlock_source` で区別する。

| 経路 | 条件 | 付与 | DB側の処理 |
| --- | --- | --- | --- |
| ギブ＆テイク | 口コミを1件投稿 | 投稿日時 + 30日 | `trg_extend_unlock_on_review` |
| 課金 | 各国通貨の固定価格（日本は500円） | 決済確定 + 30日 | `trg_extend_unlock_on_payment` |

どちらも残存期間があれば積み増す。課金は Stripe Checkout を前提とし、**確定は webhook 側で行う**（クライアントの応答だけで `unlocked_until` を延長しない）。

- **ロック中**: 商品名・画像・価格帯・★評価・購入ボタンのみ。口コミ本文は `backdrop-blur` ですりガラス化。
- **見放題中**: 6条件クロス検索結果、口コミ全文、渡した時の反応、失敗談をフル開示。

**課金前のコンテンツ数提示**: `getContentStats()` で「いま読める口コミ数 / 掲載商品数」と「うち現在の検索条件に一致する件数」を集計し、金額を出すより先にモーダル上部へ表示する。何に払うのか分からないまま決済へ進ませない。

### 2-a. 多通貨対応（`src/lib/currency.ts`）

38通貨に対応（JPY / KRW / CNY / TWD / HKD / SGD / MYR / THB / VND / PHP / IDR / INR / AUD / NZD / EUR / GBP / CHF / SEK / NOK / DKK / PLN / CZK / HUF / RON / USD / CAD / MXN / BRL / ARS / CLP / COP / PEN / TRY / ILS / AED / SAR / EGP / ZAR）。表示通貨はヘッダーで切り替えられ、言語とは独立して選べる（英語で読みながらタイバーツで金額を見る、など）。

**性質の違う2種類の金額を混ぜない**のがこの設計の要点。

| | 見放題プランの価格 | お土産の商品価格 |
| --- | --- | --- |
| 決め方 | 通貨ごとの**固定価格**（¥500 / $3.50 / ₩4,900 / ₫89,000 …） | 外部ECから来る**現地通貨が本体** |
| 為替 | 使わない。レートが動いても表示価格は変わらない | 閲覧者通貨への換算を「約」付きで併記 |
| 決済 | Stripe の多通貨 Price ID と1対1で対応 | 換算値は決済に使わない |

為替レートは `currency.ts` 内の固定スナップショット（`RATES_UPDATED_AT` に取得日を記載）で、実レートではない。本番では為替APIを日次取得してテーブルを差し替える。換算表示には必ず「約」と参考レートの日付を添え、決済額と誤解されないようにしている。

小数桁・予算プリセット・丸め方はすべて通貨定義テーブルから導出するので、`CURRENCY_TABLE` に1行足すだけで新しい通貨が全画面に反映される。

### 2-b. 多言語対応と口コミの翻訳

UI言語は7言語（ja / en / es / ko / fr / de / it）。`LocaleProvider` がロケールを保持し、`t()` で文言を、`localizedCountry()` などでドメイン列挙値を解決する。

口コミは `original_language` を持ち、**閲覧者の言語と異なる場合のみ各コメントに翻訳ボタンを表示**する。押すと `translateReview()` がその言語へ変換し、「原文を表示」で切り戻せる。翻訳結果は `review_translations` テーブル（プロトタイプではプロセス内 Map）にキャッシュし、同じ口コミ×同じ言語を再度翻訳APIに投げない。

### 2-c. 「同じ条件の他の国の例を見る」 — `findCrossCountryExamples()`

相手の国籍だけを差し替えて横断検索する。関係性・用途・持ち運びの3条件すべての完全一致を要求すると他国にデータが残らないため、**条件を段階的に緩めるラダー**（完全一致 → 用途+持ち運び → 用途のみ → その国の口コミ）を持ち、最初にヒットした段階を採用する。緩めた度合いは `MATCH_LEVEL_LABEL` としてUIに明示するので、利用者は「これは同条件ではない」と分かる。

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

### 5. 自動SEOページ生成（SSG / ISR）

`/omiyage/{giver}-to-{receiver}/{purpose}/{transport}` の形式で、集まったデータから静的ページを自動生成する。

- `generateStaticParams()` が `collectSeoCombos()` で**口コミが1件以上ある組み合わせだけ**を抽出してビルド時に SSG する（中身の薄いページを量産しない）
- `dynamicParams = true` + `revalidate = 3600` により、それ以外の組み合わせは ISR でオンデマンド生成される。口コミが増えるほどページも自動的に増える
- `generateMetadata()` が title / description / canonical / OpenGraph を組み立て、ページ本体には `ItemList` の JSON-LD を出力する
- `sitemap.ts` が生成済みページとランキングページを列挙するので、サイトマップも自動的に伸びる

ページの一貫性のため、掲載商品は**送り出し国または受け取り国の商品**に限定し、さらに**持ち運び安全判定を通過したものだけ**を出す。「手荷物で没収された」という失敗談の口コミが存在しても、その液体商品を手荷物ページのおすすめやランキングには載せない。

内部リンク（「同じ条件で他の国を見る」）は `findRelatedCombos()` が用途+持ち運び一致を優先し、足りなければ用途一致まで緩めて必ずリンクを張る。緩めた場合はリンクに持ち運び方法を併記する。

### 6. カテゴリ別ランキングの自動生成 — `buildAllRankings()`

`相手の国別 / 用途別 / 持ち運び別 / 関係性別` の4カテゴリについて、口コミからランキングを自動集計する。

スコアは **`log2(口コミ件数 + 1) × 平均評価`**。件数だけだと定番品が固定化し、平均評価だけだと1件★5の商品が上位を独占するため、両者を合成している。データが存在するキーだけを返すので、空のランキングページは生成されない。

### 7. 半匿名口コミ

本名は保存・表示せず、`author_nickname`（ペンネーム）と `author_attribute`（`{ summary: "30代男性・メキシコ駐在員", duration: "1年" }`）で表示する。`author_uid` は内部的な紐付けのみに使い、UIには出さない。

## 行動経済学に基づくUI設計（`src/lib/behavioral.ts`）

数字はすべて実データから算出する。偽の在庫数・偽のカウントダウン・水増しした閲覧者数は、事実でない時点で採用しない。

| 原理 | 実装 | 意図 |
| --- | --- | --- |
| 互恵性 | 未アンロックでも上位1件の口コミを全文開示（`pickFreePreviewReviewId`） | 価値が分からないまま対価を求めない。先に渡してから頼む |
| ゴール勾配 | ウィザードに進捗バーと「あと◯ステップ」 | 残りが少ないほど完了率が上がる。完了時は「入力完了！」 |
| デフォルト効果 | 表示言語から自国を推定して初期選択（`defaultNationalityFor`） | 最初の1問が選択済みで始まり、着手コストが下がる |
| アンカリング | 予算入力に通貨別プリセット（`budgetPresets`） | 白紙の数値欄は基準が分からず手が止まる |
| 価格の再フレーミング | ¥500 を「1日あたり約¥17」と併記し、検討中のお土産の実平均価格と並置（`getPriceFraming`） | 参照点を恣意的に作らず、実際の支出と比較させる |
| 社会的証明 | 条件に一致する口コミの**実人数**を表示（`getSocialProof`） | 水増しをしないため、少数なら少数のまま出す |
| 損失フレーミング | 除外バナーに、除外された商品に紐づく失敗談の実件数を併記 | リスクの実在を示す。件数は除外商品に紐づくものだけを数える |
| 入力コストの削減 | 投稿フォームが直前の検索条件（国籍・関係性・用途・持ち運び）を引き継ぐ | 同じ内容を2度入力させない。自動入力済みであることは明示する |

**採用しなかったもの**: 偽の残り時間カウントダウン、「他◯人が閲覧中」の水増し、初期状態で有料プランを選択済みにするプリチェック、解約導線を隠す設計。短期のCVは上がっても、口コミの信頼性という本サービスの前提を壊すため。

## デザイン

- プライマリ `#FF8A00` / アクセント `#2ECC71` / ベース `#FAF9F6`
- カードの角丸 20px（`rounded-card`）、柔らかいドロップシャドウ（`shadow-soft` / `shadow-softlg`）
- 大きなアイコン付きのステッパーウィザード（選択と同時に次ステップへ自動遷移）

## データ層の差し替え

現状はデモ用に `src/data/mock.ts` のインメモリデータを参照している。本番では以下を差し替える。

- `searchInternalSouvenirs()` → Supabase の `souvenirs` テーブルへのクエリ
- `app/page.tsx` の `MOCK_CURRENT_USER` → Supabase Auth（Google / LINE）のセッション
- 口コミ投稿の `setReviews` → `reviews` テーブルへの INSERT（トリガーが `unlocked_until` を更新）
