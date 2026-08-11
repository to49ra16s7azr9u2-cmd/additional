/**
 * お土産マッチング（仮） - 型定義 & DBスキーマ対応の共通型
 *
 * この型は Supabase (PostgreSQL) のテーブル定義と 1:1 で対応する想定。
 * db/schema.sql を参照。
 */

// ---------------------------------------------------------------------------
// 基礎的なドメイン列挙型
// ---------------------------------------------------------------------------

/** 対応国コード（ISO 3166-1 alpha-2 に準拠） */
export type CountryCode = "JP" | "US" | "MX" | "KR" | "FR" | "UK" | "DE" | "IT" | "ES";

export const COUNTRIES: { code: CountryCode; label: string; flag: string }[] = [
  { code: "JP", label: "日本", flag: "🇯🇵" },
  { code: "US", label: "アメリカ", flag: "🇺🇸" },
  { code: "MX", label: "メキシコ", flag: "🇲🇽" },
  { code: "KR", label: "韓国", flag: "🇰🇷" },
  { code: "FR", label: "フランス", flag: "🇫🇷" },
  { code: "UK", label: "イギリス", flag: "🇬🇧" },
  { code: "DE", label: "ドイツ", flag: "🇩🇪" },
  { code: "IT", label: "イタリア", flag: "🇮🇹" },
  { code: "ES", label: "スペイン", flag: "🇪🇸" },
];

/** 相手との関係性 */
export type RelationshipType =
  | "friend" // 友人
  | "colleague_boss" // 同僚・上司
  | "host_family" // ホストファミリー
  | "business_partner" // 取引先
  | "family" // 家族・親戚
  | "spouse_family" // 配偶者の家族
  | "partner_family" // パートナーの家族
  | "acquaintance"; // 知人・その他

export const RELATIONSHIPS: { value: RelationshipType; label: string; icon: string }[] = [
  { value: "friend", label: "友人", icon: "Users" },
  { value: "colleague_boss", label: "同僚・上司", icon: "Briefcase" },
  { value: "host_family", label: "ホストファミリー", icon: "Home" },
  { value: "business_partner", label: "取引先", icon: "Handshake" },
  { value: "family", label: "家族・親戚", icon: "Heart" },
  { value: "spouse_family", label: "配偶者の家族", icon: "HeartHandshake" },
  { value: "partner_family", label: "パートナーの家族", icon: "Users2" },
  { value: "acquaintance", label: "知人・その他", icon: "UserPlus" },
];

/** 用途 */
export type PurposeType =
  | "homecoming" // 帰省
  | "business_trip" // ビジネス出張
  | "sightseeing_gift" // 観光のプチギフト
  | "thanks" // お礼
  | "celebration" // お祝い
  | "apology"; // お詫び

export const PURPOSES: { value: PurposeType; label: string; icon: string }[] = [
  { value: "homecoming", label: "帰省", icon: "PlaneLanding" },
  { value: "business_trip", label: "ビジネス出張", icon: "Briefcase" },
  { value: "sightseeing_gift", label: "観光のプチギフト", icon: "Camera" },
  { value: "thanks", label: "お礼", icon: "Gift" },
  { value: "celebration", label: "お祝い", icon: "PartyPopper" },
  { value: "apology", label: "お詫び", icon: "HandHeart" },
];

/** 持ち運び方法（安全判定ロジックのキーになる） */
export type TransportMethod =
  | "flight_carryon" // 飛行機（国際線・手荷物のみ）
  | "flight_checked" // 飛行機（預け荷物OK）
  | "train_or_car"; // 新幹線・車

export const TRANSPORT_METHODS: { value: TransportMethod; label: string; icon: string; description: string }[] = [
  {
    value: "flight_carryon",
    label: "飛行機（国際線・手荷物のみ）",
    icon: "Luggage",
    description: "液体100ml超やペースト状の商品は持ち込み不可の可能性があります",
  },
  {
    value: "flight_checked",
    label: "飛行機（預け荷物OK）",
    icon: "PlaneTakeoff",
    description: "割れ物は破損に注意が必要です",
  },
  {
    value: "train_or_car",
    label: "新幹線・車",
    icon: "TrainFront",
    description: "常温保存・崩れにくさを考慮します",
  },
];

