import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MOCK_REVIEWS, MOCK_SOUVENIRS } from "@/data/mock";
import {
  buildSeoPageData,
  collectSeoCombos,
  comboToSlug,
  comboUrl,
  findRelatedCombos,
  slugToCombo,
} from "@/lib/seo";
import { buildRanking } from "@/lib/ranking";
import { Card, Chip, StarRating } from "@/components/ui/Card";
import { formatPriceRange, countryLabel, purposeLabel, transportLabel } from "@/lib/format";
import { TEMPERATURE_ZONES } from "@/types";

/**
 * 自動SEOページ（国籍 × 用途 × 持ち運び）。
 *
 * - generateStaticParams: 口コミが存在する組み合わせをビルド時に SSG
 * - dynamicParams + revalidate: それ以外の組み合わせは ISR でオンデマンド生成し、
 *   データが増えるほどページ数が自動的に増える
 */
export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams(): { slug: string[] }[] {
  return collectSeoCombos(MOCK_REVIEWS).map((combo) => ({ slug: comboToSlug(combo) }));
}

export function generateMetadata({ params }: { params: { slug: string[] } }): Metadata {
  const combo = slugToCombo(params.slug);
  if (!combo) return { title: "お土産マッチング" };

  const data = buildSeoPageData(combo, MOCK_SOUVENIRS, MOCK_REVIEWS);

  return {
    title: data.title,
    description: data.description,
    alternates: { canonical: comboUrl(combo) },
    openGraph: {
      title: data.title,
      description: data.description,
      url: comboUrl(combo),
      type: "article",
    },
  };
}

export default function OmiyageSeoPage({ params }: { params: { slug: string[] } }) {
  const combo = slugToCombo(params.slug);
  if (!combo) notFound();

  const data = buildSeoPageData(combo, MOCK_SOUVENIRS, MOCK_REVIEWS);
  // ページの持ち運び条件に揃えたランキング（手荷物ページに液体が並ばないようにする）
  const ranking = buildRanking(
    "country",
    combo.receiver,
    data.relevantSouvenirs,
    data.transportReviews,
    5
  );
  const related = findRelatedCombos(combo, MOCK_REVIEWS);

  // 構造化データ: 検索結果に商品リストとして認識させる
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: data.title,
    description: data.description,
    numberOfItems: data.results.length,
    itemListElement: data.results.map((result, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: result.souvenir.name,
      ...(result.souvenir.review_count > 0 && {
        item: {
          "@type": "Product",
          name: result.souvenir.name,
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: result.souvenir.rating_avg,
            reviewCount: result.souvenir.review_count,
          },
        },
      }),
    })),
  };

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="space-y-3">
        <nav className="text-xs font-bold text-gray-400">
          <Link href="/" className="hover:text-primary">
            お土産マッチング
          </Link>
          <span className="mx-1">/</span>
          <span>{countryLabel(combo.receiver)}へのお土産</span>
        </nav>

        <h1 className="text-2xl font-black leading-snug text-gray-800 sm:text-3xl">{data.title}</h1>
        <p className="text-sm leading-relaxed text-gray-600">{data.description}</p>

        <div className="flex flex-wrap gap-1.5">
          <Chip tone="neutral">{countryLabel(combo.giver)} → {countryLabel(combo.receiver)}</Chip>
          <Chip tone="accent">{purposeLabel(combo.purpose)}</Chip>
          <Chip tone="primary">{transportLabel(combo.transport)}</Chip>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-black text-gray-800">
          この条件のおすすめ {data.results.length}件
        </h2>

        {data.results.length === 0 ? (
          <Card className="p-8 text-center text-sm font-bold text-gray-500">
            この組み合わせの口コミはまだありません。最初の1件を投稿すると、このページに掲載されます。
          </Card>
        ) : (
          <ol className="space-y-3">
            {data.results.map((result, index) => (
              <li key={result.souvenir.id}>
                <Card className="flex items-start gap-4 p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-black text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-black text-gray-800">{result.souvenir.name}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StarRating value={result.souvenir.rating_avg} size={13} />
                      <span className="text-xs text-gray-400">
                        口コミ {result.souvenir.review_count}件
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-black text-primary">
                      {formatPriceRange(
                        result.souvenir.price_min,
                        result.souvenir.price_max,
                        result.souvenir.currency
                      )}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Chip tone={result.souvenir.temperature_zone === "room_temp" ? "accent" : "warn"}>
                        {TEMPERATURE_ZONES[result.souvenir.temperature_zone]}
                      </Chip>
                      {result.souvenir.is_fragile && <Chip tone="warn">割れ物</Chip>}
                      {result.souvenir.is_liquid && <Chip tone="danger">液体</Chip>}
                    </div>
                    {result.warnings.map((warning) => (
                      <p
                        key={warning.code}
                        className="mt-2 rounded-card bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700"
                      >
                        {warning.message}
                      </p>
                    ))}
                  </div>
                </Card>
              </li>
            ))}
          </ol>
        )}
      </section>

      {ranking.entries.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-black text-gray-800">
            {countryLabel(combo.receiver)}へのお土産ランキング（{transportLabel(combo.transport)}）
          </h2>
          <Card className="divide-y divide-gray-100">
            {ranking.entries.map((entry) => (
              <div key={entry.souvenir.id} className="flex items-center gap-3 p-4">
                <span className="w-6 shrink-0 text-center text-sm font-black text-primary">
                  {entry.rank}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-gray-700">
                  {entry.souvenir.name}
                </span>
                <StarRating value={entry.averageRating} size={12} />
              </div>
            ))}
          </Card>
        </section>
      )}

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-black text-gray-800">同じ条件で他の国を見る</h2>
          <div className="flex flex-wrap gap-2">
            {related.map(({ combo: other, exact }) => (
              <Link
                key={comboToSlug(other).join("/")}
                href={`/omiyage/${comboToSlug(other).join("/")}`}
                className="rounded-full bg-white px-4 py-2 text-xs font-bold text-gray-600 shadow-soft transition hover:text-primary"
              >
                {countryLabel(other.receiver)}
                {/* 持ち運び方法まで一致しない場合は、何が違うのかを添える */}
                {!exact && (
                  <span className="ml-1 text-[10px] font-bold text-gray-400">
                    （{transportLabel(other.transport)}）
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      <Card className="flex flex-col items-center gap-3 bg-primary-50 p-6 text-center">
        <p className="text-sm font-bold text-primary-700">
          6条件で自分の状況に合ったお土産を探せます
        </p>
        <Link href="/" className="btn-primary text-sm">
          条件を入力して探す
        </Link>
      </Card>
    </main>
  );
}
