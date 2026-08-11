-- =============================================================================
-- お土産マッチング（仮） - DBスキーマ (Supabase / PostgreSQL)
-- =============================================================================
-- 前提: Supabase Auth (Google / LINE ログインは OAuth プロバイダとして設定) を利用し、
-- auth.users.id を users.uid として引き回す。

create extension if not exists "uuid-ossp";

-- -----------------------------------------------------------------------------
-- users: ギブ&テイク型の見放題フラグ管理
-- -----------------------------------------------------------------------------
create table if not exists public.users (
  uid             uuid primary key references auth.users (id) on delete cascade,
  display_name    text not null,
  auth_provider   text not null check (auth_provider in ('google', 'line')),
  nationality     text not null,
  -- 表示言語。口コミ翻訳の既定の翻訳先にもなる
  locale          text not null default 'ja'
                    check (locale in ('ja', 'en', 'es', 'ko', 'fr', 'de', 'it')),
  -- 見放題期限。「投稿日時 + 30日間」または課金で自動更新される (trigger 参照)
  unlocked_until  timestamptz,
  -- 現在の見放題の獲得経路
  unlock_source   text check (unlock_source in ('review', 'payment')),
  has_posted      boolean not null default false,
  created_at      timestamptz not null default now()
);

comment on column public.users.unlocked_until is
  '口コミ投稿または500円の課金から30日間有効な見放題期限。NULL または過去日時なら閲覧制限がかかる。';

-- -----------------------------------------------------------------------------
-- souvenirs: お土産商品マスタ（内部DB） + 各国EC連携キー
-- -----------------------------------------------------------------------------
create table if not exists public.souvenirs (
  id                      uuid primary key default uuid_generate_v4(),
  name                    text not null,
  image_url               text,
  country_code            text not null, -- 販売元/名産地の国コード (JP, US, MX, KR, FR, UK, DE, IT, ES)

  -- 持ち運び安全判定ロジック用
  is_liquid               boolean not null default false,
  is_fragile              boolean not null default false,
  temperature_zone        text not null default 'room_temp'
                            check (temperature_zone in ('room_temp', 'chilled', 'frozen')),
  shelf_life_days         integer,

  -- 価格帯
  price_min               numeric(10, 2) not null,
  price_max               numeric(10, 2) not null,
  currency                text not null default 'JPY',

  -- EC連携キー（表記ゆれ防止の名寄せに使用）
  rakuten_item_code       text,
  amazon_asin             text,
  mercado_libre_item_id   text,
  coupang_product_id      text,

  rating_avg              numeric(2, 1) not null default 0,
  review_count            integer not null default 0,

  created_at              timestamptz not null default now()
);

create index if not exists idx_souvenirs_country on public.souvenirs (country_code);
create unique index if not exists idx_souvenirs_rakuten_code on public.souvenirs (rakuten_item_code) where rakuten_item_code is not null;
create unique index if not exists idx_souvenirs_amazon_asin on public.souvenirs (amazon_asin) where amazon_asin is not null;

-- -----------------------------------------------------------------------------
-- reviews: 半匿名（ペンネーム＋属性）口コミ + 6条件クロス検索の実データ
-- -----------------------------------------------------------------------------
create table if not exists public.reviews (
  id                    uuid primary key default uuid_generate_v4(),
  souvenir_id           uuid not null references public.souvenirs (id) on delete cascade,
  author_uid            uuid not null references public.users (uid) on delete cascade,

  -- 半匿名プロフィール（本名は保存しない）
  author_nickname       text not null,
  author_attribute      jsonb not null, -- { summary: string, duration: string | null }

  -- 6条件クロス検索用の属性（検索ウィザードの入力と対応）
  giver_nationality     text not null,
  receiver_nationality  text not null,
  relationship          text not null check (relationship in
                           ('friend', 'colleague_boss', 'host_family', 'business_partner', 'family',
                            'spouse_family', 'partner_family', 'acquaintance')),
  purpose               text not null check (purpose in
                           ('homecoming', 'business_trip', 'sightseeing_gift', 'thanks', 'celebration', 'apology')),
  transport_method      text not null check (transport_method in
                           ('flight_carryon', 'flight_checked', 'train_or_car')),
  budget_per_person     numeric(10, 2),
  headcount             integer,

  rating                integer not null check (rating between 1 and 5),

  -- 見放題ユーザーのみ全文開示されるコンテンツ
  original_language     text not null default 'ja'
                          check (original_language in ('ja', 'en', 'es', 'ko', 'fr', 'de', 'it')),
  reaction_text         text not null,
  failure_story         text,

  created_at            timestamptz not null default now()
);

create index if not exists idx_reviews_souvenir on public.reviews (souvenir_id);
create index if not exists idx_reviews_cross_search
  on public.reviews (giver_nationality, receiver_nationality, relationship, purpose, transport_method);
-- SEOページ (国籍×用途×持ち運び) の組み合わせ集計を高速化する
create index if not exists idx_reviews_seo_combo
  on public.reviews (giver_nationality, receiver_nationality, purpose, transport_method);

-- -----------------------------------------------------------------------------
-- review_translations: 翻訳ボタンの結果キャッシュ
-- -----------------------------------------------------------------------------
create table if not exists public.review_translations (
  review_id      uuid not null references public.reviews (id) on delete cascade,
  locale         text not null check (locale in ('ja', 'en', 'es', 'ko', 'fr', 'de', 'it')),
  reaction_text  text not null,
  failure_story  text,
  provider       text not null,
  created_at     timestamptz not null default now(),
  primary key (review_id, locale)
);

