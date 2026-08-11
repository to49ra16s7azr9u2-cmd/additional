import { UNLOCK_PERIOD_DAYS, type User } from "@/types";

/**
 * ギブ&テイク型の見放題フラグ判定。
 * unlocked_until が現在時刻より未来であれば、口コミ全文・6条件クロス検索結果が開示される。
 */
export function isUnlocked(user: User | null | undefined, now: Date = new Date()): boolean {
  if (!user || !user.unlocked_until) return false;
  return user.unlocked_until.getTime() > now.getTime();
}

/** 見放題期限までの残り日数（切り上げ）。ロック中は 0。 */
export function daysUntilLock(user: User | null | undefined, now: Date = new Date()): number {
  if (!isUnlocked(user, now)) return 0;
  const diffMs = user!.unlocked_until!.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * 口コミ投稿時に呼び出す。「投稿日時 + 30日間」を見放題期限として算出する。
 * DB 側では trigger (extend_unlock_on_review) が同じロジックを担う。
 * クライアント側の楽観的更新（optimistic update）用に用意。
 */
export function extendUnlockPeriod(
  postedAt: Date = new Date(),
  periodDays: number = UNLOCK_PERIOD_DAYS
): Date {
  const next = new Date(postedAt);
  next.setDate(next.getDate() + periodDays);
  return next;
}
