-- Kilo Takip — Supabase şeması
-- Supabase panelinde SQL Editor'e yapıştırıp "Run" demen yeterli.
-- Tekrar çalıştırmak güvenlidir, var olanı bozmaz.

-- Her kullanıcının tüm uygulama verisi tek satırda, JSON olarak tutulur.
-- Kilo kayıtları, diyet, antrenman, su, ölçüler ve ayarlar hepsi "data" içinde.
create table if not exists public.app_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Satır bazlı güvenlik: kimse başkasının satırını göremez, değiştiremez.
alter table public.app_data enable row level security;

drop policy if exists "kendi verisini okur"     on public.app_data;
drop policy if exists "kendi verisini olusturur" on public.app_data;
drop policy if exists "kendi verisini gunceller" on public.app_data;
drop policy if exists "kendi verisini siler"     on public.app_data;

create policy "kendi verisini okur"
  on public.app_data for select
  using (auth.uid() = user_id);

create policy "kendi verisini olusturur"
  on public.app_data for insert
  with check (auth.uid() = user_id);

create policy "kendi verisini gunceller"
  on public.app_data for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "kendi verisini siler"
  on public.app_data for delete
  using (auth.uid() = user_id);

-- API izinleri (açık): yalnızca giriş yapmış kullanıcılar tabloya erişebilir;
-- anonim rol hiçbir şeye erişemez. Satır bazı sınırı yukarıdaki RLS politikaları yapar.
revoke all on public.app_data from anon;
grant select, insert, update, delete on public.app_data to authenticated;

-- Her yazmada updated_at kendiliğinden tazelensin (senkronizasyon bunu kullanıyor).
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_data_touch_updated_at on public.app_data;
create trigger app_data_touch_updated_at
  before update on public.app_data
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Yapay zekâ kullanım sınırı: kişi ve tür başına günlük sayaç, ayrıca bütün
-- uygulama için günlük tavan. Tabloya doğrudan erişim yok; yalnızca aşağıdaki
-- işlev artırır. Edge function'lar modeli çağırmadan önce bunu kullanır.
-- ---------------------------------------------------------------------------
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null default current_date,
  kind    text not null,
  n       int  not null default 0,
  primary key (user_id, day, kind)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Yalnızca edge function'lar (servis rolü) çağırır; istemci sayacı boşuna dolduramaz.
-- Yapay zekâ özellikleri yönetici tarafından kapatılan hesaplar
create table if not exists public.ai_blocked (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.ai_blocked enable row level security;
revoke all on public.ai_blocked from anon, authenticated;

create or replace function public.take_ai_quota(p_user uuid, p_kind text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := p_user;
  v_limit int  := case p_kind when 'chat' then 60 when 'photo' then 20 when 'analyze' then 40 end;
  v_total constant int := 600;
  v_used  int;
begin
  if v_user is null or v_limit is null then return false; end if;
  -- Yönetici panelinden kişiye özel kapatılabilir (supabase/admin.sql)
  if exists (select 1 from public.ai_blocked b where b.user_id = v_user) then return false; end if;
  -- Aynı anda gelen istekler sınırı birlikte aşmasın
  perform pg_advisory_xact_lock(hashtext('ai_usage'));
  delete from public.ai_usage where day < current_date - 31;
  if (select coalesce(sum(u.n), 0) from public.ai_usage u where u.day = current_date) >= v_total then
    return false;
  end if;
  select u.n into v_used from public.ai_usage u
    where u.user_id = v_user and u.day = current_date and u.kind = p_kind;
  if coalesce(v_used, 0) >= v_limit then return false; end if;
  insert into public.ai_usage (user_id, day, kind, n) values (v_user, current_date, p_kind, 1)
    on conflict (user_id, day, kind) do update set n = public.ai_usage.n + 1;
  return true;
end;
$$;
revoke all on function public.take_ai_quota(uuid, text) from public, anon, authenticated;
grant execute on function public.take_ai_quota(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Uygulama hataları (çökme takibi). Kullanıcı okuyamaz; panelden bakılır.
-- Kişi başına günde en çok 50 kayıt, 90 gün saklanır.
-- ---------------------------------------------------------------------------
create table if not exists public.client_errors (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  message    text not null,
  stack      text,
  info       jsonb not null default '{}'::jsonb
);
alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;

create or replace function public.report_error(p_message text, p_stack text, p_info jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then return; end if;
  delete from public.client_errors where created_at < now() - interval '90 days';
  if (select count(*) from public.client_errors e
      where e.user_id = v_user and e.created_at > now() - interval '1 day') >= 50 then
    return;
  end if;
  insert into public.client_errors (user_id, message, stack, info)
  values (v_user, left(coalesce(p_message, ''), 500), left(p_stack, 4000),
          case when length(p_info::text) <= 1000 then p_info else '{}'::jsonb end);
end;
$$;
revoke all on function public.report_error(text, text, jsonb) from public, anon;
grant execute on function public.report_error(text, text, jsonb) to authenticated;
