import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import { MOCK_REVIEWS, MOCK_SOUVENIRS } from "@/data/mock";
import {
  RANKING_CATEGORIES,
  buildAllRankings,
  type RankingCategory,
} from "@/lib/ranking";
import { Card, Chip, StarRating } from "@/components/ui/Card";
import { formatPriceRange } from "@/lib/format";
import { SITE_URL } from "@/lib/seo";

/** カテゴリごとのランキングページ。カテゴリは固定なので全件 SSG し、ISRで更新する。 */
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams(): { category: RankingCategory }[] {
  return RANKING_CATEGORIES.map((category) => ({ category: category.value }));
}

function findCategory(value: string) {
  return RANKING_CATEGORIES.find((category) => category.value === value);
}

export function generateMetadata({ params }: { params: { category: string } }): Metadata {
  const category = findCategory(params.category);
  if (!category) return {};

  // ブランド名はルートレイアウトの title.template ("%s｜SouvenirMarket") が付与するので、
  // ここでは付けない（付けると "…｜SouvenirMarket｜SouvenirMarket" と二重になる）
  const title = `${category.label}お土産ランキング`;
  return {
    title,
    description: `${category.description}。実際に渡した人の口コミ件数と評価から自動集計したランキングです。`,
    alternates: { canonical: `${SITE_URL}/ranking/${category.value}` },
  };
}

export default function RankingPage({ params }: { params: { category: string } }) {
  const category = findCategory(params.category);
  if (!category) notFound();

  const rankings = buildAllRankings(category.value, MOCK_SOUVENIRS, MOCK_REVIEWS);

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <header className="space-y-3">
        <nav className="text-xs font-bold text-gray-400">
          <Link href="/" className="hover:text-primary">
            SouvenirMarket
          </Link>
          <span className="mx-1">/</span>
          <span>ランキング</span>
        </nav>
        <h1 className="flex items-center gap-2 text-2xl font-black text-gray-800 sm:text-3xl">
          <Trophy className="text-primary" size={28} aria-hidden />
          {category.label}お土産ランキング
        </h1>
        <p className="text-sm text-gray-600">{category.description}</p>

        <div className="flex flex-wrap gap-2 pt-2">
          {RANKING_CATEGORIES.map((option) => (
            <Link
              key={option.value}
              href={`/ranking/${option.value}`}
              className={`rounded-full px-4 py-2 text-xs font-bold shadow-soft transition ${
                option.value === category.value
                  ? "bg-primary text-white"
                  : "bg-white text-gray-600 hover:text-primary"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </header>

      {rankings.length === 0 ? (
        <Card className="p-8 text-center text-sm font-bold text-gray-500">
          ランキングを作れるだけの口コミがまだ集まっていません。
        </Card>
      ) : (
        rankings.map((ranking) => (
          <section key={ranking.key} className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-black text-gray-800">{ranking.label}</h2>
              <Chip tone="accent">口コミ {ranking.totalReviews}件</Chip>
            </div>

            <Card className="divide-y divide-gray-100">
              {ranking.entries.map((entry) => (
                <article key={entry.souvenir.id} className="flex items-start gap-4 p-5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                      entry.rank <= 3 ? "bg-primary text-white" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {entry.rank}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-black text-gray-800">{entry.souvenir.name}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StarRating value={entry.averageRating} size={13} />
                      <span className="text-xs text-gray-400">口コミ {entry.reviewCount}件</span>
                    </div>
                    <p className="mt-1 text-sm font-black text-primary">
                      {formatPriceRange(
                        entry.souvenir.price_min,
                        entry.souvenir.price_max,
                        entry.souvenir.currency
                      )}
                    </p>
                    {entry.topReview && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-gray-500">
                        「{entry.topReview.reaction_text}」
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </Card>
          </section>
        ))
      )}
    </main>
  );
}
