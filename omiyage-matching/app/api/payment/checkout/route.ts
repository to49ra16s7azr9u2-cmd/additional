import { NextResponse } from "next/server";
import { MOCK_CURRENT_USER } from "@/data/mock";
import { createCheckoutSession } from "@/lib/payment";
import { isSupportedCurrency } from "@/lib/currency";

/**
 * POST /api/payment/checkout
 * 500円 / 1ヶ月見放題プランの決済セッションを作成する。
 *
 * 本番では Supabase Auth のセッションから user を解決し、確定は
 * Stripe webhook (checkout.session.completed) 側で payments に書き込む。
 * クライアントからの応答だけで unlocked_until を延長してはいけない。
 */
export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const requested = searchParams.get("currency") ?? "JPY";

  if (!isSupportedCurrency(requested)) {
    return NextResponse.json({ error: "unsupported currency" }, { status: 400 });
  }

  const session = await createCheckoutSession(MOCK_CURRENT_USER, requested);
  return NextResponse.json(session);
}
