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

const LOCALE_BY_CURRENCY: Record<string, string> = {
  JPY: "ja-JP",
  USD: "en-US",
  MXN: "es-MX",
  KRW: "ko-KR",
  EUR: "de-DE",
  GBP: "en-GB",
};

export function formatPrice(amount: number, currency: string): string {
  const locale = LOCALE_BY_CURRENCY[currency] ?? "ja-JP";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "JPY" || currency === "KRW" ? 0 : 2,
  }).format(amount);
}

/** 端数を落とした表示。予算プリセットのような丸い数字向け。 */
export function formatPriceCompact(amount: number, currency: string): string {
  const locale = LOCALE_BY_CURRENCY[currency] ?? "ja-JP";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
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
