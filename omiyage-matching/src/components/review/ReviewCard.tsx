"use client";

import { Lock, MessageCircleWarning, Quote } from "lucide-react";
import type { Review } from "@/types";
import { Card, Chip, StarRating } from "@/components/ui/Card";
import {
  countryLabel,
  formatRelativeDate,
  purposeLabel,
  relationshipLabel,
  transportLabel,
} from "@/lib/format";

/**
 * 半匿名プロフィール対応の口コミカード。
 * unlocked=false のとき、本文にすりガラス風のボカシ（backdrop-blur）をかけて
 * アンロック誘導モーダルへ導線を出す。
 */
export function ReviewCard({
  review,
  unlocked,
  onRequestUnlock,
}: {
  review: Review;
  unlocked: boolean;
  onRequestUnlock: () => void;
}) {
  return (
    <Card className="overflow-hidden p-5">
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
              {review.author_attribute.duration && ` / 滞在歴 ${review.author_attribute.duration}`}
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
          {countryLabel(review.giver_nationality)} → {countryLabel(review.receiver_nationality)}
        </Chip>
        <Chip tone="primary">{relationshipLabel(review.relationship)}</Chip>
        <Chip tone="accent">{purposeLabel(review.purpose)}</Chip>
        <Chip tone="neutral">{transportLabel(review.transport_method)}</Chip>
      </div>

      <GatedContent unlocked={unlocked} onRequestUnlock={onRequestUnlock}>
        <div className="mt-4 space-y-3">
          <section>
            <h4 className="flex items-center gap-1 text-xs font-black text-gray-500">
              <Quote size={14} aria-hidden />
              渡した時のリアクション
            </h4>
            <p className="mt-1 text-sm leading-relaxed text-gray-700">{review.reaction_text}</p>
          </section>

          {review.failure_story && (
            <section className="rounded-card bg-amber-50 p-3">
              <h4 className="flex items-center gap-1 text-xs font-black text-amber-700">
                <MessageCircleWarning size={14} aria-hidden />
                失敗談
              </h4>
              <p className="mt-1 text-sm leading-relaxed text-amber-800">{review.failure_story}</p>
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
          渡した時のリアルな反応・失敗談は
          <br />
          口コミを1件書くと1ヶ月見放題になります
        </p>
        <button type="button" className="btn-accent px-5 py-2 text-sm" onClick={onRequestUnlock}>
          口コミを書いて読む
        </button>
      </div>
    </div>
  );
}
