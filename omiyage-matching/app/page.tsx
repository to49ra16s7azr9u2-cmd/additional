"use client";

import { useMemo, useState } from "react";
import { Globe2, PackageSearch, RotateCcw, Users } from "lucide-react";
import type { Review, SearchCriteria, User } from "@/types";
import { MOCK_CURRENT_USER, MOCK_REVIEWS, MOCK_SOUVENIRS } from "@/data/mock";
import { matchSouvenirs } from "@/lib/matching";
import { filterByTransportSafety } from "@/lib/transportSafety";
import { extendUnlockPeriod, isUnlocked } from "@/lib/unlock";
import { getContentStats } from "@/lib/stats";
import { findCrossCountryExamples } from "@/lib/crossCountry";
import { applySuccessfulPayment, createCheckoutSession } from "@/lib/payment";
import { getPriceFraming, getSocialProof, pickFreePreviewReviewId } from "@/lib/behavioral";
import { AppHeader } from "@/components/AppHeader";
import { SearchWizard } from "@/components/wizard/SearchWizard";
import { SouvenirCard } from "@/components/results/SouvenirCard";
import { CrossCountryPanel } from "@/components/results/CrossCountryPanel";
import { UnlockModal } from "@/components/review/UnlockModal";
import { ReviewPostForm, type ReviewDraft } from "@/components/post/ReviewPostForm";
import { Card } from "@/components/ui/Card";
import { useLocale } from "@/components/i18n/LocaleProvider";

type View = "search" | "results" | "post";

