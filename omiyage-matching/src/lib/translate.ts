import type { Locale, Review, ReviewTranslation } from "@/types";

/**
 * 口コミの機械翻訳。
 *
 * 本番では DeepL / Google Cloud Translation を呼び、結果を review_translations に
 * キャッシュして同じ (review_id, locale) の再翻訳を避ける。
 * ここでは差し替えポイントを明示したダミー実装。
 */

export interface TranslatedReviewBody {
  reaction_text: string;
  failure_story: string | null;
  provider: string;
  /** 翻訳せず原文をそのまま返した場合 true */
  isOriginal: boolean;
}

const PROVIDER = "deepl-mock";

/** プロセス内キャッシュ。本番では review_translations テーブルが担う。 */
const cache = new Map<string, TranslatedReviewBody>();

function cacheKey(reviewId: string, locale: Locale): string {
  return `${reviewId}:${locale}`;
}

export async function translateReview(
  review: Review,
  targetLocale: Locale,
  options: { signal?: AbortSignal } = {}
): Promise<TranslatedReviewBody> {
  if (review.original_language === targetLocale) {
    return {
      reaction_text: review.reaction_text,
      failure_story: review.failure_story,
      provider: PROVIDER,
      isOriginal: true,
    };
  }

  const key = cacheKey(review.id, targetLocale);
  const cached = cache.get(key);
  if (cached) return cached;

  const [reaction, failure] = await Promise.all([
    translateText(review.reaction_text, review.original_language, targetLocale, options),
    review.failure_story
      ? translateText(review.failure_story, review.original_language, targetLocale, options)
      : Promise.resolve(null),
  ]);

  const result: TranslatedReviewBody = {
    reaction_text: reaction,
    failure_story: failure,
    provider: PROVIDER,
    isOriginal: false,
  };

  cache.set(key, result);
  return result;
}

/**
 * 単一テキストの翻訳。
 *
 * 本番実装:
 *   const res = await fetch("https://api-free.deepl.com/v2/translate", {
 *     method: "POST",
 *     headers: { Authorization: `DeepL-Auth-Key ${process.env.DEEPL_API_KEY}` },
 *     body: new URLSearchParams({ text, source_lang: from, target_lang: to }),
 *     signal,
 *   });
 */
export async function translateText(
  text: string,
  from: Locale,
  to: Locale,
  options: { signal?: AbortSignal } = {}
): Promise<string> {
  if (from === to) return text;
  await delay(200, options.signal);
  // ダミー: 翻訳先の言語を明示したうえで原文を保持する（UI検証用）
  return `[${to.toUpperCase()}] ${text}`;
}

/** DB のキャッシュ行に変換する（Supabase への upsert 用）。 */
export function toTranslationRow(
  reviewId: string,
  locale: Locale,
  body: TranslatedReviewBody
): ReviewTranslation {
  return {
    review_id: reviewId,
    locale,
    reaction_text: body.reaction_text,
    failure_story: body.failure_story,
    provider: body.provider,
    created_at: new Date(),
  };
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
