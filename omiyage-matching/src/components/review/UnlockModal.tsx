"use client";

import { useEffect } from "react";
import { Gift, X, Check } from "lucide-react";

/**
 * アンロック誘導モーダル。
 * 「口コミを1件書く → 30日間見放題」というギブ&テイクの契約内容を明示する。
 */
export function UnlockModal({
  open,
  onClose,
  onStartPosting,
}: {
  open: boolean;
  onClose: () => void;
  onStartPosting: () => void;
}) {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onClose} aria-hidden />

      <div className="relative w-full max-w-md rounded-card bg-white p-7 shadow-softlg">
        <button
          type="button"
          onClick={onClose}
          aria-label="閉じる"
          className="absolute right-4 top-4 rounded-full p-1 text-gray-400 transition hover:bg-gray-100"
        >
          <X size={20} aria-hidden />
        </button>

        <div className="flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary">
            <Gift size={30} aria-hidden />
          </span>
          <h2 id="unlock-modal-title" className="mt-4 text-xl font-black text-gray-800">
            口コミを1件書いて
            <br />
            <span className="text-primary">1ヶ月見放題</span>にする
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-500">
            最近渡したお土産の体験を1件シェアすると、
            <br />
            投稿した日から30日間すべての口コミが読めます。
          </p>
        </div>

        <ul className="mt-6 space-y-2 rounded-card bg-accent-50 p-4">
          {[
            "6条件クロス検索の結果をフル表示",
            "渡した時のリアルな反応を全文閲覧",
            "「機内持ち込みで没収された」等の失敗談",
          ].map((benefit) => (
            <li key={benefit} className="flex items-start gap-2 text-sm font-bold text-accent-600">
              <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
              {benefit}
            </li>
          ))}
        </ul>

        <button type="button" className="btn-primary mt-6 w-full" onClick={onStartPosting}>
          口コミを書く（約1分）
        </button>
        <button
          type="button"
          className="mt-2 w-full rounded-full py-2 text-sm font-bold text-gray-400 transition hover:text-gray-600"
          onClick={onClose}
        >
          あとで
        </button>
      </div>
    </div>
  );
}
