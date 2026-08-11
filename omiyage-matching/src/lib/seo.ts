import {
  COUNTRIES,
  PURPOSES,
  TRANSPORT_METHODS,
  type CountryCode,
  type PurposeType,
  type Review,
  type Souvenir,
  type TransportMethod,
} from "@/types";
import { matchSouvenirs, type MatchResult } from "./matching";
import { filterByTransportSafety } from "./transportSafety";

/**
 * 自動SEOページ生成。
 *
 * 「国籍 × 用途 × 持ち運び」の組み合わせごとに静的ページを生成する。
 * ビルド時は口コミが実在する組み合わせだけを SSG し、それ以外は ISR で
 * オンデマンド生成する（データが増えるほどページも自動的に増える）。
 */

export interface SeoCombo {
  giver: CountryCode;
  receiver: CountryCode;
  purpose: PurposeType;
  transport: TransportMethod;
}

/** URL スラッグ形式: jp-to-mx/business_trip/flight_carryon */
export function comboToSlug(combo: SeoCombo): string[] {
  return [
    `${combo.giver.toLowerCase()}-to-${combo.receiver.toLowerCase()}`,
    combo.purpose,
    combo.transport,
  ];
}

export function slugToCombo(slug: string[]): SeoCombo | null {
  if (slug.length !== 3) return null;

  const [route, purpose, transport] = slug;
  const match = /^([a-z]{2})-to-([a-z]{2})$/.exec(route);
  if (!match) return null;

  const giver = match[1].toUpperCase() as CountryCode;
  const receiver = match[2].toUpperCase() as CountryCode;

  if (!COUNTRIES.some((c) => c.code === giver)) return null;
  if (!COUNTRIES.some((c) => c.code === receiver)) return null;
  if (!PURPOSES.some((p) => p.value === purpose)) return null;
  if (!TRANSPORT_METHODS.some((t) => t.value === transport)) return null;

  return {
    giver,
    receiver,
    purpose: purpose as PurposeType,
    transport: transport as TransportMethod,
  };
}

/**
 * ビルド時に静的生成する組み合わせを、実データから抽出する。
 * 口コミが1件以上ある組み合わせだけを返すので、中身の薄いページを量産しない。
 */
export function collectSeoCombos(reviews: Review[], minReviews = 1): SeoCombo[] {
  const counts = new Map<string, { combo: SeoCombo; count: number }>();

  for (const review of reviews) {
    const combo: SeoCombo = {
      giver: review.giver_nationality,
      receiver: review.receiver_nationality,
      purpose: review.purpose,
      transport: review.transport_method,
    };
    const key = comboToSlug(combo).join("/");
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { combo, count: 1 });
    }
  }

  return [...counts.values()]
    .filter((entry) => entry.count >= minReviews)
    .sort((a, b) => b.count - a.count)
    .map((entry) => entry.combo);
}

export interface SeoPageData {
  combo: SeoCombo;
  results: MatchResult[];
  reviews: Review[];
  /** このページの文脈に合い、かつ持ち運び安全判定を通過した商品 */
  relevantSouvenirs: Souvenir[];
  /** この持ち運び方法で実際に運ばれた口コミ（ページ内ランキングの母集団） */
  transportReviews: Review[];
  title: string;
  description: string;
}

/** SEOページ1枚分のデータを組み立てる。 */
export function buildSeoPageData(
  combo: SeoCombo,
  souvenirs: Souvenir[],
  reviews: Review[]
): SeoPageData {
  const relevantReviews = reviews.filter(
    (review) =>
      review.giver_nationality === combo.giver &&
      review.receiver_nationality === combo.receiver &&
      review.purpose === combo.purpose &&
      review.transport_method === combo.transport
  );

  // このページの文脈（「A国からB国へ持っていく」）に合う商品だけを対象にする。
  // 無関係な第三国の商品が並ぶとページの主題とずれるため。
  const inScope = souvenirs.filter(
    (souvenir) => souvenir.countryCode === combo.giver || souvenir.countryCode === combo.receiver
  );

  // さらに持ち運び安全判定で除外される商品（手荷物ページの液体など）を落とす。
  // 「手荷物で没収された」という失敗談の口コミが存在しても、その商品を
  // 手荷物ページのおすすめ・ランキングに載せてはいけない。
  const relevantSouvenirs = filterByTransportSafety(inScope, combo.transport)
    .filter((result) => !result.excluded)
    .map((result) => result.souvenir);

  const results = matchSouvenirs(relevantSouvenirs, reviews, {
    myNationality: combo.giver,
    partnerNationality: combo.receiver,
    relationship: null,
    purpose: combo.purpose,
    totalBudget: null,
    budgetPerPerson: null,
    headcount: null,
    transportMethod: combo.transport,
  })
    .filter((result) => result.reviews.length > 0)
    .slice(0, 20);

  const giverLabel = countryLabelOf(combo.giver);
  const receiverLabel = countryLabelOf(combo.receiver);
  const purposeLabel = PURPOSES.find((p) => p.value === combo.purpose)?.label ?? combo.purpose;
  const transportLabel =
    TRANSPORT_METHODS.find((t) => t.value === combo.transport)?.label ?? combo.transport;

  return {
    combo,
    results,
    reviews: relevantReviews,
    relevantSouvenirs,
    // ランキングもページの持ち運び条件に揃える（手荷物ページに液体が並ぶのを防ぐ）
    transportReviews: reviews.filter((review) => review.transport_method === combo.transport),
    title: `${giverLabel}から${receiverLabel}へ｜${purposeLabel}のお土産（${transportLabel}）`,
    description:
      `${giverLabel}から${receiverLabel}の相手へ、${purposeLabel}で渡すお土産のおすすめ。` +
      `${transportLabel}で安全に持ち運べる商品を、実際に渡した人の口コミ${relevantReviews.length}件から厳選しました。`,
  };
}

function countryLabelOf(code: CountryCode): string {
  return COUNTRIES.find((c) => c.code === code)?.label ?? code;
}

/**
 * 内部リンク用に「同じ条件の他の国」のページを探す。
 * 用途と持ち運びが揃う組み合わせを優先し、足りなければ用途一致まで緩める
 * （完全一致だけだとリンクが1本も張れず、回遊もクロールもされないため）。
 */
export function findRelatedCombos(
  combo: SeoCombo,
  reviews: Review[],
  limit = 8
): { combo: SeoCombo; exact: boolean }[] {
  const all = collectSeoCombos(reviews).filter((other) => other.receiver !== combo.receiver);

  const exact = all.filter(
    (other) => other.purpose === combo.purpose && other.transport === combo.transport
  );
  const loose = all.filter(
    (other) => other.purpose === combo.purpose && other.transport !== combo.transport
  );

  const seen = new Set<CountryCode>();
  const picked: { combo: SeoCombo; exact: boolean }[] = [];

  for (const [list, isExact] of [
    [exact, true],
    [loose, false],
  ] as const) {
    for (const candidate of list) {
      if (picked.length >= limit) break;
      if (seen.has(candidate.receiver)) continue;
      seen.add(candidate.receiver);
      picked.push({ combo: candidate, exact: isExact });
    }
  }

  return picked;
}

/** サイト全体の正規URLを組み立てる。 */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://omiyage-matching.example";

export function comboUrl(combo: SeoCombo): string {
  return `${SITE_URL}/omiyage/${comboToSlug(combo).join("/")}`;
}
