import {
  DEFAULT_LOCALE_BY_COUNTRY,
  type CountryCode,
  type Locale,
  type Review,
  type SearchCriteria,
} from "@/types";
import { matchesCriteria } from "./stats";
import { convertCurrency } from "./currency";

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
// 3. デフォルト効果 / 入力コストの削減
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
 * 予算入力のプリセット（1個あたりの単価）。
 *
 * 白紙の数値入力は基準が分からず手が止まるため、目安を並べる。
 * 通貨ごとに手書きすると新しい通貨を足すたびに漏れるので、
 * 日本円の目安（500 / 1,000 / 2,000 / 5,000円）を換算し、
 * その通貨で切りのいい数字に丸めて生成する。
 */
const BUDGET_ANCHORS_JPY = [500, 1000, 2000, 5000];

export function budgetPresets(currency: string): number[] {
  return BUDGET_ANCHORS_JPY.map((jpy) => {
    const converted = currency === "JPY" ? jpy : convertCurrency(jpy, "JPY", currency);
    return converted === null ? jpy : roundToNiceNumber(converted);
  });
}

/**
 * 桁に応じて切りのいい数字に丸める。
 * 刻みが粗すぎると元の目安からずれる（1,000円が MX$150 になる等）ため、
 * 桁ごとに刻みを細かく切り替える。
 */
function roundToNiceNumber(value: number): number {
  if (value >= 10000) return Math.round(value / 1000) * 1000;
  if (value >= 2000) return Math.round(value / 500) * 500;
  if (value >= 500) return Math.round(value / 50) * 50;
  if (value >= 100) return Math.round(value / 10) * 10;
  if (value >= 20) return Math.round(value / 5) * 5;
  if (value >= 1) return Math.round(value);
  return Math.round(value * 2) / 2;
}

// ---------------------------------------------------------------------------
// 4. ゴール勾配（goal-gradient）: 進捗の可視化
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
