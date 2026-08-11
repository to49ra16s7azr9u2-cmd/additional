"use client";

import { Gift, Lock, Unlock } from "lucide-react";
import type { User } from "@/types";
import { daysUntilLock, isUnlocked } from "@/lib/unlock";

export function AppHeader({
  user,
  onPostClick,
}: {
  user: User;
  onPostClick: () => void;
}) {
  const unlocked = isUnlocked(user);
  const remainingDays = daysUntilLock(user);

  return (
    <header className="sticky top-0 z-30 border-b border-primary-100 bg-base/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white shadow-soft">
            <Gift size={20} aria-hidden />
          </span>
          <div>
            <p className="text-base font-black leading-tight text-gray-800">お土産マッチング</p>
            <p className="text-[10px] font-bold text-gray-400">失敗しない手土産を、世界中から</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`chip ${
              unlocked ? "bg-accent-50 text-accent-600" : "bg-gray-100 text-gray-500"
            }`}
          >
            {unlocked ? <Unlock size={12} aria-hidden /> : <Lock size={12} aria-hidden />}
            {unlocked ? `見放題 残り${remainingDays}日` : "閲覧制限中"}
          </span>
          <button type="button" onClick={onPostClick} className="btn-accent px-4 py-2 text-sm">
            口コミを書く
          </button>
        </div>
      </div>
    </header>
  );
}
