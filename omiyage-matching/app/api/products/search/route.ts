import { NextResponse } from "next/server";
import { COUNTRIES, type CountryCode } from "@/types";
import { searchGlobalProducts } from "@/lib/searchGlobalProducts";

/**
 * GET /api/products/search?q=抹茶&country=JP
 * 対象国に応じたEC APIを並行呼び出しし、NormalizedProduct[] を返す。
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const country = searchParams.get("country");

  if (!isCountryCode(country)) {
    return NextResponse.json({ error: "unsupported country code" }, { status: 400 });
  }

  const products = await searchGlobalProducts(query, country);
  return NextResponse.json({ products });
}

function isCountryCode(value: string | null): value is CountryCode {
  return value !== null && COUNTRIES.some((c) => c.code === value);
}
