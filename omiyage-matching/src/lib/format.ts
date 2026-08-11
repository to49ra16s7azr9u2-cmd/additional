import {
  COUNTRIES,
  PURPOSES,
  RELATIONSHIPS,
  TRANSPORT_METHODS,
  type CountryCode,
  type PurposeType,
  type RelationshipType,
  type TransportMethod,
} from "@/types";

import { convertCurrency, displayDecimalsOf } from "./currency";

/**
 * 通貨表示。
 * 桁区切りは閲覧者のロケールに従い、通貨記号は通貨コードから決まる。
 * 小数桁は通貨ごとの定義（displayDecimalsOf）に任せるので、
 * 新しい通貨を currency.ts に足すだけで正しく表示される。
 */
const INTL_LOCALE_BY_LOCALE: Record<string, string> = {
  ja: "ja-JP",
  en: "en-US",
  es: "es-MX",
  ko: "ko-KR",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
};

export function intlLocaleFor(locale?: string): string {
  return (locale && INTL_LOCALE_BY_LOCALE[locale]) ?? "ja-JP";
}

export function formatPrice(amount: number, currency: string, displayLocale?: string): string {
  const decimals = displayDecimalsOf(currency);
  return new Intl.NumberFormat(intlLocaleFor(displayLocale), {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/** 端数を落とした表示。予算プリセットのような丸い数字向け。 */
export function formatPriceCompact(amount: number, currency: string, displayLocale?: string): string {
  return new Intl.NumberFormat(intlLocaleFor(displayLocale), {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * 閲覧者の通貨に換算した参考表示。
 * 換算できない（同一通貨・未対応通貨）場合は null を返し、呼び出し側は併記しない。
 * 返す文字列に必ず「約」を付け、決済額と誤解されないようにする。
 */
export function formatConvertedPrice(
  amount: number,
  from: string,
  to: string,
  displayLocale?: string
): string | null {
  const converted = convertCurrency(amount, from, to);
  if (converted === null) return null;
  return `約 ${formatPrice(converted, to, displayLocale)}`;
}

export function formatPriceRange(min: number, max: number, currency: string): string {
  if (min === max) return formatPrice(min, currency);
  return `${formatPrice(min, currency)} 〜 ${formatPrice(max, currency)}`;
}

export function countryLabel(code: CountryCode): string {
  const found = COUNTRIES.find((c) => c.code === code);
  return found ? `${found.flag} ${found.label}` : code;
}

export function relationshipLabel(value: RelationshipType): string {
  return RELATIONSHIPS.find((r) => r.value === value)?.label ?? value;
}

export function purposeLabel(value: PurposeType): string {
  return PURPOSES.find((p) => p.value === value)?.label ?? value;
}

export function transportLabel(value: TransportMethod): string {
  return TRANSPORT_METHODS.find((t) => t.value === value)?.label ?? value;
}

export function formatRelativeDate(date: Date, now: Date = new Date()): string {
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "今日";
  if (diffDays === 1) return "昨日";
  if (diffDays < 30) return `${diffDays}日前`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}ヶ月前`;
  return `${Math.floor(diffDays / 365)}年前`;
}
