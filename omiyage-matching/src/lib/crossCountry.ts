import { COUNTRIES, type CountryCode, type Review, type SearchCriteria, type Souvenir } from "@/types";
import { matchSouvenirs, type MatchResult } from "./matching";

/**
 * 「同じ条件の他の国の例を見る」。
 *
 * 相手の国籍だけを差し替えて、関係性・用途・持ち運びはそのまま横断検索する。
 * ただし3条件すべての完全一致を要求すると他国にデータが残らないことが多いため、
 * 一致しなければ条件を段階的に緩めて「近い例」を必ず拾う（緩めた度合いはUIに明示する）。
 */

/** 一致の厳密さ。数字が小さいほど元の条件に近い。 */
export type MatchLevel = "exact" | "purpose_transport" | "purpose" | "country_only";

export const MATCH_LEVEL_LABEL: Record<MatchLevel, string> = {
  exact: "同じ条件",
  purpose_transport: "用途・持ち運びが一致",
  purpose: "用途が一致",
  country_only: "この国の口コミ",
};

export interface CrossCountryExample {
  countryCode: CountryCode;
  /** どこまで条件が一致しているか */
  matchLevel: MatchLevel;
  /** その国での口コミ件数（matchLevel の条件での件数） */
  reviewCount: number;
  /** スコア上位の候補（既定3件） */
  topResults: MatchResult[];
}

/** 緩和の順序。上から順に試し、最初に口コミが見つかった段階を採用する。 */
const RELAXATION_LADDER: {
  level: MatchLevel;
  predicate: (review: Review, criteria: SearchCriteria) => boolean;
}[] = [
  {
    level: "exact",
    predicate: (review, criteria) =>
      (!criteria.relationship || review.relationship === criteria.relationship) &&
      (!criteria.purpose || review.purpose === criteria.purpose) &&
      (!criteria.transportMethod || review.transport_method === criteria.transportMethod),
  },
  {
    level: "purpose_transport",
    predicate: (review, criteria) =>
      (!criteria.purpose || review.purpose === criteria.purpose) &&
      (!criteria.transportMethod || review.transport_method === criteria.transportMethod),
  },
  {
    level: "purpose",
    predicate: (review, criteria) => !criteria.purpose || review.purpose === criteria.purpose,
  },
  { level: "country_only", predicate: () => true },
];

export function findCrossCountryExamples(
  souvenirs: Souvenir[],
  reviews: Review[],
  criteria: SearchCriteria,
  options: { limitPerCountry?: number; maxCountries?: number } = {}
): CrossCountryExample[] {
  const { limitPerCountry = 3, maxCountries = 6 } = options;

  const examples: CrossCountryExample[] = [];

  for (const country of COUNTRIES) {
    // 現在選択中の相手国はスキップ（「他の国」の一覧なので）
    if (country.code === criteria.partnerNationality) continue;

    const inCountry = reviews.filter((review) => review.receiver_nationality === country.code);
    if (inCountry.length === 0) continue;

    // 条件を厳しい順に試し、最初にヒットした段階を採用する
    const step = RELAXATION_LADDER.map((rung) => ({
      level: rung.level,
      matched: inCountry.filter((review) => rung.predicate(review, criteria)),
    })).find((candidate) => candidate.matched.length > 0);

    if (!step) continue;

    const swapped: SearchCriteria = { ...criteria, partnerNationality: country.code };
    const matchedSouvenirIds = new Set(step.matched.map((review) => review.souvenir_id));

    const topResults = matchSouvenirs(souvenirs, reviews, swapped)
      .filter((result) => matchedSouvenirIds.has(result.souvenir.id))
      .slice(0, limitPerCountry);

    if (topResults.length === 0) continue;

    examples.push({
      countryCode: country.code,
      matchLevel: step.level,
      reviewCount: step.matched.length,
      topResults,
    });
  }

  // 元の条件に近い国を優先し、次に件数の多い国を出す
  const levelOrder: MatchLevel[] = ["exact", "purpose_transport", "purpose", "country_only"];

  return examples
    .sort(
      (a, b) =>
        levelOrder.indexOf(a.matchLevel) - levelOrder.indexOf(b.matchLevel) ||
        b.reviewCount - a.reviewCount
    )
    .slice(0, maxCountries);
}
