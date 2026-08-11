"use client";

import { useEffect } from "react";
import { Check, Gift, MessageSquareText, Package, Users, X } from "lucide-react";
import type { ContentStats } from "@/lib/stats";
import type { SocialProof } from "@/lib/behavioral";
import { useLocale } from "@/components/i18n/LocaleProvider";

/**
 * アンロック誘導モーダル。
 *
 * 開示の経路は「口コミを1件書く」のみ（ギブ&テイク）。有料プランは一旦廃止した。
 * 依頼する前に、いま読める口コミ数・商品数を必ず示す
 * （何と引き換えなのかが分からないまま投稿を求めない）。
 */
export function UnlockModal({
  open,
  stats,
  socialProof,
  onClose,
  onStartPosting,
}: {
  open: boolean;
  stats: ContentStats;
  socialProof: SocialProof;
  onClose: () => void;
  onStartPosting: () => void;
}) {
  const { t } = useLocale();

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
          <p className="mt-1 text-sm font-bold text-accent-600">{t("unlock.freeNote")}</p>
        </div>

        {/* 依頼する前に、いま何が読めるのかを数字で示す */}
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

        <button type="button" className="btn-primary mt-6 w-full" onClick={onStartPosting}>
          {t("unlock.freeTitle")}
        </button>

        <button
          type="button"
          className="mt-2 w-full rounded-full py-2 text-sm font-bold text-gray-400 transition hover:text-gray-600"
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
