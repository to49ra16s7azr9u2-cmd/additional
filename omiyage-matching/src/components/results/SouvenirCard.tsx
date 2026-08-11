"use client";

import { AlertTriangle, ExternalLink, Info, Package, ShoppingCart, Snowflake } from "lucide-react";
import type { MatchResult } from "@/lib/matching";
import { Card, Chip, StarRating } from "@/components/ui/Card";
import { formatPriceRange, countryLabel } from "@/lib/format";
import { RATES_UPDATED_AT } from "@/lib/currency";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { TEMPERATURE_ZONES } from "@/types";
import { ReviewCard } from "@/components/review/ReviewCard";

export function SouvenirCard({
  result,
  unlocked,
  freePreviewReviewId = null,
  onRequestUnlock,
}: {
  result: MatchResult;
  unlocked: boolean;
  /** 無料で全文開示する口コミのID（互恵性のための先出し1件） */
  freePreviewReviewId?: string | null;
  onRequestUnlock: () => void;
}) {
  const { souvenir, score, matchedConditions, warnings, reviews } = result;
  const { formatConverted } = useLocale();

  // 価格帯の下限・上限それぞれを閲覧者通貨に換算した参考表示
  const convertedMin = formatConverted(souvenir.price_min, souvenir.currency);
  const convertedMax = formatConverted(souvenir.price_max, souvenir.currency);
  const convertedRange =
    convertedMin && convertedMax
      ? souvenir.price_min === souvenir.price_max
        ? convertedMin
        : `${convertedMin} 〜 ${convertedMax.replace(/^約\s*/, "")}`
      : null;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row">
        <div
          className="flex h-28 w-full shrink-0 items-center justify-center rounded-card bg-primary-50 text-4xl sm:w-28"
          aria-hidden
        >
          🎁
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-black leading-snug text-gray-800">{souvenir.name}</h3>
            <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-black text-white">
              マッチ度 {score}%
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StarRating value={souvenir.rating_avg} />
            <span className="text-xs text-gray-400">口コミ {souvenir.review_count}件</span>
          </div>

          <p className="mt-2 text-lg font-black text-primary">
            {formatPriceRange(souvenir.price_min, souvenir.price_max, souvenir.currency)}
          </p>
          {/* 現地通貨が本体。閲覧者の通貨は参考値として小さく添える */}
          {convertedRange && (
            <p className="text-xs font-bold text-gray-400">
              {convertedRange}
              <span className="ml-1 text-[10px]">（参考レート {RATES_UPDATED_AT} 時点）</span>
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Chip tone="neutral">{countryLabel(souvenir.countryCode)}</Chip>
            <Chip tone={souvenir.temperature_zone === "room_temp" ? "accent" : "warn"}>
              {souvenir.temperature_zone !== "room_temp" && <Snowflake size={12} aria-hidden />}
              {TEMPERATURE_ZONES[souvenir.temperature_zone]}
            </Chip>
            {souvenir.is_fragile && (
              <Chip tone="warn">
                <Package size={12} aria-hidden />
                割れ物
              </Chip>
            )}
            {souvenir.is_liquid && <Chip tone="danger">液体</Chip>}
            <Chip tone="primary">6条件中 {matchedConditions}件が一致</Chip>
          </div>

          {warnings.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {warnings.map((warning) => (
                <li
                  key={warning.code}
                  className={`flex items-start gap-2 rounded-card px-3 py-2 text-xs font-bold ${
                    warning.level === "warn"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-sky-50 text-sky-700"
                  }`}
                >
                  {warning.level === "warn" ? (
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />
                  ) : (
                    <Info size={14} className="mt-0.5 shrink-0" aria-hidden />
                  )}
                  {warning.message}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`https://example.test/buy/${souvenir.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary flex items-center gap-2 px-5 py-2 text-sm"
            >
              <ShoppingCart size={16} aria-hidden />
              購入する
              <ExternalLink size={14} aria-hidden />
            </a>
          </div>
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="space-y-3 border-t border-gray-100 bg-base p-5">
          <h4 className="text-xs font-black text-gray-500">
            この条件に近い口コミ（{reviews.length}件）
          </h4>
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              unlocked={unlocked}
              isFreePreview={review.id === freePreviewReviewId}
              onRequestUnlock={onRequestUnlock}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
