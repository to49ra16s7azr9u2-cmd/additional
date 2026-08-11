"use client";

import Link from "next/link";
import { CreditCard, Gift, Lock, Trophy, Unlock } from "lucide-react";
import type { User } from "@/types";
import { daysUntilLock, isUnlocked } from "@/lib/unlock";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { LocaleSwitcher } from "@/components/i18n/LocaleSwitcher";
import { CurrencySwitcher } from "@/components/i18n/CurrencySwitcher";

export function AppHeader({
  user,
  onPostClick,
}: {
  user: User;
  onPostClick: () => void;
}) {
  const { t } = useLocale();
  const unlocked = isUnlocked(user);
  const remainingDays = daysUntilLock(user);

  return (
    <header className="sticky top-0 z-30 border-b border-primary-100 bg-base/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-white shadow-soft">
            <Gift size={20} aria-hidden />
          </span>
          <span>
            <span className="block text-base font-black leading-tight text-gray-800">
              {t("app.title")}
            </span>
            <span className="block text-[10px] font-bold text-gray-400">{t("app.tagline")}</span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/ranking/country"
            className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-gray-600 shadow-soft transition hover:text-primary"
          >
            <Trophy size={13} aria-hidden />
            {t("ranking.title")}
          </Link>

          <LocaleSwitcher />
          <CurrencySwitcher />

          <span
            className={`chip ${
              unlocked ? "bg-accent-50 text-accent-600" : "bg-gray-100 text-gray-500"
            }`}
          >
            {unlocked ? <Unlock size={12} aria-hidden /> : <Lock size={12} aria-hidden />}
            {unlocked ? t("header.unlocked", { days: remainingDays }) : t("header.locked")}
            {unlocked && user.unlock_source === "payment" && (
              <CreditCard size={11} className="ml-0.5" aria-hidden />
            )}
          </span>

          <button type="button" onClick={onPostClick} className="btn-accent px-4 py-2 text-sm">
            {t("header.write")}
          </button>
        </div>
      </div>
    </header>
  );
}
