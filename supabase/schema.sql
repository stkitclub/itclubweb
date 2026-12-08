-- ============================================================
--  IT CLUB — Supabase sxemi, təhlükəsizlik siyasətləri
--  və TAM SIFIRLAMA
--  ------------------------------------------------------------
--  Bu faylı Supabase Dashboard → SQL Editor bölməsində
--  bütünlüklə işə salın (Run).
--
--  ⚠️  DİQQƏT: BU FAYL HƏR İŞƏ SALINANDA HƏR ŞEYİ SIFIRLAYIR:
--    • public sxemindəki BÜTÜN cədvəllər (yalnız klub cədvəlləri deyil)
--    • bütün view / materialized view-lar
--    • bütün funksiyalar, tiplər, sequence-lar
--    • private sxemi və bütün köməkçi funksiyalar
--    • bütün RLS siyasətləri, trigger-lər, indekslər
--    • BÜTÜN Auth istifadəçiləri (login hesabları və sessiyalar)
--  Sonra klub sxemi sıfırdan yenidən yaradılır.
--
--  Nəticədə sıfırlamadan sonra heç bir hesab qalmır:
--  Dashboard → Authentication → Users → Add user ilə yeni hesab
--  yaradın (Auto Confirm User). İlk giriş avtomatik T1 profilini
--  yaradacaq.
--
--  Model:
--  - Hər cədvəldə `id` (text) və `data` (jsonb) sütunu var.
--    Tətbiq qeydi olduğu kimi `data` daxilində saxlayır.
--  - members.id = auth.users.id (Supabase Auth UID).
--  - tier: 1 = ali rəhbərlik, 2 = rəhbərlik, 3 = koordinator, 4 = üzv.
--  - Köməkçi funksiyalar `private` sxemindədir; PostgREST bu sxemi
--    RPC kimi açıqlamır, ona görə kənardan çağırıla bilməz.
-- ============================================================

begin;

-- ------------------------------------------------------------
--  1) TAM SIFIRLAMA — public sxemindəki hər şey
-- ------------------------------------------------------------

-- View və materialized view-lar
do $$
declare
  r record;
begin
  for r in
    select c.relname, c.relkind
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind in ('v', 'm')
  loop
    begin
      execute format(
        'drop %s if exists public.%I cascade',
        case when r.relkind = 'm' then 'materialized view' else 'view' end,
        r.relname
      );
    exception when insufficient_privilege then
      raise notice 'Atlandı (icazə yoxdur): public.%', r.relname;
    end;
  end loop;
end $$;

-- Bütün cədvəllər (partitioned və foreign table-lar daxil)
do $$
declare
  r record;
begin
  for r in
    select c.relname
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind in ('r', 'p', 'f')
  loop
    begin
      execute format('drop table if exists public.%I cascade', r.relname);
    exception when insufficient_privilege then
      raise notice 'Atlandı (icazə yoxdur): public.%', r.relname;
    end;
  end loop;
end $$;

-- Qalan müstəqil sequence-lar
do $$
declare
  r record;
begin
  for r in
    select c.relname
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind = 'S'
  loop
    begin
      execute format('drop sequence if exists public.%I cascade', r.relname);
    exception when insufficient_privilege then
      raise notice 'Atlandı (icazə yoxdur): public.%', r.relname;
    end;
  end loop;
end $$;

-- Bütün adi funksiyalar, prosedurlar və aqreqatlar
-- (extension-lara aid olanlar saxlanılır)
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as signature
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind in ('f', 'p', 'a')
       and not exists (
         select 1
           from pg_depend d
          where d.objid = p.oid
            and d.deptype = 'e'
       )
  loop
    begin
      execute format('drop routine if exists %s cascade', r.signature);
    exception when insufficient_privilege then
      raise notice 'Atlandı (icazə yoxdur): %', r.signature;
    end;
  end loop;
end $$;

-- Bütün istifadəçi tipləri: enum, composite və domain-lər
do $$
declare
  r record;
begin
  for r in
    select t.typname
      from pg_type t
      join pg_namespace n on n.oid = t.typnamespace
     where n.nspname = 'public'
       and t.typtype in ('e', 'd', 'c')
       and not exists (
         select 1
           from pg_depend d
          where d.objid = t.oid
            and d.deptype = 'e'
       )
  loop
    begin
      execute format('drop type if exists public.%I cascade', r.typname);
    exception when insufficient_privilege then
      raise notice 'Atlandı (icazə yoxdur): public.%', r.typname;
    end;
  end loop;
end $$;

-- Köməkçi sxem (current_tier, members_exist və s.)
do $$
begin
  drop schema if exists private cascade;
exception when insufficient_privilege then
  raise warning 'private sxemi silinə bilmədi (icazə yoxdur).';
end $$;

-- Bütün Auth istifadəçiləri (sessiyalar və identity-lər cascade ilə silinir)
do $$
begin
  delete from auth.users;
exception when insufficient_privilege then
  raise warning 'auth.users təmizlənə bilmədi (icazə yoxdur). Hesabları Dashboard → Authentication → Users bölməsindən silin.';
end $$;

-- Auth audit jurnalı (varsa)
do $$
begin
  if to_regclass('auth.audit_log_entries') is not null then
    begin
      delete from auth.audit_log_entries;
    exception when insufficient_privilege then
      raise notice 'auth.audit_log_entries təmizlənə bilmədi (icazə yoxdur).';
    end;
  end if;
end $$;

-- ------------------------------------------------------------
--  2) SXEMİ SIFIRDAN YARAT
-- ------------------------------------------------------------
create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

