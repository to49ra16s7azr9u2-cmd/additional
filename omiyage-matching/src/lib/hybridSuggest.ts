import type { CountryCode, NormalizedProduct, Souvenir } from "@/types";
import { searchGlobalProducts, souvenirToNormalizedProduct, productCodesOf } from "./searchGlobalProducts";

export interface HybridSuggestResult {
  /** 内部DB優先・重複排除済みのサジェスト候補 */
  items: NormalizedProduct[];
  /** 該当なしのため「＋ 新規商品として登録する」を最下部に出すべきか */
  showCreateNewOption: boolean;
}

export type InternalSearchFn = (
  query: string,
  targetCountry: CountryCode,
  signal?: AbortSignal
) => Promise<Souvenir[]>;

/**
 * 表記ゆれ防止＆ハイブリッド商品検索サジェスト。
 *
 * 1. 内部DB（登録済み商品）とマルチEC APIを Promise.all で並行呼び出し
 * 2. 内部DBの商品（口コミあり）を優先表示
 * 3. 商品コード（rakuten_item_code / amazon_asin 等）の一致で重複を自動排除
 * 4. 該当がない場合のみ「＋ 新規商品として登録する」を出す
 */
export async function hybridSuggest(
  query: string,
  targetCountry: CountryCode,
  searchInternal: InternalSearchFn,
  options: { limit?: number; signal?: AbortSignal } = {}
): Promise<HybridSuggestResult> {
  const trimmed = query.trim();
  if (trimmed.length < 1) {
    return { items: [], showCreateNewOption: false };
  }

  const limit = options.limit ?? 10;

  const [internalSouvenirs, ecProducts] = await Promise.all([
    searchInternal(trimmed, targetCountry, options.signal).catch((error: unknown) => {
      if (isAbort(error)) throw error;
      console.warn("[hybridSuggest] internal search failed", error);
      return [] as Souvenir[];
    }),
    searchGlobalProducts(trimmed, targetCountry, { signal: options.signal }).catch((error: unknown) => {
      if (isAbort(error)) throw error;
      console.warn("[hybridSuggest] EC search failed", error);
      return [] as NormalizedProduct[];
    }),
  ]);

  const internalItems = internalSouvenirs
    .map(souvenirToNormalizedProduct)
    // 口コミがある商品を先頭に（信頼できる名寄せ先として優先）
    .sort((a, b) => Number(b.hasReviews) - Number(a.hasReviews));

  const knownCodes = new Set(internalSouvenirs.flatMap(productCodesOf));
  const knownNames = new Set(internalSouvenirs.map((s) => normalizeName(s.name)));

  const dedupedEcItems = ecProducts.filter((product) => {
    if (extractCodeCandidates(product).some((code) => knownCodes.has(code))) return false;
    if (knownNames.has(normalizeName(product.name))) return false;
    return true;
  });

  const items = [...internalItems, ...dedupedEcItems].slice(0, limit);

  return {
    items,
    showCreateNewOption: items.length === 0,
  };
}

/**
 * EC API 結果から商品コード候補を取り出す。
 * NormalizedProduct.id は `platform:country:...` 形式なので、末尾セグメントを候補にする。
 */
function extractCodeCandidates(product: NormalizedProduct): string[] {
  const segments = product.id.split(":");
  return segments.length > 1 ? [segments[segments.length - 1], product.id] : [product.id];
}

/**
 * 表記ゆれ吸収のための名称正規化。
 * 全角/半角・大文字小文字・記号・空白の差分を潰して比較キーにする。
 */
export function normalizeName(name: string): string {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[【】\[\]（）()＜＞<>「」"'`]/g, "")
    .replace(/\s+/g, "")
    .trim();
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
