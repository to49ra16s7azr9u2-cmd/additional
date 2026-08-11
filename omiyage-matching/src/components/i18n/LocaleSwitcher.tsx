"use client";

import { Globe } from "lucide-react";
import { LOCALES, type Locale } from "@/types";
import { useLocale } from "./LocaleProvider";

/** サイト全体の表示言語を切り替えるセレクタ。 */
export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();

  return (
    <label className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 shadow-soft">
      <Globe size={14} className="shrink-0 text-primary" aria-hidden />
      <span className="sr-only">表示言語</span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        className="bg-transparent text-xs font-bold text-gray-600 outline-none"
      >
        {LOCALES.map((option) => (
          <option key={option.code} value={option.code}>
            {option.flag} {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
