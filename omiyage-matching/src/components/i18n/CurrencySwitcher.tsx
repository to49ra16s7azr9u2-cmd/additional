"use client";

import { Coins } from "lucide-react";
import { CURRENCIES, type CurrencyCode } from "@/lib/currency";
import { useLocale } from "./LocaleProvider";

/**
 * 金額表示に使う通貨のセレクタ。
 * 言語とは独立して選べる（英語で読みつつタイバーツで金額を見たい、等）。
 */
export function CurrencySwitcher() {
  const { currency, setCurrency } = useLocale();

  return (
    <label className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 shadow-soft">
      <Coins size={14} className="shrink-0 text-primary" aria-hidden />
      <span className="sr-only">表示通貨</span>
      <select
        value={currency}
        onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
        className="max-w-[7rem] bg-transparent text-xs font-bold text-gray-600 outline-none"
      >
        {CURRENCIES.map((option) => (
          <option key={option.code} value={option.code}>
            {option.code} — {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
