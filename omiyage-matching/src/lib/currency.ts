import type { CountryCode, Locale } from "@/types";

/**
 * 多通貨対応。
 *
 * 扱う金額は性質の違う2種類があり、混ぜてはいけない。
 *
 * 1. 見放題プランの価格（自社が決める金額）
 *    → 為替で計算せず、通貨ごとに切りのいい価格を持つ。日本で500円のものを
 *      $3.23 のような端数で出さない。デジタル商品の一般的な建て方であり、
 *      レート変動で価格が揺れないという実務上の利点もある。
 *
 * 2. お土産の商品価格（外部ECから来る金額）
 *    → 現地通貨が本体。閲覧者の通貨への換算はあくまで「参考値」として併記し、
 *      決済金額としては絶対に使わない。
 */

export type CurrencyCode =
  // アジア太平洋
  | "JPY" | "KRW" | "CNY" | "TWD" | "HKD" | "SGD" | "MYR" | "THB" | "VND"
  | "PHP" | "IDR" | "INR" | "AUD" | "NZD"
  // 欧州
  | "EUR" | "GBP" | "CHF" | "SEK" | "NOK" | "DKK" | "PLN" | "CZK" | "HUF" | "RON"
  // 南北アメリカ
  | "USD" | "CAD" | "MXN" | "BRL" | "ARS" | "CLP" | "COP" | "PEN"
  // 中東・アフリカ
  | "TRY" | "ILS" | "AED" | "SAR" | "EGP" | "ZAR";

interface CurrencyDef {
  code: CurrencyCode;
  /** 日本語表記の通貨名 */
  label: string;
  /** 表示上の小数桁。実際の決済単位は Stripe のゼロ十進通貨リストが優先される */
  displayDecimals: 0 | 2;
  /** 1通貨単位 = 何円か。為替スナップショット（後述） */
  jpyPerUnit: number;
  /** 30日間の見放題プラン価格。為替計算ではなく、各国で自然な価格に丸めた値 */
  planPrice: number;
}

/**
 * 為替レートは固定のスナップショットであり、実レートではない。
 *
 * 本番では為替APIを日次取得してこのテーブルを差し替え、取得時刻を
 * RATES_UPDATED_AT に反映する。planPrice は為替に連動させず、価格改定時に
 * 手で見直す（レート変動のたびに表示価格が動くのを避けるため）。
 */
const CURRENCY_TABLE: CurrencyDef[] = [
  // --- アジア太平洋 ---
  { code: "JPY", label: "日本円", displayDecimals: 0, jpyPerUnit: 1, planPrice: 500 },
  { code: "KRW", label: "韓国ウォン", displayDecimals: 0, jpyPerUnit: 0.109, planPrice: 4900 },
  { code: "CNY", label: "中国人民元", displayDecimals: 2, jpyPerUnit: 21.5, planPrice: 25 },
  { code: "TWD", label: "台湾ドル", displayDecimals: 0, jpyPerUnit: 4.8, planPrice: 109 },
  { code: "HKD", label: "香港ドル", displayDecimals: 2, jpyPerUnit: 19.9, planPrice: 25 },
  { code: "SGD", label: "シンガポールドル", displayDecimals: 2, jpyPerUnit: 116, planPrice: 4.5 },
  { code: "MYR", label: "マレーシアリンギット", displayDecimals: 2, jpyPerUnit: 34.5, planPrice: 15 },
  { code: "THB", label: "タイバーツ", displayDecimals: 0, jpyPerUnit: 4.5, planPrice: 119 },
  { code: "VND", label: "ベトナムドン", displayDecimals: 0, jpyPerUnit: 0.0061, planPrice: 89000 },
  { code: "PHP", label: "フィリピンペソ", displayDecimals: 0, jpyPerUnit: 2.7, planPrice: 199 },
  { code: "IDR", label: "インドネシアルピア", displayDecimals: 0, jpyPerUnit: 0.0096, planPrice: 59000 },
  { code: "INR", label: "インドルピー", displayDecimals: 0, jpyPerUnit: 1.82, planPrice: 279 },
  { code: "AUD", label: "豪ドル", displayDecimals: 2, jpyPerUnit: 101, planPrice: 5.5 },
  { code: "NZD", label: "NZドル", displayDecimals: 2, jpyPerUnit: 92, planPrice: 5.9 },

  // --- 欧州 ---
  { code: "EUR", label: "ユーロ", displayDecimals: 2, jpyPerUnit: 168, planPrice: 3.5 },
  { code: "GBP", label: "英ポンド", displayDecimals: 2, jpyPerUnit: 197, planPrice: 2.9 },
  { code: "CHF", label: "スイスフラン", displayDecimals: 2, jpyPerUnit: 176, planPrice: 3.2 },
  { code: "SEK", label: "スウェーデンクローナ", displayDecimals: 0, jpyPerUnit: 14.8, planPrice: 39 },
  { code: "NOK", label: "ノルウェークローネ", displayDecimals: 0, jpyPerUnit: 14.2, planPrice: 39 },
  { code: "DKK", label: "デンマーククローネ", displayDecimals: 0, jpyPerUnit: 22.5, planPrice: 25 },
  { code: "PLN", label: "ポーランドズウォティ", displayDecimals: 2, jpyPerUnit: 39, planPrice: 15 },
  { code: "CZK", label: "チェココルナ", displayDecimals: 0, jpyPerUnit: 6.7, planPrice: 79 },
  { code: "HUF", label: "ハンガリーフォリント", displayDecimals: 0, jpyPerUnit: 0.42, planPrice: 1290 },
  { code: "RON", label: "ルーマニアレウ", displayDecimals: 2, jpyPerUnit: 33.8, planPrice: 15 },

  // --- 南北アメリカ ---
  { code: "USD", label: "USドル", displayDecimals: 2, jpyPerUnit: 155, planPrice: 3.5 },
  { code: "CAD", label: "カナダドル", displayDecimals: 2, jpyPerUnit: 112, planPrice: 4.9 },
  { code: "MXN", label: "メキシコペソ", displayDecimals: 0, jpyPerUnit: 7.7, planPrice: 69 },
  { code: "BRL", label: "ブラジルレアル", displayDecimals: 2, jpyPerUnit: 27.5, planPrice: 19 },
  { code: "ARS", label: "アルゼンチンペソ", displayDecimals: 0, jpyPerUnit: 0.12, planPrice: 4500 },
  { code: "CLP", label: "チリペソ", displayDecimals: 0, jpyPerUnit: 0.16, planPrice: 3200 },
  { code: "COP", label: "コロンビアペソ", displayDecimals: 0, jpyPerUnit: 0.038, planPrice: 13900 },
  { code: "PEN", label: "ペルーソル", displayDecimals: 2, jpyPerUnit: 41.5, planPrice: 12 },

  // --- 中東・アフリカ ---
  { code: "TRY", label: "トルコリラ", displayDecimals: 0, jpyPerUnit: 4.4, planPrice: 119 },
  { code: "ILS", label: "イスラエルシェケル", displayDecimals: 2, jpyPerUnit: 42, planPrice: 12 },
  { code: "AED", label: "UAEディルハム", displayDecimals: 2, jpyPerUnit: 42.2, planPrice: 12 },
  { code: "SAR", label: "サウジリヤル", displayDecimals: 2, jpyPerUnit: 41.3, planPrice: 12 },
  { code: "EGP", label: "エジプトポンド", displayDecimals: 0, jpyPerUnit: 3.2, planPrice: 159 },
  { code: "ZAR", label: "南アフリカランド", displayDecimals: 2, jpyPerUnit: 8.6, planPrice: 59 },
];