-- -----------------------------------------------------------------------------
-- payments: 投稿しないユーザー向けの 500円 / 1ヶ月見放題
-- -----------------------------------------------------------------------------
create table if not exists public.payments (
  id                  uuid primary key default uuid_generate_v4(),
  user_uid            uuid not null references public.users (uid) on delete cascade,
  -- ベトナムドン・インドネシアルピアのような桁の大きい通貨が入るため、
  -- numeric(10,2) では不足する。整数部を広く取る。
  amount              numeric(14, 2) not null,
  -- ISO 4217 の3文字コード。対応通貨は src/lib/currency.ts が正とする
  currency            text not null default 'JPY' check (currency ~ '^[A-Z]{3}$'),
  -- 決済時に使用した Stripe の多通貨 Price ID
  stripe_price_id     text,
  status              text not null default 'pending'
                        check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  provider            text not null default 'stripe',
  provider_session_id text unique,
  granted_until       timestamptz,
  created_at          timestamptz not null default now()
);

create index if not exists idx_payments_user on public.payments (user_uid, status);

-- -----------------------------------------------------------------------------
-- trigger: 口コミ投稿 -> unlocked_until を「投稿日時 + 30日間」に更新
-- -----------------------------------------------------------------------------
create or replace function public.extend_unlock_on_review()
returns trigger as $$
begin
  update public.users
  set unlocked_until = greatest(coalesce(unlocked_until, new.created_at), new.created_at)
                       + interval '30 days',
      unlock_source = 'review',
      has_posted = true
  where uid = new.author_uid;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_extend_unlock_on_review on public.reviews;
create trigger trg_extend_unlock_on_review
  after insert on public.reviews
  for each row execute function public.extend_unlock_on_review();

-- -----------------------------------------------------------------------------
-- trigger: 決済成功 -> unlocked_until を30日延長（残存期間があれば積み増す）
-- -----------------------------------------------------------------------------
create or replace function public.extend_unlock_on_payment()
returns trigger as $$
declare
  granted timestamptz;
begin
  if new.status <> 'succeeded' or (tg_op = 'UPDATE' and old.status = 'succeeded') then
    return new;
  end if;

  update public.users
  set unlocked_until = greatest(coalesce(unlocked_until, now()), now()) + interval '30 days',
      -- 口コミ投稿で得た期限が残っている場合はギブ&テイク側を優先表示する
      unlock_source = case when unlock_source = 'review' and unlocked_until > now()
                           then 'review' else 'payment' end
  where uid = new.user_uid
  returning unlocked_until into granted;

  update public.payments set granted_until = granted where id = new.id;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_extend_unlock_on_payment on public.payments;
create trigger trg_extend_unlock_on_payment
  after insert or update of status on public.payments
  for each row execute function public.extend_unlock_on_payment();

-- -----------------------------------------------------------------------------
-- trigger: 口コミ投稿 -> souvenirs.rating_avg / review_count を再集計
-- -----------------------------------------------------------------------------
create or replace function public.recalc_souvenir_rating()
returns trigger as $$
begin
  update public.souvenirs s
  set rating_avg = coalesce((select avg(rating) from public.reviews where souvenir_id = s.id), 0),
      review_count = (select count(*) from public.reviews where souvenir_id = s.id)
  where s.id = coalesce(new.souvenir_id, old.souvenir_id);
  return coalesce(new, old);
end;
$$ language plpgsql security definer;

drop trigger if exists trg_recalc_souvenir_rating on public.reviews;
create trigger trg_recalc_souvenir_rating
  after insert or update or delete on public.reviews
  for each row execute function public.recalc_souvenir_rating();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.souvenirs enable row level security;
alter table public.reviews enable row level security;
alter table public.review_translations enable row level security;
alter table public.payments enable row level security;

-- 翻訳キャッシュ: 誰でも読める（本文の開示制御は口コミ本体と同じくAPI層で行う）
create policy review_translations_select_all on public.review_translations for select using (true);

-- 決済: 本人のみ参照可。書き込みは Stripe Webhook を受ける service_role のみ。
create policy payments_select_own on public.payments for select using (auth.uid() = user_uid);

-- souvenirs: 誰でも閲覧可（基本情報は無料公開の方針のため）
create policy souvenirs_select_all on public.souvenirs for select using (true);

-- reviews: 基本メタデータは誰でも見えるが、本文の開示はアプリ側の isUnlocked() 判定で制御する
-- （Postgres の行フィルタでは本文カラムだけを隠せないため、閲覧制限は API 層 / RPC で実施し、
--   RLS はあくまで「自分の口コミ以外は更新・削除できない」ことを保証する）
create policy reviews_select_all on public.reviews for select using (true);
create policy reviews_insert_own on public.reviews for insert with check (auth.uid() = author_uid);
create policy reviews_update_own on public.reviews for update using (auth.uid() = author_uid);
create policy reviews_delete_own on public.reviews for delete using (auth.uid() = author_uid);

-- users: 本人のみ更新可、全員閲覧可（display_name等の表示のため）
create policy users_select_all on public.users for select using (true);
create policy users_update_own on public.users for update using (auth.uid() = uid);
