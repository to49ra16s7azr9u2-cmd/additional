import {
  DEFAULT_LOCALE_BY_COUNTRY,
  PAID_UNLOCK_PLAN,
  type CountryCode,
  type Locale,
  type Review,
  type SearchCriteria,
  type Souvenir,
} from "@/types";
import { matchesCriteria } from "./stats";

/**
 * 行動経済学に基づくUI補助ロジック。
 *
 * ここで扱うのは「実データに裏付けられた提示方法」だけに限る。
 * 偽の在庫数・偽のカウントダウン・水増しした閲覧者数といった
 * 虚偽の希少性/社会的証明は、数字が事実でない時点で採用しない。
 */

// ---------------------------------------------------------------------------
// 1. 互恵性（reciprocity）: 先に与えてから頼む
// ---------------------------------------------------------------------------

/**
 * 無料で1件だけ全文開示する口コミを選ぶ。
 *
 * 「投稿してくれたら見せる」だけだと、価値が分からないまま対価を求めることになる。
 * 先に1件まるごと渡してから投稿・課金を頼むほうが、互恵性の観点でも
 * 「何を買うのか分かっている」という誠実さの観点でも優れている。
 */
export function pickFreePreviewReviewId(
  rankedReviewIds: string[][],
  unlocked: boolean
): string | null {
  if (unlocked) return null;
  for (const reviews of rankedReviewIds) {
    if (reviews.length > 0) return reviews[0];
  }
  return null;
}

// ---------------------------------------------------------------------------
// 2. 社会的証明（social proof）: 実数のみ
// ---------------------------------------------------------------------------

export interface SocialProof {
  /** 条件に一致する口コミを書いた実人数 */
  peopleCount: number;
  /** 条件に一致する口コミ件数 */
  reviewCount: number;
  /** 失敗談が書かれている件数（リスクの実在を示す） */
  failureCount: number;
}

export function getSocialProof(reviews: Review[], criteria: SearchCriteria | null): SocialProof {
  const matched = criteria
    ? reviews.filter((review) => matchesCriteria(review, criteria))
    : reviews;

  return {
    peopleCount: new Set(matched.map((review) => review.author_uid)).size,
    reviewCount: matched.length,
    failureCount: matched.filter((review) => review.failure_story).length,
  };
}

// ---------------------------------------------------------------------------
// 3. アンカリング / 価格の再フレーミング
// ---------------------------------------------------------------------------

export interface PriceFraming {
  /** 見放題プランの総額 */
  amount: number;
  currency: string;
  /** 1日あたりの金額（端数切り上げ） */
  perDay: number;
  /** 比較対象になる、いま買おうとしているお土産の平均価格 */
  averageSouvenirPrice: number | null;
  averageSouvenirCurrency: string | null;
}

/**
 * 500円という金額を、単体ではなく「これから使うお土産代」と並べて示す。
 * 比較対象は検索結果の実際の価格帯から取るので、恣意的なアンカーにはならない。
 */
export function getPriceFraming(candidateSouvenirs: Souvenir[]): PriceFraming {
  const framing: PriceFraming = {
    amount: PAID_UNLOCK_PLAN.amount,
    currency: PAID_UNLOCK_PLAN.currency,
    perDay: Math.ceil(PAID_UNLOCK_PLAN.amount / PAID_UNLOCK_PLAN.periodDays),
    averageSouvenirPrice: null,
    averageSouvenirCurrency: null,
  };

  if (candidateSouvenirs.length === 0) return framing;

  // 通貨が混ざると平均に意味がなくなるため、最頻の通貨に揃える
  const byCurrency = new Map<string, Souvenir[]>();
  for (const souvenir of candidateSouvenirs) {
    const list = byCurrency.get(souvenir.currency) ?? [];
    list.push(souvenir);
    byCurrency.set(souvenir.currency, list);
  }

  const [currency, group] = [...byCurrency.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  const average = group.reduce((sum, s) => sum + s.price_min, 0) / group.length;

  return {
    ...framing,
    averageSouvenirPrice: Math.round(average),
    averageSouvenirCurrency: currency,
  };
}

// ---------------------------------------------------------------------------
// 4. デフォルト効果 / 入力コストの削減
// ---------------------------------------------------------------------------

const COUNTRY_BY_LOCALE = Object.entries(DEFAULT_LOCALE_BY_COUNTRY).reduce(
  (map, [country, locale]) => {
    if (!map.has(locale)) map.set(locale, country as CountryCode);
    return map;
  },
  new Map<Locale, CountryCode>()
);

/** 表示言語から自国を推定する。あくまで初期値で、ユーザーは自由に変更できる。 */
export function defaultNationalityFor(locale: Locale): CountryCode {
  return COUNTRY_BY_LOCALE.get(locale) ?? "JP";
}

/**
 * 予算入力のプリセット。
 * 白紙の数値入力は基準が分からず離脱を招くため、通貨に応じた目安を並べる。
 */
export function budgetPresets(currency: string): number[] {
  switch (currency) {
    case "JPY":
      return [500, 1000, 2000, 5000];
    case "KRW":
      return [5000, 10000, 20000, 50000];
    case "MXN":
      return [100, 200, 400, 800];
    case "USD":
    case "EUR":
    case "GBP":
      return [5, 10, 20, 40];
    default:
      return [500, 1000, 2000, 5000];
  }
}

// ---------------------------------------------------------------------------
// 5. ゴール勾配（goal-gradient）: 進捗の可視化
// ---------------------------------------------------------------------------

export interface WizardProgress {
  completed: number;
  total: number;
  percent: number;
  remaining: number;
}

export function getWizardProgress(completedSteps: boolean[]): WizardProgress {
  const completed = completedSteps.filter(Boolean).length;
  const total = completedSteps.length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
    remaining: total - completed,
  };
}
