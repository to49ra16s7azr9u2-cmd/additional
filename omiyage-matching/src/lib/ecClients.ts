import type { CountryCode, EcPlatform, NormalizedProduct } from "@/types";

/**
 * 各国EC APIのダミークライアント群。
 *
 * 本番では各 fetch 先を実 API に差し替える。正規化は必ず toNormalizedProduct 系で行い、
 * 呼び出し側は NormalizedProduct 以外の形を意識しない。
 */

export interface EcSearchOptions {
  limit?: number;
  signal?: AbortSignal;
}

type EcClient = (query: string, options: EcSearchOptions) => Promise<NormalizedProduct[]>;

const DEFAULT_LIMIT = 8;

const CURRENCY_BY_COUNTRY: Record<CountryCode, string> = {
  JP: "JPY",
  US: "USD",
  MX: "MXN",
  KR: "KRW",
  FR: "EUR",
  DE: "EUR",
  IT: "EUR",
  ES: "EUR",
  UK: "GBP",
};

export function currencyOf(countryCode: CountryCode): string {
  return CURRENCY_BY_COUNTRY[countryCode];
}

// ---------------------------------------------------------------------------
// 楽天商品検索API (JP)
// ---------------------------------------------------------------------------
export const searchRakuten: EcClient = async (query, { limit = DEFAULT_LIMIT, signal } = {}) => {
  // 本番:
  // const url = new URL("https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601");
  // url.searchParams.set("applicationId", process.env.RAKUTEN_APP_ID!);
  // url.searchParams.set("affiliateId", process.env.RAKUTEN_AFFILIATE_ID!);
  // url.searchParams.set("keyword", query);
  // const res = await fetch(url, { signal });
  // const json = await res.json();
  // return json.Items.map((entry: any) => normalizeRakutenItem(entry.Item));
  const items = await mockFetch("rakuten", "JP", query, limit, signal);
  return items;
};

// ---------------------------------------------------------------------------
// Amazon PA-API (リージョン別: JP / US / UK / DE / FR / IT / ES / MX)
// ---------------------------------------------------------------------------
export function createAmazonClient(region: CountryCode): EcClient {
  return async (query, { limit = DEFAULT_LIMIT, signal } = {}) => {
    // 本番: PA-API v5 の SearchItems を AWS SigV4 署名付きで呼び出し、
    // ItemInfo.Title / Offers.Listings[0].Price / Images.Primary.Large / DetailPageURL を正規化する。
    return mockFetch("amazon", region, query, limit, signal);
  };
}

// ---------------------------------------------------------------------------
// Mercado Libre API (MX)
// ---------------------------------------------------------------------------
export const searchMercadoLibre: EcClient = async (query, { limit = DEFAULT_LIMIT, signal } = {}) => {
  // 本番: https://api.mercadolibre.com/sites/MLM/search?q={query}
  return mockFetch("mercado_libre", "MX", query, limit, signal);
};

// ---------------------------------------------------------------------------
// Coupang Partners API (KR)
// ---------------------------------------------------------------------------
export const searchCoupang: EcClient = async (query, { limit = DEFAULT_LIMIT, signal } = {}) => {
  // 本番: https://api-gateway.coupang.com/v2/providers/affiliate_open_api/apis/openapi/v1/products/search
  // HMAC 署名 (ACCESS_KEY / SECRET_KEY) が必要。
  return mockFetch("coupang", "KR", query, limit, signal);
};

// ---------------------------------------------------------------------------
// Skimlinks API (欧州圏の横断アフィリエイト)
// ---------------------------------------------------------------------------
export function createSkimlinksClient(region: CountryCode): EcClient {
  return async (query, { limit = DEFAULT_LIMIT, signal } = {}) => {
    // 本番: https://api-merchants.skimlinks.com/v4/publisher/{publisherId}/merchants
    return mockFetch("skimlinks", region, query, limit, signal);
  };
}

// ---------------------------------------------------------------------------
// 国コード -> 呼び出すECクライアント群のマッピング
// ---------------------------------------------------------------------------
export function ecClientsFor(countryCode: CountryCode): EcClient[] {
  switch (countryCode) {
    case "JP":
      return [searchRakuten, createAmazonClient("JP")];
    case "US":
      return [createAmazonClient("US")];
    case "UK":
    case "DE":
    case "FR":
    case "IT":
    case "ES":
      return [createAmazonClient(countryCode), createSkimlinksClient(countryCode)];
    case "MX":
      return [searchMercadoLibre, createAmazonClient("MX")];
    case "KR":
      return [searchCoupang];
    default:
      return [];
  }
}

// ---------------------------------------------------------------------------
// モック実装（プロトタイプ用）
// ---------------------------------------------------------------------------

const MOCK_SUFFIXES: Record<EcPlatform, string[]> = {
  rakuten: ["【楽天限定】", "＜送料無料＞", "6個入", "12個入 化粧箱"],
  amazon: ["Amazon限定パッケージ", "詰め合わせセット", "個包装 20枚入"],
  mercado_libre: ["Envío gratis", "Pack familiar", "Edición especial"],
  coupang: ["로켓배송", "선물세트", "대용량"],
  skimlinks: ["Gift Box", "Assorted Pack", "Premium Selection"],
  internal: [],
};

const BASE_PRICE: Record<CountryCode, number> = {
  JP: 1200,
  US: 18,
  MX: 320,
  KR: 15000,
  FR: 16,
  DE: 16,
  IT: 16,
  ES: 16,
  UK: 14,
};

async function mockFetch(
  platform: EcPlatform,
  countryCode: CountryCode,
  query: string,
  limit: number,
  signal?: AbortSignal
): Promise<NormalizedProduct[]> {
  await delay(120, signal);

  const trimmed = query.trim();
  if (!trimmed) return [];

  const suffixes = MOCK_SUFFIXES[platform];
  const base = BASE_PRICE[countryCode];

  return suffixes.slice(0, limit).map((suffix, index) => ({
    id: `${platform}:${countryCode}:${encodeURIComponent(trimmed)}:${index}`,
    platform,
    countryCode,
    name: `${trimmed} ${suffix}`,
    price: Math.round(base * (1 + index * 0.35) * 100) / 100,
    currency: currencyOf(countryCode),
    imageUrl: null,
    affiliateUrl: `https://example.test/${platform}/${countryCode}/${encodeURIComponent(trimmed)}?tag=omiyage-matching-22`,
    isInternal: false,
    hasReviews: false,
  }));
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}