-- ---------- Cədvəllər ----------
create table public.members (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.applications (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.announcements (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.conversations (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index members_email_idx
  on public.members (lower(coalesce(data->>'email', '')));

create index applications_created_idx
  on public.applications (created_at desc);

create index conversations_participants_idx
  on public.conversations using gin ((data->'participants'));

create index events_date_idx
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
    and doc->'notes' = '[]'::jsonb
    and jsonb_typeof(doc->'name') = 'string'
    and length(doc->>'name') between 2 and 120
    and jsonb_typeof(doc->'email') = 'string'
    and length(doc->>'email') between 5 and 200
    and jsonb_typeof(doc->'message') = 'string'
    and length(doc->>'message') between 4 and 5000;
$$;

grant execute on all functions in schema private to anon, authenticated, service_role;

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
  to anon, authenticated, service_role;

-- ---------- Üzvlər ----------
create policy members_select on public.members
  for select to authenticated
  using (
    -- Profili olan üzvlər kataloqu görür; profilsiz Auth istifadəçisi
    -- yalnız öz sətrini (əgər varsa) oxuya bilər.
    private.current_tier() <> 99
    or id = auth.uid()::text
  );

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

create policy members_update on public.members
  for update to authenticated
  using (
    private.current_tier() = 1
    -- T2 öz profilini və yalnız T3/T4 üzvləri redaktə edir.
    or (private.current_tier() = 2
      and (id = auth.uid()::text
        or coalesce((private.member_data(id)->>'tier')::int, 99) >= 3))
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
      and coalesce(data->>'tier', '4') = coalesce(private.member_data(id)->>'tier', '4')
      and coalesce(data->>'role', 'Üzv') = coalesce(private.member_data(id)->>'role', 'Üzv')
      and coalesce(data->>'status', 'aktiv') = coalesce(private.member_data(id)->>'status', 'aktiv')
      and coalesce(data->>'email', '') = coalesce(private.member_data(id)->>'email', '')
      and coalesce(data->'departments', '[]'::jsonb)
        = coalesce(private.member_data(id)->'departments', '[]'::jsonb))
  );

create policy members_delete on public.members
  for delete to authenticated
  using (private.current_tier() = 1);

-- ---------- Müraciətlər ----------
create policy applications_select on public.applications
  for select to authenticated
  using (private.current_tier() between 1 and 3);

create policy applications_insert on public.applications
  for insert to anon, authenticated
  with check (
    (auth.uid() is not null and private.current_tier() between 1 and 3)
    or (auth.uid() is null and private.is_valid_site_application(data))
  );

create policy applications_update on public.applications
  for update to authenticated
  using (private.current_tier() between 1 and 3)
  with check (
    private.current_tier() in (1, 2)
    -- T3 müraciətin statusunu dəyişə bilməz.
    or (private.current_tier() = 3
      and (data->>'status') = (private.application_data(id)->>'status'))
  );

create policy applications_delete on public.applications
  for delete to authenticated
  using (private.current_tier() = 1);

-- ---------- Tədbirlər ----------
create policy events_select on public.events
  for select to authenticated
  using (true);

create policy events_insert on public.events
  for insert to authenticated
  with check (
    private.current_tier() between 1 and 3
    and (data->>'authorId') = auth.uid()::text
  );

create policy events_update on public.events
  for update to authenticated
  using (
    private.current_tier() in (1, 2)
    -- T3 yalnız öz tədbirini və ya öz departamentinin tədbirini dəyişir.
    or (private.current_tier() = 3
      and ((data->>'authorId') = auth.uid()::text
        or (data->'departments') ?| private.current_departments()))
  )
  with check (
    private.current_tier() in (1, 2)
    or (private.current_tier() = 3
      and ((data->>'authorId') = auth.uid()::text
        or (data->'departments') ?| private.current_departments()))
  );

create policy events_delete on public.events
  for delete to authenticated
  using (private.current_tier() in (1, 2));

-- ---------- Elanlar ----------
create policy announcements_select on public.announcements
  for select to authenticated
  using (true);

create policy announcements_write on public.announcements
  for all to authenticated
  using (private.current_tier() in (1, 2))
  with check (private.current_tier() in (1, 2));

-- ---------- Mesajlaşma ----------
create policy conversations_select on public.conversations
  for select to authenticated
  using ((data->'participants') ? auth.uid()::text);

create policy conversations_insert on public.conversations
  for insert to authenticated
  with check ((data->'participants') ? auth.uid()::text);

create policy conversations_update on public.conversations
  for update to authenticated
  using ((data->'participants') ? auth.uid()::text)
  with check ((data->'participants') ? auth.uid()::text);

create policy conversations_delete on public.conversations
  for delete to authenticated
  using (private.current_tier() = 1);

commit;

-- PostgREST sxem keşini yeniləsin.
notify pgrst, 'reload schema';

-- ============================================================
--  SIFIRLAMA VƏ QURAŞDIRMA TAMAMLANDI.
--
--  Növbəti addımlar:
--  1. Dashboard → Authentication → Users → Add user ilə yeni hesab
--     yaradın (Auto Confirm User seçin).
--  2. Panelə həmin hesabla girin — ilk giriş avtomatik T1 profilini
--     yaradacaq.
--  3. Digər üzvləri paneldən "Yeni üzv" ilə əlavə edin.
--
--  Edge Function (create-member) SQL ilə silinmir; onu Dashboard →
--  Edge Functions bölməsindən idarə edin.
--
--  YALNIZ MƏLUMATI SİLMƏK İSTƏSƏNİZ (sxem və hesablar qalsın):
--  bu fayl əvəzinə aşağıdakı sorğunu işə salın:
--
--    truncate table public.members,
--                   public.applications,
--                   public.events,
--                   public.announcements,
--                   public.conversations;
-- ============================================================
