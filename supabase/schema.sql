-- ============================================================
--  IT CLUB — Supabase sxemi və təhlükəsizlik siyasətləri
--  ------------------------------------------------------------
--  Bu faylı Supabase Dashboard → SQL Editor bölməsində
--  bütünlüklə işə salın (Run).
--
--  Model:
--  - Hər cədvəldə `id` (text) və `data` (jsonb) sütunu var.
--    Tətbiq qeydi olduğu kimi `data` daxilində saxlayır.
--  - members.id = auth.users.id (Supabase Auth UID).
--  - tier: 1 = ali rəhbərlik, 2 = rəhbərlik, 3 = koordinator, 4 = üzv.
--  - Köməkçi funksiyalar `private` sxemindədir; PostgREST bu sxemi
--    RPC kimi açıqlamır, ona görə kənardan çağırıla bilməz.
-- ============================================================

create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- ------------------------------------------------------------
--  Cədvəllər
-- ------------------------------------------------------------
create table if not exists public.members (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists members_email_idx
  on public.members (lower(coalesce(data->>'email', '')));

create index if not exists applications_created_idx
  on public.applications (created_at desc);

create index if not exists conversations_participants_idx
  on public.conversations using gin ((data->'participants'));

create index if not exists events_date_idx
  on public.events ((data->>'date'));

-- ------------------------------------------------------------
--  Köməkçi funksiyalar (RLS daxilində istifadə olunur)
-- ------------------------------------------------------------

-- Cari istifadəçinin tier-i. Profil yoxdursa 99 qaytarır.
create or replace function private.current_tier()
returns integer
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select coalesce(
    (select nullif(data->>'tier', '')::int
       from public.members
      where id = auth.uid()::text
      limit 1),
    99
  );
$$;

-- Cari istifadəçinin departamentləri.
create or replace function private.current_departments()
returns text[]
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select coalesce(
    (select array(
       select jsonb_array_elements_text(coalesce(data->'departments', '[]'::jsonb))
         from public.members
        where id = auth.uid()::text
        limit 1
     )),
    '{}'::text[]
  );
$$;

-- Verilmiş üzvün mövcud (köhnə) məlumatı.
create or replace function private.member_data(member_id text)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select data from public.members where id = member_id;
$$;

-- Verilmiş müraciətin mövcud (köhnə) məlumatı.
create or replace function private.application_data(application_id text)
returns jsonb
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select data from public.applications where id = application_id;
$$;

-- Bazada ən azı bir üzv profili var?
create or replace function private.members_exist()
returns boolean
language sql
stable
security definer
set search_path = public, private, pg_temp
as $$
  select exists (select 1 from public.members);
$$;

-- Public sayt formasından gələn müraciətin yoxlanması.
create or replace function private.is_valid_site_application(doc jsonb)
returns boolean
language sql
immutable
set search_path = public, private, pg_temp
as $$
  select
    coalesce(doc->>'source' = 'sayt', false)
    and coalesce(doc->>'status' = 'yeni', false)
    and (doc->'assignee' is null or jsonb_typeof(doc->'assignee') = 'null')
    and jsonb_typeof(doc->'notes') = 'array'
    and jsonb_typeof(doc->'name') = 'string'
    and length(doc->>'name') between 2 and 120
    and jsonb_typeof(doc->'email') = 'string'
    and length(doc->>'email') between 5 and 200
    and jsonb_typeof(doc->'message') = 'string'
    and length(doc->>'message') between 4 and 5000;
$$;

grant execute on all functions in schema private to anon, authenticated;

-- ------------------------------------------------------------
--  Row Level Security
-- ------------------------------------------------------------
alter table public.members enable row level security;
alter table public.applications enable row level security;
alter table public.events enable row level security;
alter table public.announcements enable row level security;
alter table public.conversations enable row level security;

grant select, insert, update, delete
  on public.members, public.applications, public.events,
     public.announcements, public.conversations
  to anon, authenticated;

-- ---------- Üzvlər ----------
drop policy if exists members_select on public.members;
create policy members_select on public.members
  for select to authenticated
  using (true);

drop policy if exists members_insert on public.members;
create policy members_insert on public.members
  for insert to authenticated
  with check (
    -- İlk quraşdırma: bazada heç bir profil yoxdursa, ilk istifadəçi
    -- öz T1 profilini yaradır.
    (id = auth.uid()::text
      and not private.members_exist()
      and coalesce((data->>'tier')::int, 99) = 1)
    -- T1 istənilən profili yaradır.
    or private.current_tier() = 1
    -- T2 yalnız T3/T4 yaradır.
    or (private.current_tier() = 2 and coalesce((data->>'tier')::int, 99) >= 3)
  );

drop policy if exists members_update on public.members;
create policy members_update on public.members
  for update to authenticated
  using (
    private.current_tier() = 1
    or private.current_tier() = 2
    or id = auth.uid()::text
  )
  with check (
    private.current_tier() = 1
    -- T2 T1-i dəyişmir, tier və vəzifəni dəyişmir.
    or (private.current_tier() = 2
      and coalesce((private.member_data(id)->>'tier')::int, 99) <> 1
      and (data->>'tier') = (private.member_data(id)->>'tier')
      and (data->>'role') = (private.member_data(id)->>'role'))
    -- Öz profili: tier, vəzifə, status, departament və e-poçt dəyişmir.
    or (id = auth.uid()::text
      and (data->>'tier') = (private.member_data(id)->>'tier')
      and (data->>'role') = (private.member_data(id)->>'role')
      and (data->>'status') = (private.member_data(id)->>'status')
      and (data->>'email') = (private.member_data(id)->>'email')
      and coalesce(data->'departments', '[]'::jsonb)
        = coalesce(private.member_data(id)->'departments', '[]'::jsonb))
  );

drop policy if exists members_delete on public.members;
create policy members_delete on public.members
  for delete to authenticated
  using (private.current_tier() = 1);

-- ---------- Müraciətlər ----------
drop policy if exists applications_select on public.applications;
create policy applications_select on public.applications
  for select to authenticated
  using (private.current_tier() between 1 and 3);

drop policy if exists applications_insert on public.applications;
create policy applications_insert on public.applications
  for insert to anon, authenticated
  with check (
    (auth.uid() is not null and private.current_tier() between 1 and 3)
    or (auth.uid() is null and private.is_valid_site_application(data))
  );

drop policy if exists applications_update on public.applications;
create policy applications_update on public.applications
  for update to authenticated
  using (private.current_tier() between 1 and 3)
  with check (
    private.current_tier() in (1, 2)
    -- T3 müraciətin statusunu dəyişə bilməz.
    or (private.current_tier() = 3
      and (data->>'status') = (private.application_data(id)->>'status'))
  );

drop policy if exists applications_delete on public.applications;
create policy applications_delete on public.applications
  for delete to authenticated
  using (private.current_tier() = 1);

-- ---------- Tədbirlər ----------
drop policy if exists events_select on public.events;
create policy events_select on public.events
  for select to authenticated
  using (true);

drop policy if exists events_insert on public.events;
create policy events_insert on public.events
  for insert to authenticated
  with check (
    private.current_tier() between 1 and 3
    and (data->>'authorId') = auth.uid()::text
  );

drop policy if exists events_update on public.events;
create policy events_update on public.events
  for update to authenticated
  using (private.current_tier() between 1 and 3)
  with check (
    private.current_tier() in (1, 2)
    -- T3 yalnız öz tədbirini və ya öz departamentinin tədbirini dəyişir.
    or (private.current_tier() = 3
      and ((data->>'authorId') = auth.uid()::text
        or (data->'departments') ?| private.current_departments()))
  );

drop policy if exists events_delete on public.events;
create policy events_delete on public.events
  for delete to authenticated
  using (private.current_tier() in (1, 2));

-- ---------- Elanlar ----------
drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements
  for select to authenticated
  using (true);

drop policy if exists announcements_write on public.announcements;
create policy announcements_write on public.announcements
  for all to authenticated
  using (private.current_tier() in (1, 2))
  with check (private.current_tier() in (1, 2));

-- ---------- Mesajlaşma ----------
drop policy if exists conversations_select on public.conversations;
create policy conversations_select on public.conversations
  for select to authenticated
  using ((data->'participants') ? auth.uid()::text);

drop policy if exists conversations_insert on public.conversations;
create policy conversations_insert on public.conversations
  for insert to authenticated
  with check ((data->'participants') ? auth.uid()::text);

drop policy if exists conversations_update on public.conversations;
create policy conversations_update on public.conversations
  for update to authenticated
  using ((data->'participants') ? auth.uid()::text)
  with check ((data->'participants') ? auth.uid()::text);

drop policy if exists conversations_delete on public.conversations;
create policy conversations_delete on public.conversations
  for delete to authenticated
  using (private.current_tier() = 1);

-- ============================================================
--  Qeyd: ilk istifadəçini Supabase Dashboard →
--  Authentication → Users → Add user ilə yaradın. Həmin hesabla
--  panelə ilk giriş avtomatik T1 profilini yaradır.
-- ============================================================
