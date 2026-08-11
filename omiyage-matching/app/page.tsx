"use client";

import { useMemo, useState } from "react";
import { PackageSearch, RotateCcw } from "lucide-react";
import type { Review, SearchCriteria, User } from "@/types";
import { MOCK_CURRENT_USER, MOCK_REVIEWS, MOCK_SOUVENIRS } from "@/data/mock";
import { matchSouvenirs } from "@/lib/matching";
import { filterByTransportSafety } from "@/lib/transportSafety";
import { extendUnlockPeriod, isUnlocked } from "@/lib/unlock";
import { AppHeader } from "@/components/AppHeader";
import { SearchWizard } from "@/components/wizard/SearchWizard";
import { SouvenirCard } from "@/components/results/SouvenirCard";
import { UnlockModal } from "@/components/review/UnlockModal";
import { ReviewPostForm, type ReviewDraft } from "@/components/post/ReviewPostForm";
import { Card } from "@/components/ui/Card";

type View = "search" | "results" | "post";

export default function HomePage() {
  const [user, setUser] = useState<User>(MOCK_CURRENT_USER);
  const [reviews, setReviews] = useState<Review[]>(MOCK_REVIEWS);
  const [criteria, setCriteria] = useState<SearchCriteria | null>(null);
  const [view, setView] = useState<View>("search");
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);

  const unlocked = isUnlocked(user);

  const results = useMemo(
    () => (criteria ? matchSouvenirs(MOCK_SOUVENIRS, reviews, criteria) : []),
    [criteria, reviews]
  );

  const excludedCount = useMemo(() => {
    if (!criteria) return 0;
    return filterByTransportSafety(MOCK_SOUVENIRS, criteria.transportMethod).filter((r) => r.excluded)
      .length;
  }, [criteria]);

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
    }));
    setView(criteria ? "results" : "search");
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
            </section>

            <SearchWizard
              onSearch={(next) => {
                setCriteria(next);
                setView("results");
              }}
            />
          </>
        )}

        {view === "results" && (
          <>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-black text-gray-800">
                <PackageSearch size={20} className="text-primary" aria-hidden />
                検索結果 {results.length}件
              </h2>
              <button
                type="button"
                className="btn-ghost flex items-center gap-1 px-4 py-2 text-sm"
                onClick={() => setView("search")}
              >
                <RotateCcw size={16} aria-hidden />
                条件を変更
              </button>
            </div>

            {excludedCount > 0 && (
              <Card className="border-2 border-red-100 bg-red-50 p-4 text-sm font-bold text-red-600">
                持ち運び方法の安全判定により、機内持ち込みできない液体・ペースト状の商品を
                {excludedCount}件除外しました。
              </Card>
            )}

            {!unlocked && (
              <Card className="flex flex-col items-start justify-between gap-3 bg-primary-50 p-5 sm:flex-row sm:items-center">
                <p className="text-sm font-bold text-primary-700">
                  口コミ本文は現在ロック中です。1件投稿すると30日間すべて読めるようになります。
                </p>
                <button
                  type="button"
                  className="btn-primary shrink-0 px-5 py-2 text-sm"
                  onClick={() => setUnlockModalOpen(true)}
                >
                  1ヶ月見放題にする
                </button>
              </Card>
            )}

            {results.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="text-sm font-bold text-gray-500">
                  条件に合うお土産が見つかりませんでした。予算や持ち運び方法を変えてお試しください。
                </p>
              </Card>
            ) : (
              <div className="space-y-5">
                {results.map((result) => (
                  <SouvenirCard
                    key={result.souvenir.id}
                    result={result}
                    unlocked={unlocked}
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
            <ReviewPostForm onSubmit={handleSubmitReview} />
          </>
        )}
      </main>

      <UnlockModal
        open={unlockModalOpen}
        onClose={() => setUnlockModalOpen(false)}
        onStartPosting={() => {
          setUnlockModalOpen(false);
          setView("post");
        }}
      />
    </div>
  );
}