export default function HomePage() {
  const { locale, t, currency, formatPrice } = useLocale();
  const [user, setUser] = useState<User>(MOCK_CURRENT_USER);
  const [reviews, setReviews] = useState<Review[]>(MOCK_REVIEWS);
  const [criteria, setCriteria] = useState<SearchCriteria | null>(null);
  const [view, setView] = useState<View>("search");
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [showCrossCountry, setShowCrossCountry] = useState(false);

  const unlocked = isUnlocked(user);

  const results = useMemo(
    () => (criteria ? matchSouvenirs(MOCK_SOUVENIRS, reviews, criteria) : []),
    [criteria, reviews]
  );

  const stats = useMemo(
    () => getContentStats(MOCK_SOUVENIRS, reviews, criteria),
    [reviews, criteria]
  );

  const crossCountryExamples = useMemo(
    () => (criteria ? findCrossCountryExamples(MOCK_SOUVENIRS, reviews, criteria) : []),
    [criteria, reviews]
  );

  /**
   * 安全判定で除外された商品と、その商品について実際に報告されている失敗談の件数。
   * 「◯件除外しました」の根拠として示すので、除外された商品そのものに
   * 紐づく失敗談だけを数える（条件一致件数を流用しない）。
   */
  const exclusion = useMemo(() => {
    if (!criteria) return { count: 0, failureCount: 0 };

    const excludedIds = filterByTransportSafety(MOCK_SOUVENIRS, criteria.transportMethod)
      .filter((result) => result.excluded)
      .map((result) => result.souvenir.id);

    return {
      count: excludedIds.length,
      failureCount: reviews.filter(
        (review) => excludedIds.includes(review.souvenir_id) && review.failure_story
      ).length,
    };
  }, [criteria, reviews]);

  const socialProof = useMemo(() => getSocialProof(reviews, criteria), [reviews, criteria]);

  const priceFraming = useMemo(
    () => getPriceFraming(results.map((result) => result.souvenir), currency),
    [results, currency]
  );

  // 互恵性: ロック中でも上位1件は全文を無料開示し、価値を先に渡してから依頼する
  const freePreviewReviewId = useMemo(
    () =>
      pickFreePreviewReviewId(
        results.map((result) => result.reviews.map((review) => review.id)),
        unlocked
      ),
    [results, unlocked]
  );

  const handleSubmitReview = (draft: ReviewDraft) => {
    const now = new Date();

    const newReview: Review = {
      id: `rv-${now.getTime()}`,
      // 既存商品が選ばれていればその ID に紐付け、新規登録なら仮 ID を採番する
      souvenir_id: draft.selectedProduct?.matchedSouvenirId ?? `sv-new-${now.getTime()}`,
      author_uid: user.uid,
      author_nickname: draft.authorNickname,
      author_attribute: {
        summary: draft.authorAttributeSummary || "未設定",
        duration: draft.authorAttributeDuration || null,
      },
      giver_nationality: draft.giverNationality,
      receiver_nationality: draft.receiverNationality,
      relationship: draft.relationship,
      purpose: draft.purpose,
      transport_method: draft.transportMethod,
      budget_per_person: null,
      headcount: null,
      rating: draft.rating,
      original_language: locale,
      reaction_text: draft.reactionText,
      failure_story: draft.failureStory || null,
      created_at: now,
    };

    setReviews((current) => [newReview, ...current]);
    // 見放題期限を「投稿日時 + 30日間」に更新（DB側は trigger が同じ処理を行う）
    setUser((current) => ({
      ...current,
      has_posted: true,
      unlocked_until: extendUnlockPeriod(now),
      unlock_source: "review",
    }));
    setView(criteria ? "results" : "search");
  };

  /**
   * 500円プランの決済。
   * プロトタイプでは Checkout セッション作成後に成功を即時反映しているが、
   * 本番では Stripe webhook の受信をもって unlocked_until を延長する。
   */
  const handlePay = async () => {
    setPaying(true);
    try {
      const session = await createCheckoutSession(user, currency);
      const { user: nextUser } = applySuccessfulPayment(user, session);
      setUser(nextUser);
      setUnlockModalOpen(false);
    } catch (error) {
      console.warn("[HomePage] checkout failed", error);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="min-h-screen">
      <AppHeader user={user} onPostClick={() => setView("post")} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        {view === "search" && (
          <>
            <section className="text-center">
              <h1 className="text-2xl font-black leading-snug text-gray-800 sm:text-3xl">
                6つの条件で、
                <span className="text-primary">失敗しないお土産</span>が見つかる
              </h1>
              <p className="mt-2 text-sm text-gray-500">
                国籍・関係性・用途・予算・持ち運び方法まで考慮して、実際に渡した人の口コミから提案します
              </p>
              <p className="mt-3 text-xs font-bold text-accent-600">
                {t("unlock.stats", {
                  reviews: stats.totalReviews,
                  souvenirs: stats.totalSouvenirs,
                })}
              </p>
            </section>

            <SearchWizard
              initialCriteria={criteria}
              onSearch={(next) => {
                setCriteria(next);
                setShowCrossCountry(false);
                setView("results");
              }}
            />
          </>
        )}

        {view === "results" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-black text-gray-800">
                <PackageSearch size={20} className="text-primary" aria-hidden />
                {t("search.results", { count: results.length })}
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-ghost flex items-center gap-1 px-4 py-2 text-sm"
                  onClick={() => setShowCrossCountry((current) => !current)}
                >
                  <Globe2 size={16} aria-hidden />
                  {t("search.otherCountries")}
                </button>
                <button
                  type="button"
                  className="btn-ghost flex items-center gap-1 px-4 py-2 text-sm"
                  onClick={() => setView("search")}
                >
                  <RotateCcw size={16} aria-hidden />
                  {t("search.changeConditions")}
                </button>
              </div>
            </div>

            {/* 社会的証明はすべて実データの件数。閲覧者数の水増しなどはしない */}
            {socialProof.peopleCount > 0 && (
              <p className="flex items-center gap-1.5 text-xs font-bold text-gray-500">
                <Users size={14} className="text-accent" aria-hidden />
                この条件では {socialProof.peopleCount}人 が実際にお土産を渡しています
              </p>
            )}

            {exclusion.count > 0 && (
              <Card className="border-2 border-red-100 bg-red-50 p-4 text-sm font-bold text-red-600">
                持ち運び方法の安全判定により、機内持ち込みできない液体・ペースト状の商品を
                {exclusion.count}件除外しました。
                {/* 損失フレーミング。ただし数字は除外商品に実際に紐づく失敗談のみ */}
                {exclusion.failureCount > 0 && (
                  <span className="mt-1 block text-xs font-bold text-red-500">
                    除外した商品には「没収された」「破損した」という失敗談が
                    {exclusion.failureCount}件報告されています。
                  </span>
                )}
              </Card>
            )}

            {showCrossCountry && <CrossCountryPanel examples={crossCountryExamples} />}

            {!unlocked && (
              <Card className="flex flex-col items-start justify-between gap-3 bg-primary-50 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-primary-700">
                    {t("gate.notice", {
                      price: formatPrice(priceFraming.amount, priceFraming.currency),
                    })}
                  </p>
                  <p className="mt-1 text-xs font-bold text-gray-500">
                    {t("unlock.stats", {
                      reviews: stats.totalReviews,
                      souvenirs: stats.totalSouvenirs,
                    })}
                    {stats.matchingReviews !== null &&
                      ` / ${t("unlock.statsForCondition", { reviews: stats.matchingReviews })}`}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary shrink-0 px-5 py-2 text-sm"
                  onClick={() => setUnlockModalOpen(true)}
                >
                  {t("gate.cta")}
                </button>
              </Card>
            )}

            {results.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="text-sm font-bold text-gray-500">{t("search.empty")}</p>
              </Card>
            ) : (
              <div className="space-y-5">
                {results.map((result) => (
                  <SouvenirCard
                    key={result.souvenir.id}
                    result={result}
                    unlocked={unlocked}
                    freePreviewReviewId={freePreviewReviewId}
                    onRequestUnlock={() => setUnlockModalOpen(true)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {view === "post" && (
          <>
            <button
              type="button"
              className="btn-ghost px-4 py-2 text-sm"
              onClick={() => setView(criteria ? "results" : "search")}
            >
              戻る
            </button>
            <ReviewPostForm initialCriteria={criteria} onSubmit={handleSubmitReview} />
          </>
        )}
      </main>

      <UnlockModal
        open={unlockModalOpen}
        stats={stats}
        priceFraming={priceFraming}
        socialProof={socialProof}
        paying={paying}
        onClose={() => setUnlockModalOpen(false)}
        onStartPosting={() => {
          setUnlockModalOpen(false);
          setView("post");
        }}
        onPay={handlePay}
      />
    </div>
  );
}