export const RATES_UPDATED_AT = "2026-08-01";

const BY_CODE = new Map<string, CurrencyDef>(CURRENCY_TABLE.map((def) => [def.code, def]));

export const CURRENCIES = CURRENCY_TABLE.map(({ code, label }) => ({ code, label }));

export function isSupportedCurrency(code: string): code is CurrencyCode {
  return BY_CODE.has(code);
}

export function currencyDef(code: string): CurrencyDef | null {
  return BY_CODE.get(code) ?? null;
}

export function displayDecimalsOf(code: string): 0 | 2 {
  return BY_CODE.get(code)?.displayDecimals ?? 2;
}

// ---------------------------------------------------------------------------
// 表示言語・国 → 既定の通貨
// ---------------------------------------------------------------------------

const CURRENCY_BY_LOCALE: Record<Locale, CurrencyCode> = {
  ja: "JPY",
  en: "USD",
  es: "MXN",
  ko: "KRW",
  fr: "EUR",
  de: "EUR",
  it: "EUR",
};

export const CURRENCY_BY_COUNTRY: Record<CountryCode, CurrencyCode> = {
  JP: "JPY",
  US: "USD",
  UK: "GBP",
  MX: "MXN",
  KR: "KRW",
  FR: "EUR",
  DE: "EUR",
  IT: "EUR",
  ES: "EUR",
};

/**
 * 表示言語から既定の通貨を引く。
 * 言語と居住国は一致しない（英語圏でもタイ在住など）ため、これはあくまで初期値で、
 * 利用者はヘッダーの通貨セレクタで自由に変更できる。
 */
export function currencyForLocale(locale: Locale): CurrencyCode {
  return CURRENCY_BY_LOCALE[locale];
}

export function currencyForCountry(country: CountryCode): CurrencyCode {
  return CURRENCY_BY_COUNTRY[country];
}

// ---------------------------------------------------------------------------
// 見放題プランの通貨別価格（為替計算しない）
// ---------------------------------------------------------------------------

export interface UnlockPrice {
  amount: number;
  currency: CurrencyCode;
  /** Stripe の多通貨 Price ID。本番では環境変数から差し込む */
  stripePriceId: string;
  /** 1日あたりの金額。桁を落としただけの実数で、誇張のための丸めはしない */
  perDay: number;
}

export function unlockPriceFor(currency: CurrencyCode, periodDays = 30): UnlockPrice {
  const def = BY_CODE.get(currency) ?? BY_CODE.get("JPY")!;
  const rawPerDay = def.planPrice / periodDays;

  return {
    amount: def.planPrice,
    currency: def.code,
    stripePriceId:
      process.env[`STRIPE_PRICE_UNLOCK_${def.code}`] ??
      `price_unlock_30d_${def.code.toLowerCase()}`,
    // 0 に丸まると情報が消えるため、小数通貨は小数第2位まで残す
    perDay:
      def.displayDecimals === 0 ? Math.ceil(rawPerDay) : Math.round(rawPerDay * 100) / 100,
  };
}

// ---------------------------------------------------------------------------
// 商品価格の換算（参考値）
// ---------------------------------------------------------------------------

/**
 * 換算。決済には使わない参考表示専用。
 * 同一通貨、または未対応通貨の場合は null を返し、呼び出し側は併記を省略する。
 */
export function convertCurrency(amount: number, from: string, to: string): number | null {
  if (from === to) return null;

  const fromDef = BY_CODE.get(from);
  const toDef = BY_CODE.get(to);
  if (!fromDef || !toDef) return null;

  const converted = (amount * fromDef.jpyPerUnit) / toDef.jpyPerUnit;

  return toDef.displayDecimals === 0
    ? Math.round(converted)
    : Math.round(converted * 100) / 100;
}
