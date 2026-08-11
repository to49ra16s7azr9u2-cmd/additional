"use client";

import { useEffect } from "react";
import { Check, CreditCard, Gift, MessageSquareText, Package, Users, X } from "lucide-react";
import type { ContentStats } from "@/lib/stats";
import type { PriceFraming, SocialProof } from "@/lib/behavioral";

import { useLocale } from "@/components/i18n/LocaleProvider";

/**
 * アンロック誘導モーダル。
 *
 * 金額を提示する前に、いま読める口コミ数・商品数を必ず表示する
 * （何にお金を払うのかが分からないまま決済に進ませない）。
 */
export function UnlockModal({
  open,
  stats,
  priceFraming,
  socialProof,
  onClose,
  onStartPosting,
  onPay,
  paying = false,
}: {
  open: boolean;
  stats: ContentStats;
  priceFraming: PriceFraming;
  socialProof: SocialProof;
  onClose: () => void;
  onStartPosting: () => void;
  onPay: () => void;
  paying?: boolean;
}) {
  const { t, formatPrice, formatConverted } = useLocale();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
    >
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onClose} aria-hidden />

      <div className="relative my-auto w-full max-w-md rounded-card bg-white p-7 shadow-softlg">
        <button
          type="button"
          onClick={onClose}
          aria-label="close"
          className="absolute right-4 top-4 rounded-full p-1 text-gray-400 transition hover:bg-gray-100"
        >
          <X size={20} aria-hidden />
        </button>

        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary">
            <Gift size={26} aria-hidden />
          </span>
          <h2 id="unlock-modal-title" className="mt-3 text-xl font-black text-gray-800">
            {t("unlock.title")}
          </h2>
        </div>

        {/* 支払わせる前に、いま何が読めるのかを数字で示す */}
        <div className="mt-5 rounded-card bg-base p-4">
          <div className="grid grid-cols-2 gap-3">
            <StatBox
              icon={<MessageSquareText size={16} aria-hidden />}
              value={stats.totalReviews}
              label={t("review.reaction")}
            />
            <StatBox
              icon={<Package size={16} aria-hidden />}
              value={stats.totalSouvenirs}
              label="products"
            />
          </div>
          <p className="mt-3 text-center text-xs font-bold text-gray-500">
            {t("unlock.stats", { reviews: stats.totalReviews, souvenirs: stats.totalSouvenirs })}
          </p>
          {stats.matchingReviews !== null && (
            <p className="mt-1 text-center text-xs font-black text-primary">
              {t("unlock.statsForCondition", { reviews: stats.matchingReviews })}
            </p>
          )}

          {/* 社会的証明はすべて実データの件数。水増しした閲覧者数などは出さない */}
          {socialProof.peopleCount > 0 && (
            <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-bold text-gray-500">
              <Users size={12} aria-hidden />
              この条件で {socialProof.peopleCount}人 が実際に渡しています
              {socialProof.failureCount > 0 && `（うち${socialProof.failureCount}件に失敗談あり）`}
            </p>
          )}
        </div>

        <ul className="mt-4 space-y-1.5">
          {[
            "6条件クロス検索の結果をフル表示",
            "渡した時のリアルな反応を全文閲覧",
            "「機内持ち込みで没収された」等の失敗談",
          ].map((benefit) => (
            <li key={benefit} className="flex items-start gap-2 text-xs font-bold text-accent-600">
              <Check size={14} className="mt-0.5 shrink-0" aria-hidden />
              {benefit}
            </li>
          ))}
        </ul>

        {/* 2つのアンロック経路 */}
        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={onStartPosting}
            className="flex w-full items-center justify-between gap-3 rounded-card border-2 border-accent bg-accent-50 px-5 py-4 text-left transition hover:bg-accent-100"
          >
            <span>
              <span className="block text-sm font-black text-gray-800">{t("unlock.freeTitle")}</span>
              <span className="block text-[11px] font-bold text-gray-500">
                {t("unlock.freeNote")}
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-black text-white">
              {t("unlock.freePrice")}
            </span>
          </button>

          <button
            type="button"
            onClick={onPay}
            disabled={paying}
            className="flex w-full items-center justify-between gap-3 rounded-card border-2 border-gray-100 px-5 py-4 text-left transition hover:border-primary disabled:opacity-60"
          >
            <span className="flex items-center gap-2">
              <CreditCard size={18} className="shrink-0 text-primary" aria-hidden />
              <span>
                <span className="block text-sm font-black text-gray-800">
                  {t("unlock.paidTitle")}
                </span>
                <span className="block text-[11px] font-bold text-gray-500">
                  {t("unlock.paidNote")}／1日あたり約
                  {formatPrice(priceFraming.perDay, priceFraming.currency)}
                </span>
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-black text-white">
              {formatPrice(priceFraming.amount, priceFraming.currency)}
            </span>
          </button>
        </div>

        {/* アンカーは恣意的な参照点ではなく、いま検討中のお土産の実際の平均価格 */}
        {priceFraming.averageSouvenirPrice !== null && priceFraming.averageSouvenirCurrency && (
          <p className="mt-3 text-center text-[11px] font-bold text-gray-400">
            いま検討中のお土産は平均{" "}
            {formatPrice(priceFraming.averageSouvenirPrice, priceFraming.averageSouvenirCurrency)}
            {/* 現地通貨が本体。閲覧者通貨は参考値として括弧で添える */}
            {(() => {
              const converted = formatConverted(
                priceFraming.averageSouvenirPrice,
                priceFraming.averageSouvenirCurrency
              );
              return converted ? `（${converted}）` : "";
            })()}
            。 失敗して選び直すより、先に他の人の結果を見るほうが安く済みます。
          </p>
        )}

        <button
          type="button"
          className="mt-3 w-full rounded-full py-2 text-sm font-bold text-gray-400 transition hover:text-gray-600"
          onClick={onClose}
        >
          {t("unlock.later")}
        </button>
      </div>
    </div>
  );
}

function StatBox({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-card bg-white p-3 text-center shadow-soft">
      <span className="flex items-center justify-center gap-1 text-primary">{icon}</span>
      <p className="mt-1 text-2xl font-black leading-none text-gray-800">{value}</p>
      <p className="mt-1 truncate text-[10px] font-bold text-gray-400">{label}</p>
    </div>
  );
}
