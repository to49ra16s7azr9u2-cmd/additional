import type { Review, SearchCriteria, Souvenir } from "@/types";

/**
 * 課金・投稿を促す前に「いま何が読めるのか」を提示するための集計。
 * 金額を提示する画面より先に、この数字を必ず表示する。
 */
export interface ContentStats {
  /** サイト全体の口コミ数 */
  totalReviews: number;
  /** サイト全体の掲載商品数 */
  totalSouvenirs: number;
  /** 現在の検索条件に一致する口コミ数（条件未指定なら null） */
  matchingReviews: number | null;
  /** 現在の検索条件に一致する商品数（条件未指定なら null） */
  matchingSouvenirs: number | null;
}

export function getContentStats(
  souvenirs: Souvenir[],
  reviews: Review[],
  criteria: SearchCriteria | null
): ContentStats {
  const base: ContentStats = {
    totalReviews: reviews.length,
    totalSouvenirs: souvenirs.length,
    matchingReviews: null,
    matchingSouvenirs: null,
  };

  if (!criteria) return base;

  const matched = reviews.filter((review) => matchesCriteria(review, criteria));
  const souvenirIds = new Set(matched.map((review) => review.souvenir_id));

  return {
    ...base,
    matchingReviews: matched.length,
    matchingSouvenirs: souvenirIds.size,
  };
}

/** 指定された条件だけを見て一致判定する（未指定の条件は無視する）。 */
export function matchesCriteria(review: Review, criteria: Partial<SearchCriteria>): boolean {
  if (criteria.myNationality && review.giver_nationality !== criteria.myNationality) return false;
  if (criteria.partnerNationality && review.receiver_nationality !== criteria.partnerNationality) {
    return false;
  }
  if (criteria.relationship && review.relationship !== criteria.relationship) return false;
  if (criteria.purpose && review.purpose !== criteria.purpose) return false;
  if (criteria.transportMethod && review.transport_method !== criteria.transportMethod) return false;
  return true;
}
