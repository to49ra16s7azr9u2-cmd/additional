"use client";

import { useEffect, useRef, useState } from "react";
import { Database, Loader2, Plus, Search, Store } from "lucide-react";
import type { CountryCode, NormalizedProduct } from "@/types";
import { hybridSuggest } from "@/lib/hybridSuggest";
import { searchInternalSouvenirs } from "@/data/mock";
import { formatPrice } from "@/lib/format";

/**
 * 表記ゆれ防止のハイブリッド商品検索サジェスト入力。
 * 内部DBとマルチEC APIを並行検索し、1つのドロップダウンで表示する。
 */
export function ProductSuggestInput({
  targetCountry,
  value,
  onChange,
  onSelectProduct,
  onCreateNew,
}: {
  targetCountry: CountryCode;
  value: string;
  onChange: (value: string) => void;
  onSelectProduct: (product: NormalizedProduct) => void;
  onCreateNew: (name: string) => void;
}) {
  const [items, setItems] = useState<NormalizedProduct[]>([]);
  const [showCreateNew, setShowCreateNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) {
      setItems([]);
      setShowCreateNew(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const result = await hybridSuggest(query, targetCountry, searchInternalSouvenirs, {
          signal: controller.signal,
        });
        setItems(result.items);
        setShowCreateNew(result.showCreateNewOption);
        setOpen(true);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.warn("[ProductSuggestInput] suggest failed", error);
        }
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, targetCountry]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1 block text-sm font-bold text-gray-600" htmlFor="product-suggest">
        渡したお土産の商品名
      </label>
      <div className="flex items-center gap-2 rounded-card border-2 border-gray-100 bg-white px-4 py-3 focus-within:border-primary">
        <Search size={18} className="shrink-0 text-gray-400" aria-hidden />
        <input
          id="product-suggest"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          value={value}
          placeholder="例：抹茶チョコレート"
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => items.length > 0 && setOpen(true)}
          className="w-full bg-transparent font-bold text-gray-800 outline-none"
        />
        {loading && <Loader2 size={18} className="shrink-0 animate-spin text-primary" aria-hidden />}
      </div>

      {open && (items.length > 0 || showCreateNew) && (
        <ul
          role="listbox"
          className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-card bg-white p-2 shadow-softlg"
        >
          {items.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  onSelectProduct(product);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-primary-50"
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    product.isInternal ? "bg-accent-50 text-accent-600" : "bg-gray-100 text-gray-400"
                  }`}
                  aria-hidden
                >
                  {product.isInternal ? <Database size={16} /> : <Store size={16} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-gray-800">
                    {product.name}
                  </span>
                  <span className="block text-[11px] font-bold text-gray-400">
                    {product.isInternal ? "登録済み商品" : platformLabel(product.platform)}
                    {product.hasReviews && " ・口コミあり"}
                    {" ・ "}
                    {formatPrice(product.price, product.currency)}
                  </span>
                </span>
              </button>
            </li>
          ))}

          {showCreateNew && (
            <li className="border-t border-gray-100 pt-2">
              <button
                type="button"
                onClick={() => {
                  onCreateNew(value.trim());
                  setOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-accent-50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                  <Plus size={16} aria-hidden />
                </span>
                <span className="text-sm font-bold text-accent-600">
                  「{value.trim()}」を新規商品として登録する
                </span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function platformLabel(platform: NormalizedProduct["platform"]): string {
  return {
    rakuten: "楽天市場",
    amazon: "Amazon",
    mercado_libre: "Mercado Libre",
    coupang: "Coupang",
    skimlinks: "Skimlinks",
    internal: "登録済み商品",
  }[platform];
}
