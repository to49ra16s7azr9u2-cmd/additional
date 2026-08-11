import type { CountryCode, NormalizedProduct, Souvenir } from "@/types";
import { ecClientsFor, currencyOf } from "./ecClients";

/**
 * グローバルマルチアフィリエイト・ルーター。
 * 対象国に応じて呼び出す EC API を切り替え、Promise.all で並行実行して正規化結果を返す。
 * 1つのAPIが失敗しても全体を落とさない（allSettled 相当の挙動）。
 */
export async function searchGlobalProducts(
  query: string,
  targetCountry: CountryCode,
  options: { limit?: number; signal?: AbortSignal } = {}
): Promise<NormalizedProduct[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const clients = ecClientsFor(targetCountry);
  if (clients.length === 0) return [];

  const settled = await Promise.all(
    clients.map((client) =>
      client(trimmed, options).catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        console.warn(`[searchGlobalProducts] EC API failed for ${targetCountry}`, error);
        return [] as NormalizedProduct[];
      })
    )
  );

  return settled.flat();
}

/**
 * 内部DBの Souvenir を NormalizedProduct に変換する。
 * ハイブリッドサジェストで EC API 結果と同じリストに混ぜるために使う。
 */
export function souvenirToNormalizedProduct(souvenir: Souvenir): NormalizedProduct {
  return {
    id: `internal:${souvenir.id}`,
    platform: "internal",
    countryCode: souvenir.countryCode,
    name: souvenir.name,
    price: souvenir.price_min,
    currency: souvenir.currency || currencyOf(souvenir.countryCode),
    imageUrl: souvenir.image_url,
    affiliateUrl: buildAffiliateUrl(souvenir),
    matchedSouvenirId: souvenir.id,
    isInternal: true,
    hasReviews: souvenir.review_count > 0,
  };
}

function buildAffiliateUrl(souvenir: Souvenir): string {
  if (souvenir.rakuten_item_code) {
    return `https://hb.afl.rakuten.co.jp/item/${souvenir.rakuten_item_code}`;
  }
  if (souvenir.amazon_asin) {
    return `https://www.amazon.co.jp/dp/${souvenir.amazon_asin}?tag=omiyage-matching-22`;
  }
  if (souvenir.mercado_libre_item_id) {
    return `https://articulo.mercadolibre.com.mx/${souvenir.mercado_libre_item_id}`;
  }
  if (souvenir.coupang_product_id) {
    return `https://link.coupang.com/re/AFF?pageKey=${souvenir.coupang_product_id}`;
  }
  return `/souvenirs/${souvenir.id}`;
}

/**
 * 表記ゆれ防止のための商品コード抽出。
 * EC API 結果の ID / 内部DBの外部キーを突き合わせて重複排除の判定に使う。
 */
export function productCodesOf(souvenir: Souvenir): string[] {
  return [
    souvenir.rakuten_item_code,
    souvenir.amazon_asin,
    souvenir.mercado_libre_item_id,
    souvenir.coupang_product_id,
  ].filter((code): code is string => Boolean(code));
}
