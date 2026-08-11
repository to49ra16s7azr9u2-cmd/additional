import { NextResponse } from "next/server";
import { COUNTRIES, type CountryCode } from "@/types";
import { hybridSuggest } from "@/lib/hybridSuggest";
import { searchInternalSouvenirs } from "@/data/mock";

/**
 * GET /api/suggest?q=抹茶&country=JP
 * 内部DB×マルチEC APIのハイブリッドサジェスト。重複排除済みの候補を返す。
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const country = searchParams.get("country");

  if (!isCountryCode(country)) {
    return NextResponse.json({ error: "unsupported country code" }, { status: 400 });
  }

  const result = await hybridSuggest(query, country, searchInternalSouvenirs);
  return NextResponse.json(result);
}

function isCountryCode(value: string | null): value is CountryCode {
  return value !== null && COUNTRIES.some((c) => c.code === value);
}
