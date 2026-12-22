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
