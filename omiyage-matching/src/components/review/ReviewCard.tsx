"use client";

import { useState } from "react";
import { Languages, Loader2, Lock, MessageCircleWarning, Quote, Undo2 } from "lucide-react";
import type { Review } from "@/types";
import { Card, Chip, StarRating } from "@/components/ui/Card";
import { formatRelativeDate } from "@/lib/format";
import {
  localizedCountry,
  localizedPurpose,
  localizedRelationship,
  localizedTransport,
} from "@/lib/i18n";
import { translateReview, type TranslatedReviewBody } from "@/lib/translate";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { unlockPriceFor } from "@/lib/currency";

/**
 * 半匿名プロフィール対応の口コミカード。
 * - unlocked=false のとき、本文を backdrop-blur でボカしてアンロック導線を出す
 * - 各コメントに翻訳ボタンを置き、閲覧者の表示言語へ即座に切り替える
 */
export function ReviewCard({
  review,
  unlocked,
  isFreePreview = false,
  onRequestUnlock,
}: {
  review: Review;
  unlocked: boolean;
  /** 互恵性のため、ロック中でも1件だけ全文開示するプレビュー枠かどうか */
  isFreePreview?: boolean;
  onRequestUnlock: () => void;
}) {
  const { locale, t } = useLocale();
  const [translated, setTranslated] = useState<TranslatedReviewBody | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [translating, setTranslating] = useState(false);

  const isSameLanguage = review.original_language === locale;

  const handleTranslate = async () => {
    if (showTranslation) {
      setShowTranslation(false);
      return;
    }
    if (translated) {
      setShowTranslation(true);
      return;
    }

    setTranslating(true);
    try {
      const result = await translateReview(review, locale);
      setTranslated(result);
      setShowTranslation(true);
    } catch (error) {
      console.warn("[ReviewCard] translation failed", error);
    } finally {
      setTranslating(false);
    }
  };

  const body = showTranslation && translated ? translated : review;

  return (
    <Card className={`overflow-hidden p-5 ${isFreePreview ? "ring-2 ring-accent-400" : ""}`}>
      {isFreePreview && (
        <p className="-mx-5 -mt-5 mb-4 bg-accent px-5 py-1.5 text-[11px] font-black text-white">
          無料で全文公開中 — まず1件、読んでみてください
        </p>
      )}

      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-lg font-black text-primary"
            aria-hidden
          >
            {review.author_nickname.slice(0, 1)}
          </span>
          <div>
            <p className="text-sm font-black text-gray-800">{review.author_nickname}</p>
            <p className="text-[11px] font-bold text-gray-500">
              {review.author_attribute.summary}
              {review.author_attribute.duration && ` / ${review.author_attribute.duration}`}
            </p>
          </div>
        </div>
        <div className="text-right">
          <StarRating value={review.rating} />
          <p className="mt-1 text-[11px] text-gray-400">{formatRelativeDate(review.created_at)}</p>
        </div>
      </header>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <Chip tone="neutral">
          {localizedCountry(locale, review.giver_nationality)} →{" "}
          {localizedCountry(locale, review.receiver_nationality)}
        </Chip>
        <Chip tone="primary">{localizedRelationship(locale, review.relationship)}</Chip>
        <Chip tone="accent">{localizedPurpose(locale, review.purpose)}</Chip>
        <Chip tone="neutral">{localizedTransport(locale, review.transport_method)}</Chip>
        <Chip tone="neutral">{review.original_language.toUpperCase()}</Chip>
      </div>

      <GatedContent unlocked={unlocked || isFreePreview} onRequestUnlock={onRequestUnlock}>
        <div className="mt-4 space-y-3">
          {/* 翻訳ボタン: 原文と閲覧者の言語が違うときだけ出す */}
          {!isSameLanguage && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTranslate}
                disabled={translating}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1.5 text-xs font-bold text-accent-600 transition hover:bg-accent-100 disabled:opacity-60"
              >
                {translating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" aria-hidden />
                    {t("review.translating")}
                  </>
                ) : showTranslation ? (
                  <>
                    <Undo2 size={13} aria-hidden />
                    {t("review.showOriginal")}
                  </>
                ) : (
                  <>
                    <Languages size={13} aria-hidden />
                    {t("review.translate")}
                  </>
                )}
              </button>
              {showTranslation && (
                <span className="text-[10px] font-bold text-gray-400">
                  {t("review.machineTranslated")}
                </span>
              )}
            </div>
          )}

          <section>
            <h4 className="flex items-center gap-1 text-xs font-black text-gray-500">
              <Quote size={14} aria-hidden />
              {t("review.reaction")}
            </h4>
            <p className="mt-1 text-sm leading-relaxed text-gray-700">{body.reaction_text}</p>
          </section>

          {body.failure_story && (
            <section className="rounded-card bg-amber-50 p-3">
              <h4 className="flex items-center gap-1 text-xs font-black text-amber-700">
                <MessageCircleWarning size={14} aria-hidden />
                {t("review.failure")}
              </h4>
              <p className="mt-1 text-sm leading-relaxed text-amber-800">{body.failure_story}</p>
            </section>
          )}
        </div>
      </GatedContent>
    </Card>
  );
}

/**
 * コンテンツゲート。
 * ロック時は本文を DOM に残しつつ backdrop-blur でボカし、aria-hidden で読み上げ対象から外す。
 */
function GatedContent({
  unlocked,
  onRequestUnlock,
  children,
}: {
  unlocked: boolean;
  onRequestUnlock: () => void;
  children: React.ReactNode;
}) {
  const { t, currency, formatPrice } = useLocale();
  const planPrice = unlockPriceFor(currency);

  if (unlocked) return <>{children}</>;

  return (
    <div className="relative mt-4">
      <div aria-hidden className="select-none">
        {children}
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-card bg-white/40 backdrop-blur-[6px]">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-soft">
          <Lock size={18} aria-hidden />
        </span>
        <p className="px-4 text-center text-xs font-bold text-gray-600">
          {t("gate.blurbLine1")}
          <br />
          {t("gate.blurbLine2", { price: formatPrice(planPrice.amount, planPrice.currency) })}
        </p>
        <button type="button" className="btn-accent px-5 py-2 text-sm" onClick={onRequestUnlock}>
          {t("gate.readCta")}
        </button>
      </div>
    </div>
  );
}
