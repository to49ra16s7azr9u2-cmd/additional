import { NextResponse } from "next/server";
import { MOCK_CURRENT_USER } from "@/data/mock";
import { createCheckoutSession } from "@/lib/payment";

/**
 * POST /api/payment/checkout
 * 500円 / 1ヶ月見放題プランの決済セッションを作成する。
 *
 * 本番では Supabase Auth のセッションから user を解決し、確定は
 * Stripe webhook (checkout.session.completed) 側で payments に書き込む。
 * クライアントからの応答だけで unlocked_until を延長してはいけない。
 */
export async function POST() {
  const session = await createCheckoutSession(MOCK_CURRENT_USER);
  return NextResponse.json(session);
}
