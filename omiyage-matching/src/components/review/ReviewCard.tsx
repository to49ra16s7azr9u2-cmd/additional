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
import { buildSnippet } from "@/lib/behavioral";
import { translateReview, type TranslatedReviewBody } from "@/lib/translate";
import { useLocale } from "@/components/i18n/LocaleProvider";

/**
 * 半匿名プロフィール対応の口コミカード。
 *
 * - 未アンロックでも書き出しは読める（スニペット）。続きと失敗談だけをゲートする
 * - 翻訳ボタンはゲートの外に置く。スニペットが読めない言語では
 *   「軽く見る」自体が成立しないため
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
  const showFull = unlocked || isFreePreview;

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
  const snippet = buildSnippet(body.reaction_text);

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

      {/* 翻訳ボタンはゲートの外。読めない言語のスニペットは「軽く見る」の役に立たない */}
      {!isSameLanguage && (
        <div className="mt-3 flex items-center gap-2">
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

      <section className="mt-4">
        <h4 className="flex items-center gap-1 text-xs font-black text-gray-500">
          <Quote size={14} aria-hidden />
          {t("review.reaction")}
        </h4>

        {showFull ? (
          <p className="mt-1 text-sm leading-relaxed text-gray-700">{body.reaction_text}</p>
        ) : (
          <>
            {/* 書き出しは誰でも読める */}
            <p className="mt-1 text-sm leading-relaxed text-gray-700">
              {snippet.text}
              {snippet.truncated && <span className="text-gray-400">…</span>}
            </p>

            {snippet.truncated && (
              <GateOverlay
                onRequestUnlock={onRequestUnlock}
                hasFailureStory={Boolean(review.failure_story)}
              />
            )}
          </>
        )}
      </section>

      {/* 失敗談は未アンロックでは存在だけ示す。中身がこのサービスの核心的な価値のため */}
      {showFull
        ? body.failure_story && (
            <section className="mt-3 rounded-card bg-amber-50 p-3">
              <h4 className="flex items-center gap-1 text-xs font-black text-amber-700">
                <MessageCircleWarning size={14} aria-hidden />
                {t("review.failure")}
              </h4>
              <p className="mt-1 text-sm leading-relaxed text-amber-800">{body.failure_story}</p>
            </section>
          )
        : review.failure_story && (
            <p className="mt-3 flex items-center gap-1 rounded-card bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
              <MessageCircleWarning size={13} aria-hidden />
              この口コミには失敗談があります
            </p>
          )}
    </Card>
  );
}

/**
 * すりガラス風のゲート。
 *
 * ボカシの下に置くのは本文ではなくスケルトンのバー。
 * 本物のテキストを DOM に入れると、ソースを見るだけで読めてしまい
 * ゲートの意味がなくなる（CSS のボカシは見た目を隠すだけで、内容は隠さない）。
 * 続きの本文はサーバー側で切り落として送らないのが前提。
 */
function GateOverlay({
  onRequestUnlock,
  hasFailureStory,
}: {
  onRequestUnlock: () => void;
  hasFailureStory: boolean;
}) {
  const { t } = useLocale();

  return (
    <div className="relative mt-2 min-h-[104px]">
      <div aria-hidden className="space-y-2 pt-1">
        {["w-full", "w-11/12", "w-8/12"].map((width) => (
          <span key={width} className={`block h-3.5 rounded-full bg-gray-100 ${width}`} />
        ))}
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-card bg-white/40 backdrop-blur-[6px]">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white shadow-soft">
          <Lock size={16} aria-hidden />
        </span>
        <p className="px-4 text-center text-xs font-bold text-gray-600">
          {hasFailureStory ? t("gate.blurbLine1") : t("gate.blurbLine1Short")}
          <br />
          {t("gate.blurbLine2")}
        </p>
        <button type="button" className="btn-accent px-5 py-1.5 text-xs" onClick={onRequestUnlock}>
          {t("gate.readCta")}
        </button>
      </div>
    </div>
  );
}
