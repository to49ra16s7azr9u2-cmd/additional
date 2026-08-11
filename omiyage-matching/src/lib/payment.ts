import { PAID_UNLOCK_PLAN, type Payment, type User } from "@/types";
import { unlockPriceFor, type CurrencyCode } from "./currency";
import { extendUnlockPeriod } from "./unlock";

/**
 * 投稿しないユーザー向けの「1ヶ月見放題」プラン。
 *
 * 価格は通貨ごとに固定（currency.ts の UNLOCK_PLAN_PRICES）。為替で計算しないため、
 * レートが動いても表示価格は変わらない。
 * 本番では Stripe Checkout を使い、確定は webhook (checkout.session.completed) で行う。
 * クライアントから直接 unlocked_until を書き換えないこと。
 */

export interface CheckoutSession {
  sessionId: string;
  /** Stripe Checkout へのリダイレクト先 */
  url: string;
  amount: number;
  currency: CurrencyCode;
  /** 使用する Stripe の多通貨 Price ID */
  priceId: string;
}

/**
 * 決済セッションを作成する。
 *
 * 本番実装:
 *   const price = unlockPriceFor(currency);
 *   const session = await stripe.checkout.sessions.create({
 *     mode: "payment",
 *     line_items: [{ price: price.stripePriceId, quantity: 1 }],
 *     currency: price.currency.toLowerCase(),
 *     success_url: `${origin}/unlock/success?session_id={CHECKOUT_SESSION_ID}`,
 *     cancel_url: `${origin}/`,
 *     client_reference_id: user.uid,
 *   });
 */
export async function createCheckoutSession(
  user: User,
  currency: CurrencyCode
): Promise<CheckoutSession> {
  const price = unlockPriceFor(currency, PAID_UNLOCK_PLAN.periodDays);
  const sessionId = `cs_mock_${user.uid}_${Date.now()}`;

  return {
    sessionId,
    url: `/api/payment/mock-complete?session_id=${encodeURIComponent(sessionId)}`,
    amount: price.amount,
    currency: price.currency,
    priceId: price.stripePriceId,
  };
}

/**
 * 決済成功の確定処理。Stripe webhook から呼ばれる想定。
 * 残存期間があれば積み増す（DB側の extend_unlock_on_payment トリガーと同じ規則）。
 */
export function applySuccessfulPayment(
  user: User,
  session: CheckoutSession,
  now: Date = new Date()
): { user: User; payment: Payment } {
  const base = user.unlocked_until && user.unlocked_until > now ? user.unlocked_until : now;
  const grantedUntil = extendUnlockPeriod(base, PAID_UNLOCK_PLAN.periodDays);

  return {
    user: {
      ...user,
      unlocked_until: grantedUntil,
      // 口コミ投稿で得た期限が残っているならギブ&テイク側の表示を維持する
      unlock_source:
        user.unlock_source === "review" && user.unlocked_until && user.unlocked_until > now
          ? "review"
          : "payment",
    },
    payment: {
      id: `pay_${Date.now()}`,
      user_uid: user.uid,
      amount: session.amount,
      currency: session.currency,
      status: "succeeded",
      provider: "stripe",
      provider_session_id: session.sessionId,
      granted_until: grantedUntil,
      created_at: now,
    },
  };
}
