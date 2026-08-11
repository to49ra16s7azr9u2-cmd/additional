import type {
  Review,
  SearchCriteria,
  Souvenir,
  TransportSafetyResult,
} from "@/types";
import { filterByTransportSafety } from "./transportSafety";

export interface MatchResult {
  souvenir: Souvenir;
  /** 0-100 のマッチ度スコア */
  score: number;
  /** 6条件のうち口コミが裏付けている条件の数 */
  matchedConditions: number;
  warnings: TransportSafetyResult["warnings"];
  /** この商品に紐づく口コミ（スコア降順の根拠となったもの） */
  reviews: Review[];
}

const CONDITION_WEIGHTS = {
  receiverNationality: 30,
  relationship: 20,
  purpose: 20,
  transportMethod: 15,
  budget: 10,
  giverNationality: 5,
} as const;

/**
 * 6条件クロス検索。
 * 持ち運び安全判定で除外された商品を落としたうえで、口コミ属性との一致度でスコアリングする。
 */
export function matchSouvenirs(
  souvenirs: Souvenir[],
  reviews: Review[],
  criteria: SearchCriteria
): MatchResult[] {
  const safetyResults = filterByTransportSafety(souvenirs, criteria.transportMethod);

  const results: MatchResult[] = [];

  for (const { souvenir, excluded, warnings } of safetyResults) {
    if (excluded) continue;

    const relatedReviews = reviews.filter((review) => review.souvenir_id === souvenir.id);
    const { score, matchedConditions } = scoreSouvenir(souvenir, relatedReviews, criteria);

    results.push({
      souvenir,
      score,
      matchedConditions,
      warnings,
      reviews: relatedReviews,
    });
  }

  return results.sort((a, b) => b.score - a.score || b.souvenir.rating_avg - a.souvenir.rating_avg);
}

function scoreSouvenir(
  souvenir: Souvenir,
  reviews: Review[],
  criteria: SearchCriteria
): { score: number; matchedConditions: number } {
  if (reviews.length === 0) {
    // 口コミ未登録でも、予算・国が合っていれば控えめなベーススコアで候補に残す。
    let baseScore = 0;
    let matched = 0;
    if (criteria.partnerNationality && souvenir.countryCode === criteria.partnerNationality) {
      baseScore += CONDITION_WEIGHTS.receiverNationality * 0.5;
      matched += 1;
    }
    if (isWithinBudget(souvenir, criteria)) {
      baseScore += CONDITION_WEIGHTS.budget * 0.5;
      matched += 1;
    }
    return { score: Math.round(baseScore), matchedConditions: matched };
  }

  let best = { score: 0, matchedConditions: 0 };

  for (const review of reviews) {
    let score = 0;
    let matched = 0;

    if (criteria.partnerNationality && review.receiver_nationality === criteria.partnerNationality) {
      score += CONDITION_WEIGHTS.receiverNationality;
      matched += 1;
    }
    if (criteria.myNationality && review.giver_nationality === criteria.myNationality) {
      score += CONDITION_WEIGHTS.giverNationality;
      matched += 1;
    }
    if (criteria.relationship && review.relationship === criteria.relationship) {
      score += CONDITION_WEIGHTS.relationship;
      matched += 1;
    }
    if (criteria.purpose && review.purpose === criteria.purpose) {
      score += CONDITION_WEIGHTS.purpose;
      matched += 1;
    }
    if (criteria.transportMethod && review.transport_method === criteria.transportMethod) {
      score += CONDITION_WEIGHTS.transportMethod;
      matched += 1;
    }
    if (isWithinBudget(souvenir, criteria)) {
      score += CONDITION_WEIGHTS.budget;
      matched += 1;
    }

    // ★評価をボーナスとして加味（最大10点）
    score += (review.rating / 5) * 10;

    if (score > best.score) {
      best = { score: Math.min(100, Math.round(score)), matchedConditions: matched };
    }
  }

  return best;
}

/** 予算・人数条件の充足判定。総額 or 単価×人数のどちらでも判定できる。 */
export function isWithinBudget(souvenir: Souvenir, criteria: SearchCriteria): boolean {
  const perPerson = resolveBudgetPerPerson(criteria);
  if (perPerson === null) return false;
  return souvenir.price_min <= perPerson;
}

/** 総額予算 or 単価×人数から、1個あたりの上限予算を導出する。 */
export function resolveBudgetPerPerson(criteria: SearchCriteria): number | null {
  if (criteria.budgetPerPerson !== null && criteria.budgetPerPerson > 0) {
    return criteria.budgetPerPerson;
  }
  if (
    criteria.totalBudget !== null &&
    criteria.totalBudget > 0 &&
    criteria.headcount !== null &&
    criteria.headcount > 0
  ) {
    return criteria.totalBudget / criteria.headcount;
  }
  return null;
}

/** ウィザードの各ステップが入力済みかを判定する。 */
export function isStepComplete(criteria: SearchCriteria, step: number): boolean {
  switch (step) {
    case 0:
      return criteria.myNationality !== null;
    case 1:
      return criteria.partnerNationality !== null;
    case 2:
      return criteria.relationship !== null;
    case 3:
      return criteria.purpose !== null;
    case 4:
      return resolveBudgetPerPerson(criteria) !== null;
    case 5:
      return criteria.transportMethod !== null;
    default:
      return false;
  }
}
