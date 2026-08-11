import type { MetadataRoute } from "next";
import { MOCK_REVIEWS } from "@/data/mock";
import { SITE_URL, collectSeoCombos, comboToSlug } from "@/lib/seo";
import { RANKING_CATEGORIES } from "@/lib/ranking";

/**
 * 自動生成されたSEOページをサイトマップに載せる。
 * 口コミが増えて組み合わせが増えれば、サイトマップも自動的に伸びる。
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const comboPages = collectSeoCombos(MOCK_REVIEWS).map((combo) => ({
    url: `${SITE_URL}/omiyage/${comboToSlug(combo).join("/")}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const rankingPages = RANKING_CATEGORIES.map((category) => ({
    url: `${SITE_URL}/ranking/${category.value}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...rankingPages,
    ...comboPages,
  ];
}
