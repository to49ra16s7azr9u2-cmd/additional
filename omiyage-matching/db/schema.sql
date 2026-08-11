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
  -- 見放題期限。「投稿日時 + 30日間」で自動更新される (trigger 参照)
  unlocked_until  timestamptz,
  has_posted      boolean not null default false,
  created_at      timestamptz not null default now()
);

comment on column public.users.unlocked_until is
  '直近の口コミ投稿から30日間有効な見放題期限。NULL または過去日時なら閲覧制限がかかる。';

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
                           ('friend', 'colleague_boss', 'host_family', 'business_partner', 'family', 'acquaintance')),
  purpose               text not null check (purpose in
                           ('homecoming', 'business_trip', 'sightseeing_gift', 'thanks', 'celebration', 'apology')),
  transport_method      text not null check (transport_method in
                           ('flight_carryon', 'flight_checked', 'train_or_car')),
  budget_per_person     numeric(10, 2),
  headcount             integer,

  rating                integer not null check (rating between 1 and 5),

  -- 見放題ユーザーのみ全文開示されるコンテンツ
  reaction_text         text not null,
  failure_story         text,

  created_at            timestamptz not null default now()
);

create index if not exists idx_reviews_souvenir on public.reviews (souvenir_id);
create index if not exists idx_reviews_cross_search
  on public.reviews (giver_nationality, receiver_nationality, relationship, purpose, transport_method);

-- -----------------------------------------------------------------------------
-- trigger: 口コミ投稿 -> unlocked_until を「投稿日時 + 30日間」に更新
-- -----------------------------------------------------------------------------
create or replace function public.extend_unlock_on_review()
returns trigger as $$
begin
  update public.users
  set unlocked_until = new.created_at + interval '30 days',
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
