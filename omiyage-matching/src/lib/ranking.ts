import {
  COUNTRIES,
  PURPOSES,
  RELATIONSHIPS,
  TRANSPORT_METHODS,
  type Review,
  type Souvenir,
} from "@/types";

/**
 * カテゴリごとのランキング自動生成。
 *
 * 口コミデータから「相手の国 / 用途 / 持ち運び / 関係性」の軸ごとにランキングを組み立てる。
 * SEOページとランキングページの両方から同じ関数を使う。
 */

export type RankingCategory = "country" | "purpose" | "transport" | "relationship";

export const RANKING_CATEGORIES: { value: RankingCategory; label: string; description: string }[] = [
  { value: "country", label: "相手の国別", description: "渡す相手の国ごとに喜ばれたお土産" },
  { value: "purpose", label: "用途別", description: "帰省・出張・お礼などシーン別の定番" },
  { value: "transport", label: "持ち運び別", description: "手荷物・預け荷物・陸路で安全に運べる品" },
  { value: "relationship", label: "関係性別", description: "上司・友人・配偶者の家族など相手別" },
];

export interface RankingEntry {
  rank: number;
  souvenir: Souvenir;
  reviewCount: number;
  averageRating: number;
  /** 順位付けに使ったスコア（件数と評価の合成） */
  score: number;
  /** ランキングの根拠として代表的な口コミ1件 */
  topReview: Review | null;
}

export interface Ranking {
  category: RankingCategory;
  /** カテゴリ内のキー（例: country なら "MX"） */
  key: string;
  label: string;
  entries: RankingEntry[];
  totalReviews: number;
}

/** 口コミからカテゴリのキーを取り出す。 */
function keyOf(review: Review, category: RankingCategory): string {
  switch (category) {
    case "country":
      return review.receiver_nationality;
    case "purpose":
      return review.purpose;
    case "transport":
      return review.transport_method;
    case "relationship":
      return review.relationship;
  }
}

/** カテゴリのキーに対応する表示ラベル。 */
export function rankingKeyLabel(category: RankingCategory, key: string): string {
  switch (category) {
    case "country":
      return COUNTRIES.find((c) => c.code === key)?.label ?? key;
    case "purpose":
      return PURPOSES.find((p) => p.value === key)?.label ?? key;
    case "transport":
      return TRANSPORT_METHODS.find((t) => t.value === key)?.label ?? key;
    case "relationship":
      return RELATIONSHIPS.find((r) => r.value === key)?.label ?? key;
  }
}

/**
 * 単一のランキングを構築する。
 * スコアは「件数の対数 × 平均評価」。1件だけ★5の商品が上位を独占しないようにする。
 */
export function buildRanking(
  category: RankingCategory,
  key: string,
  souvenirs: Souvenir[],
  reviews: Review[],
  limit = 10
): Ranking {
  const relevant = reviews.filter((review) => keyOf(review, category) === key);
  const bySouvenir = new Map<string, Review[]>();

  for (const review of relevant) {
    const list = bySouvenir.get(review.souvenir_id) ?? [];
    list.push(review);
    bySouvenir.set(review.souvenir_id, list);
  }

  const entries: Omit<RankingEntry, "rank">[] = [];

  for (const [souvenirId, souvenirReviews] of bySouvenir) {
    const souvenir = souvenirs.find((s) => s.id === souvenirId);
    if (!souvenir) continue;

    const averageRating =
      souvenirReviews.reduce((sum, review) => sum + review.rating, 0) / souvenirReviews.length;
    const score = Math.log2(souvenirReviews.length + 1) * averageRating;

    const topReview = [...souvenirReviews].sort(
      (a, b) => b.rating - a.rating || b.created_at.getTime() - a.created_at.getTime()
    )[0];

    entries.push({ souvenir, reviewCount: souvenirReviews.length, averageRating, score, topReview });
  }

  const ranked = entries
    .sort((a, b) => b.score - a.score || b.reviewCount - a.reviewCount)
    .slice(0, limit)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));

  return {
    category,
    key,
    label: rankingKeyLabel(category, key),
    entries: ranked,
    totalReviews: relevant.length,
  };
}

/**
 * カテゴリ内の全ランキングを自動生成する。
 * データが存在するキーだけを返すので、空のランキングページは作られない。
 */
export function buildAllRankings(
  category: RankingCategory,
  souvenirs: Souvenir[],
  reviews: Review[],
  limit = 10
): Ranking[] {
  const keys = new Set(reviews.map((review) => keyOf(review, category)));

  return [...keys]
    .map((key) => buildRanking(category, key, souvenirs, reviews, limit))
    .filter((ranking) => ranking.entries.length > 0)
    .sort((a, b) => b.totalReviews - a.totalReviews);
}
