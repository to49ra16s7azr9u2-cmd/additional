"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { Locale } from "@/types";
import { translate, type MessageKey } from "@/lib/i18n";
import { currencyForLocale, type CurrencyCode } from "@/lib/currency";
import { formatPrice as formatPriceRaw, formatConvertedPrice } from "@/lib/format";

/**
 * 表示設定（言語・通貨）のコンテキスト。
 *
 * 通貨は言語から初期値を決めるが、言語と居住国は一致しない
 * （英語で読みつつタイ在住など）ため、独立して変更できるようにしている。
 */
interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** 閲覧者が金額を読みたい通貨 */
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
  /** 閲覧者のロケールで桁区切りした通貨表示 */
  formatPrice: (amount: number, currency: string) => string;
  /** 閲覧者の通貨に換算した参考表示。不要・不能なら null */
  formatConverted: (amount: number, from: string) => string | null;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  initialLocale = "ja",
  children,
}: {
  initialLocale?: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [currency, setCurrency] = useState<CurrencyCode>(() => currencyForLocale(initialLocale));
  // 通貨を手動で変えたあとに言語を変えても、選んだ通貨を勝手に上書きしない
  const [currencyPinned, setCurrencyPinned] = useState(false);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      if (!currencyPinned) setCurrency(currencyForLocale(next));
    },
    [currencyPinned]
  );

  const pinCurrency = useCallback((next: CurrencyCode) => {
    setCurrency(next);
    setCurrencyPinned(true);
  }, []);

  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale]
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      currency,
      setCurrency: pinCurrency,
      t,
      formatPrice: (amount, priceCurrency) => formatPriceRaw(amount, priceCurrency, locale),
      formatConverted: (amount, from) => formatConvertedPrice(amount, from, currency, locale),
    }),
    [locale, setLocale, currency, pinCurrency, t]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) throw new Error("useLocale must be used within a LocaleProvider");
  return context;
}