/** 温度帯 */
export type TemperatureZone = "room_temp" | "chilled" | "frozen";

export const TEMPERATURE_ZONES: Record<TemperatureZone, string> = {
  room_temp: "常温",
  chilled: "冷蔵",
  frozen: "冷凍",
};

// ---------------------------------------------------------------------------
// 多言語対応
// ---------------------------------------------------------------------------

/** UI表示言語 / 口コミ原文の言語 */
export type Locale = "ja" | "en" | "es" | "ko" | "fr" | "de" | "it";

export const LOCALES: { code: Locale; label: string; flag: string }[] = [
  { code: "ja", label: "日本語", flag: "🇯🇵" },
  { code: "en", label: "English", flag: "🇺🇸" },
  { code: "es", label: "Español", flag: "🇲🇽" },
  { code: "ko", label: "한국어", flag: "🇰🇷" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
];

/** 国コードから既定の表示言語を引く（新規ユーザーの初期値に使う） */
export const DEFAULT_LOCALE_BY_COUNTRY: Record<CountryCode, Locale> = {
  JP: "ja",
  US: "en",
  UK: "en",
  MX: "es",
  ES: "es",
  KR: "ko",
  FR: "fr",
  DE: "de",
  IT: "it",
};

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export type AuthProvider = "google" | "line";

/** 見放題の獲得経路。口コミ投稿（ギブ&テイク）か、500円の課金か。 */
export type UnlockSource = "review" | "payment";

export interface User {
  uid: string;
  display_name: string;
  auth_provider: AuthProvider;
  nationality: CountryCode;
  /** 表示言語。口コミの翻訳先の既定値にもなる */
  locale: Locale;
  /** 直近の投稿または課金によって延長される「見放題」期限。未取得の場合は null */
  unlocked_until: Date | null;
  /** 現在の見放題がどちらの経路で得られたか */
  unlock_source: UnlockSource | null;
  /** 一度でも口コミを投稿したことがあるか */
  has_posted: boolean;
  created_at: Date;
}

// ---------------------------------------------------------------------------
// Payment（投稿しない人向けの500円/1ヶ月プラン）
// ---------------------------------------------------------------------------

export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded";

export interface Payment {
  id: string;
  user_uid: string;
  amount: number; // 500
  currency: string; // JPY
  status: PaymentStatus;
  provider: "stripe";
  provider_session_id: string | null;
  /** 決済成功時に付与される見放題期限 */
  granted_until: Date | null;
  created_at: Date;
}

/**
 * 課金プランの定義。
 * 金額は通貨ごとに異なるため src/lib/currency.ts の UNLOCK_PLAN_PRICES が持ち、
 * ここには通貨に依存しない条件だけを置く。
 */
export const PAID_UNLOCK_PLAN = {
  periodDays: 30,
} as const;

// ---------------------------------------------------------------------------
// Souvenir（お土産商品マスタ）
// ---------------------------------------------------------------------------

export type EcPlatform =
  | "rakuten"
  | "amazon"
  | "mercado_libre"
  | "coupang"
  | "skimlinks"
  | "internal"; // 自社DBのみ登録・EC未連携

export interface Souvenir {
  id: string;
  name: string;
  image_url: string | null;
  /** 販売元の国コード（＝相手の国籍の検索条件と対応） */
  countryCode: CountryCode;

  // --- 持ち運び安全判定ロジック用フィールド ---
  is_liquid: boolean;
  is_fragile: boolean;
  temperature_zone: TemperatureZone;
  /** 常温での日持ち日数の目安（崩れにくさ・賞味期限の参考値） */
  shelf_life_days: number | null;

  // --- 価格帯 ---
  price_min: number;
  price_max: number;
  currency: string; // ISO 4217 (JPY, USD, MXN, KRW, EUR, GBP...)

  // --- EC連携キー（正規化のための外部ID） ---
  rakuten_item_code: string | null;
  amazon_asin: string | null;
  mercado_libre_item_id: string | null;
  coupang_product_id: string | null;

  rating_avg: number; // ★評価の平均
  review_count: number;

  created_at: Date;
}

// ---------------------------------------------------------------------------
// Review（半匿名口コミ）
// ---------------------------------------------------------------------------

export interface AuthorAttribute {
  /** 年代・立場等の属性表記 (例: "30代男性・メキシコ駐在員") */
  summary: string;
  /** 滞在歴・関係歴 (例: "1年") */
  duration: string | null;
}

export interface Review {
  id: string;
  souvenir_id: string;
  author_uid: string; // 内部的な紐付けのみ。UI上には出さない

  // --- 半匿名プロフィール ---
  author_nickname: string; // 例: "タカ"
  author_attribute: AuthorAttribute;

  // --- 6条件クロス検索に使う属性 ---
  giver_nationality: CountryCode;
  receiver_nationality: CountryCode;
  relationship: RelationshipType;
  purpose: PurposeType;
  transport_method: TransportMethod;
  budget_per_person: number | null;
  headcount: number | null;

  rating: number; // 1-5

  // --- コンテンツ（見放題ユーザーのみ全文開示） ---
  /** 口コミ本文が書かれた言語。翻訳ボタンの「原文」判定に使う */
  original_language: Locale;
  reaction_text: string; // 渡した時のリアルな反応
  failure_story: string | null; // 失敗談（例: 機内持ち込みで没収された）

  created_at: Date;
}

/** 翻訳結果のキャッシュ（同じ口コミ×同じ言語を何度も翻訳APIに投げないため） */
export interface ReviewTranslation {
  review_id: string;
  locale: Locale;
  reaction_text: string;
  failure_story: string | null;
  /** 機械翻訳であることを明示するためのプロバイダ名 */
  provider: string;
  created_at: Date;
}

// ---------------------------------------------------------------------------
// NormalizedProduct（多国籍EC APIの共通レスポンス型）
// ---------------------------------------------------------------------------

export interface NormalizedProduct {
  id: string; // プラットフォーム内のユニークID（プレフィックス付き）
  platform: EcPlatform;
  countryCode: CountryCode;
  name: string;
  price: number;
  currency: string;
  imageUrl: string | null;
  affiliateUrl: string;
  /** 内部DBに既存の Souvenir がある場合、その ID（重複排除・優先表示に使用） */
  matchedSouvenirId?: string;
  /** 内部DB由来かどうか（サジェストで優先表示するために利用） */
  isInternal: boolean;
  hasReviews: boolean;
}

// ---------------------------------------------------------------------------
// 検索ウィザードの入力条件（6条件）
// ---------------------------------------------------------------------------

export interface SearchCriteria {
  myNationality: CountryCode | null;
  partnerNationality: CountryCode | null;
  relationship: RelationshipType | null;
  purpose: PurposeType | null;
  totalBudget: number | null;
  budgetPerPerson: number | null;
  headcount: number | null;
  transportMethod: TransportMethod | null;
}

export const EMPTY_SEARCH_CRITERIA: SearchCriteria = {
  myNationality: null,
  partnerNationality: null,
  relationship: null,
  purpose: null,
  totalBudget: null,
  budgetPerPerson: null,
  headcount: null,
  transportMethod: null,
};

// ---------------------------------------------------------------------------
// 持ち運び安全判定の結果
// ---------------------------------------------------------------------------

export type SafetyWarningLevel = "block" | "warn" | "info";

export interface SafetyWarning {
  level: SafetyWarningLevel;
  code:
    | "LIQUID_OVER_100ML"
    | "FRAGILE_CHECKED_BAGGAGE"
    | "TEMPERATURE_SENSITIVE"
    | "SHORT_SHELF_LIFE";
  message: string;
}

export interface TransportSafetyResult {
  souvenir: Souvenir;
  excluded: boolean; // true の場合、検索結果から自動除外される
  warnings: SafetyWarning[];
}
