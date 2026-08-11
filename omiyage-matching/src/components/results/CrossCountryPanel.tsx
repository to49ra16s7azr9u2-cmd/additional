"use client";

import { Globe2 } from "lucide-react";
import { COUNTRIES } from "@/types";
import { MATCH_LEVEL_LABEL, type CrossCountryExample } from "@/lib/crossCountry";
import { Card, Chip, StarRating } from "@/components/ui/Card";
import { formatPriceRange } from "@/lib/format";
import { localizedCountry } from "@/lib/i18n";
import { useLocale } from "@/components/i18n/LocaleProvider";

/**
 * 「同じ条件の他の国の例を見る」の結果パネル。
 * 相手の国だけを差し替えた横断結果を、国ごとに並べて比較できるようにする。
 */
export function CrossCountryPanel({ examples }: { examples: CrossCountryExample[] }) {
  const { locale, t } = useLocale();

  if (examples.length === 0) {
    return (
      <Card className="p-6 text-center text-sm font-bold text-gray-500">
        {t("search.empty")}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="flex items-center gap-2 text-base font-black text-gray-800">
        <Globe2 size={18} className="text-accent" aria-hidden />
        {t("search.otherCountries")}
      </h3>

      <div className="grid gap-4 sm:grid-cols-2">
        {examples.map((example) => {
          const flag = COUNTRIES.find((c) => c.code === example.countryCode)?.flag ?? "🌏";

          return (
            <Card key={example.countryCode} className="p-5">
              <header className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-2 text-sm font-black text-gray-800">
                  <span className="text-xl" aria-hidden>
                    {flag}
                  </span>
                  {localizedCountry(locale, example.countryCode)}
                </h4>
                <div className="flex shrink-0 flex-wrap justify-end gap-1">
                  {/* 完全一致がない国は、どこまで条件を緩めたかを明示する */}
                  <Chip tone={example.matchLevel === "exact" ? "primary" : "neutral"}>
                    {MATCH_LEVEL_LABEL[example.matchLevel]}
                  </Chip>
                  <Chip tone="accent">{t("seo.reviewCount", { count: example.reviewCount })}</Chip>
                </div>
              </header>

              <ul className="mt-3 space-y-2.5">
                {example.topResults.map((result) => (
                  <li
                    key={result.souvenir.id}
                    className="flex items-start justify-between gap-3 border-t border-gray-100 pt-2.5 first:border-0 first:pt-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-gray-700">
                        {result.souvenir.name}
                      </p>
                      <p className="text-xs font-bold text-primary">
                        {formatPriceRange(
                          result.souvenir.price_min,
                          result.souvenir.price_max,
                          result.souvenir.currency
                        )}
                      </p>
                    </div>
                    <StarRating value={result.souvenir.rating_avg} size={12} />
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
