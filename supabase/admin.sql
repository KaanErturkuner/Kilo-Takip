-- Kilo Takip — yönetici paneli (admin/index.html)
-- schema.sql'den sonra çalıştırılır. Tekrar çalıştırmak güvenlidir.
--
-- Yetki yalnızca burada denetlenir: her admin_* işlevi önce assert_admin çağırır.
-- Yönetici eklemek için (panelden yapılamaz, bilerek):
--   insert into public.admins (user_id) values ('<kullanıcı kimliği>');
-- Kayıt içeriği yalnızca kişi uygulamada koç paylaşımını açtıysa (settings.coachShare)
-- admin_person ile döner; tahlil ve vücut ölçüsü hiç dönmez. Öbürlerinde yalnızca sayılar vardır.

create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
create table if not exists public.user_devices (
  user_id   uuid not null references auth.users (id) on delete cascade,
  device    text not null,
  platform  text not null,
  version   text not null default '',
  token     text unique,
  last_seen timestamptz not null default now(),
  primary key (user_id, device)
);
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  title      text not null,
  body       text not null,
  audience   text not null
);
create table if not exists public.message_recipients (
  message_id bigint not null references public.messages (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  read_at    timestamptz,
  primary key (message_id, user_id)
);
-- 'info' düz mesaj, 'share' koç paylaşımı isteği
alter table public.messages add column if not exists kind text not null default 'info';
-- Koçun gönderdiği program, haftalık diyet listesi (menu), hedefler ya da hatırlatmalar
create table if not exists public.coach_assignments (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  kind       text not null,
  payload    jsonb not null,
  note       text,
  status     text not null default 'pending',
  decided_at timestamptz
);
alter table public.coach_assignments drop constraint if exists coach_assignments_kind_check;
alter table public.coach_assignments add constraint coach_assignments_kind_check
  check (kind in ('program', 'menu', 'targets', 'reminders'));
-- 'blocked': uygulama, hedefi beslenme kurallarına uymadığı için geri çevirdi
alter table public.coach_assignments drop constraint if exists coach_assignments_status_check;
alter table public.coach_assignments add constraint coach_assignments_status_check
  check (status in ('pending', 'accepted', 'declined', 'replaced', 'blocked'));
alter table public.coach_assignments enable row level security;
revoke all on public.coach_assignments from anon, authenticated;
-- İstek ve hata kutusu. Görüntüler base64 olarak satırda durur: hesap silinince onlar da silinir.
create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  kind       text not null check (kind in ('request', 'bug', 'other')),
  body       text not null,
  images     jsonb not null default '[]'::jsonb,
  shots      smallint not null default 0,
  size       integer not null default 0,
  info       jsonb not null default '{}'::jsonb,
  done       boolean not null default false
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
create index if not exists feedback_user on public.feedback (user_id, created_at);
create index if not exists message_recipients_user on public.message_recipients (user_id) where read_at is null;
-- Expo'ya giden her istek (en çok 100 adres) ve sonucu
create table if not exists public.push_batches (
  id         bigint generated always as identity primary key,
  message_id bigint not null references public.messages (id) on delete cascade,
  created_at timestamptz not null default now(),
  tokens     text[] not null, -- sonuç gelince ya da bir gün sonra boşaltılır
  n          int not null,
  req        bigint not null,
  tickets    jsonb,
  rreq       bigint,
  receipts   jsonb,
  error      text
);

alter table public.admins             enable row level security;
alter table public.user_devices       enable row level security;
alter table public.messages           enable row level security;
alter table public.message_recipients enable row level security;
alter table public.push_batches       enable row level security;
revoke all on public.admins, public.user_devices, public.messages, public.message_recipients, public.push_batches
  from anon, authenticated;

-- ------------------------------------------------------------ uygulama tarafı

create or replace function public.register_device(p_device text, p_platform text, p_version text, p_token text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user  uuid := auth.uid();
  v_token text := case when p_token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{10,100}\]$' then p_token end;
begin
  if v_user is null or length(coalesce(p_device, '')) not between 8 and 80
     or p_platform is null or p_platform not in ('ios', 'android', 'web') then
    return;
  end if;
  -- Telefon başka hesaba geçtiyse adres yeni hesabındır
  if v_token is not null then
    delete from public.user_devices d where d.token = v_token and (d.user_id, d.device) <> (v_user, p_device);
  end if;
  insert into public.user_devices (user_id, device, platform, version, token)
  values (v_user, p_device, p_platform, left(coalesce(p_version, ''), 40), v_token)
  on conflict (user_id, device) do update
    set platform = excluded.platform, version = excluded.version, token = excluded.token, last_seen = now();
  -- Kişi başına en yeni 10 cihaz tutulur
  delete from public.user_devices d where d.user_id = v_user and d.device not in (
    select x.device from public.user_devices x where x.user_id = v_user order by x.last_seen desc limit 10);
end; $$;

create or replace function public.forget_device(p_device text)
returns void language sql security definer set search_path = '' as $$
  delete from public.user_devices d where d.user_id = auth.uid() and d.device = p_device;
$$;

drop function if exists public.my_messages();
create function public.my_messages()
returns table (id bigint, title text, body text, kind text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.title, m.body, m.kind
  from public.message_recipients r join public.messages m on m.id = r.message_id
  where r.user_id = auth.uid() and r.read_at is null and m.created_at > now() - interval '30 days'
    -- Tekrar gönderilen mesajın eski kopyası ayrıca gösterilmez
    and not exists (select 1 from public.message_recipients r2 join public.messages m2 on m2.id = r2.message_id
                    where r2.user_id = r.user_id and m2.id > m.id and m2.title = m.title and m2.body = m.body)
  order by m.id limit 5;
$$;

create or replace function public.read_message(p_id bigint)
returns void language sql security definer set search_path = '' as $$
  update public.message_recipients r set read_at = now()
  where r.user_id = auth.uid() and r.message_id = p_id and r.read_at is null;
$$;

create or replace function public.shares_with_coach(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select a.data -> 'settings' -> 'coachShare' = 'true'::jsonb from public.app_data a where a.user_id = p_user), false);
$$;

create or replace function public.my_assignments()
returns table (id bigint, kind text, payload jsonb, note text)
language sql stable security definer set search_path = '' as $$
  select a.id, a.kind, a.payload, a.note from public.coach_assignments a
  where a.user_id = auth.uid() and a.status = 'pending' order by a.id limit 8;
$$;

drop function if exists public.answer_assignment(bigint, boolean);
create or replace function public.answer_assignment(p_id bigint, p_accept boolean, p_blocked boolean default false)
returns void language sql security definer set search_path = '' as $$
  update public.coach_assignments a set status = case when p_accept then 'accepted' when p_blocked then 'blocked' else 'declined' end, decided_at = now()
  where a.id = p_id and a.user_id = auth.uid() and a.status = 'pending';
$$;

-- Kişi başına günde en çok 10 bildirim, 90 gün saklanır; en çok 3 görüntü, her biri yaklaşık 2,2 MB.
-- Görüntüler kişi başına 20, toplamda 150 MB'ı aşamaz: veritabanı dolarsa herkesin eşitlemesi durur
create or replace function public.send_feedback(p_kind text, p_body text, p_images jsonb default '[]', p_info jsonb default '{}')
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_body text := btrim(coalesce(p_body, ''));
  v_images jsonb := coalesce(p_images, '[]');
  v_size integer;
begin
  if v_user is null then raise exception 'oturum yok'; end if;
  if length(v_body) not between 1 and 2000 then raise exception 'metin'; end if;
  if jsonb_typeof(v_images) <> 'array' then raise exception 'görüntü'; end if;
  if jsonb_array_length(v_images) > 3 or exists (
    select 1 from jsonb_array_elements(v_images) i
    where coalesce(i ->> 'mime', '') not in ('image/jpeg', 'image/png', 'image/webp', 'image/gif')
       or length(coalesce(i ->> 'data', '')) not between 1 and 3000000
       or i ->> 'data' !~ '^[A-Za-z0-9+/]+=*$') then
    raise exception 'görüntü';
  end if;
  -- Eşzamanlı istekler sınırları aşamasın
  perform pg_advisory_xact_lock(hashtext('feedback'));
  if (select count(*) from public.feedback f where f.user_id = v_user and f.created_at > now() - interval '1 day') >= 10 then
    raise exception 'limit';
  end if;
  select coalesce(sum(length(i ->> 'data')), 0) into v_size from jsonb_array_elements(v_images) i;
  if v_size > 0 and ((select coalesce(sum(f.size), 0) from public.feedback f) + v_size > 150000000
      or (select coalesce(sum(f.size), 0) from public.feedback f where f.user_id = v_user) + v_size > 20000000) then
    raise exception 'dolu';
  end if;
  insert into public.feedback (user_id, kind, body, shots, size, images, info)
  values (v_user, p_kind, v_body, jsonb_array_length(v_images), v_size,
          (select coalesce(jsonb_agg(jsonb_build_object('mime', i -> 'mime', 'data', i -> 'data')), '[]') from jsonb_array_elements(v_images) i),
          case when length(p_info::text) <= 1000 then p_info else '{}'::jsonb end);
end; $$;

-- ------------------------------------------------------------ panel tarafı

create or replace function public.assert_admin()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.admins a where a.user_id = auth.uid()) then
    raise exception 'yetki yok' using errcode = '42501';
  end if;
end; $$;

-- Her hesabın son görülmesi: açılış kaydı, eşitleme ya da giriş (hangisi yeniyse)
create or replace view public.admin_activity as
  select u.id as user_id,
         greatest(u.created_at, u.last_sign_in_at, a.updated_at,
                  (select max(d.last_seen) from public.user_devices d where d.user_id = u.id)) as seen,
         coalesce(u.banned_until > now(), false) as banned
  from auth.users u left join public.app_data a on a.user_id = u.id;
revoke all on public.admin_activity from public, anon, authenticated;

create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return jsonb_build_object(
    'users',    (select count(*) from auth.users),
    'new7',     (select count(*) from auth.users u where u.created_at > now() - interval '7 days'),
    'active1',  (select count(*) from public.admin_activity a where a.seen > now() - interval '1 day'),
    'active7',  (select count(*) from public.admin_activity a where a.seen > now() - interval '7 days'),
    'active30', (select count(*) from public.admin_activity a where a.seen > now() - interval '30 days'),
    'pushUsers',(select count(distinct d.user_id) from public.user_devices d where d.token is not null),
    'ai',       (select coalesce(jsonb_object_agg(x.kind, x.n), '{}') from
                  (select u.kind, sum(u.n) n from public.ai_usage u where u.day = current_date group by u.kind) x),
    'errors1',  (select count(*) from public.client_errors e where e.created_at > now() - interval '1 day'),
    'feedback', (select count(*) from public.feedback f where not f.done),
    'days',     (select jsonb_agg(jsonb_build_object(
                    'day', d::date,
                    'signups', (select count(*) from auth.users u where u.created_at::date = d::date),
                    'ai', (select coalesce(sum(u.n), 0) from public.ai_usage u where u.day = d::date)) order by d)
                  from generate_series(current_date - 29, current_date, interval '1 day') d)
  );
end; $$;

create or replace function public.admin_users()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.seen desc), '[]') from (
    select u.id, u.email, left(u.raw_user_meta_data ->> 'name', 80) as name, u.created_at, u.email_confirmed_at is not null as confirmed,
           a.seen, a.banned,
           exists (select 1 from public.admins x where x.user_id = u.id) as admin,
           exists (select 1 from public.ai_blocked b where b.user_id = u.id) as ai_blocked,
           public.shares_with_coach(u.id) as shares,
           (select coalesce(jsonb_agg(jsonb_build_object('platform', d.platform, 'version', d.version,
                     'push', d.token is not null, 'seen', d.last_seen) order by d.last_seen desc), '[]')
              from public.user_devices d where d.user_id = u.id) as devices,
           (select coalesce(sum(n.n), 0) from public.ai_usage n where n.user_id = u.id and n.day = current_date) as ai1,
           (select coalesce(sum(n.n), 0) from public.ai_usage n where n.user_id = u.id and n.day > current_date - 30) as ai30,
           (select count(*) from public.client_errors e where e.user_id = u.id) as errors,
           -- Yalnızca kayıt sayıları; içerik dönmez
           (select coalesce(jsonb_object_agg(k.f, case when jsonb_typeof(p.data -> k.f) = 'array'
                     then jsonb_array_length(p.data -> k.f) else 0 end), '{}')
              from public.app_data p, unnest(array['weights','dietLogs','gymSessions','water','measures','recipes']) k(f)
              where p.user_id = u.id) as counts
    from auth.users u join public.admin_activity a on a.user_id = u.id
    order by a.seen desc limit 1000) t);
end; $$;

-- Koç paylaşımı açık kişinin ayrıntısı
create or replace function public.admin_person(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  d jsonb;
  -- Bozuk kayıtta dizi olmayan alan boş sayılır
  v_weights jsonb; v_diet jsonb; v_gym jsonb;
begin
  perform public.assert_admin();
  if not public.shares_with_coach(p_user) then raise exception 'Bu kişi koç paylaşımını açmamış'; end if;
  select a.data into d from public.app_data a where a.user_id = p_user;
  v_weights := case when jsonb_typeof(d -> 'weights') = 'array' then d -> 'weights' else '[]' end;
  v_diet    := case when jsonb_typeof(d -> 'dietLogs') = 'array' then d -> 'dietLogs' else '[]' end;
  v_gym     := case when jsonb_typeof(d -> 'gymSessions') = 'array' then d -> 'gymSessions' else '[]' end;
  return jsonb_build_object(
    'profile', (select coalesce(jsonb_object_agg(s.key, s.value), '{}') from jsonb_each(d -> 'settings') s where s.key in
       ('goal','pace','targetWeight','heightCm','age','sex','activity','weeklySportGoal','waterGoalMl')),
    'targets', d -> 'plan' -> 'targets',
    'program', d -> 'plan' -> 'program',
    'menu',    d -> 'settings' -> 'weekMenu',
    'reminders', d -> 'settings' -> 'reminders',
    'push',    exists (select 1 from public.user_devices v where v.user_id = p_user and v.token is not null),
    'weights', (select coalesce(jsonb_agg(jsonb_build_object('date', w.date, 'kg', w.kg) order by w.date), '[]')
                from (select x ->> 'date' as date, x -> 'kg' as kg from jsonb_array_elements(v_weights) x order by 1 desc limit 120) w),
    'diet',    (select coalesce(jsonb_agg(jsonb_build_object('date', w.date, 'items', w.items) order by w.date desc), '[]')
                from (select x ->> 'date' as date, (select coalesce(jsonb_agg(i), '[]')
                         from jsonb_path_query(x, 'lax $.meals[*].items[*]') i) as items
                      from jsonb_array_elements(v_diet) x order by 1 desc limit 14) w),
    'gym',     (select coalesce(jsonb_agg(jsonb_build_object('date', w.date, 'day', w.day, 'sets', w.sets) order by w.date desc), '[]')
                from (select x ->> 'date' as date, x ->> 'programDay' as day, (select coalesce(jsonb_agg(jsonb_build_object(
                         'exercise', i -> 'exercise', 'weight', i -> 'weight', 'reps', i -> 'reps')), '[]')
                         from jsonb_path_query(x, 'lax $.sets[*]') i) as sets
                      from jsonb_array_elements(v_gym) x order by 1 desc limit 15) w),
    'assigned',(select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'created_at', a.created_at, 'status', a.status,
                         'decided_at', a.decided_at) order by a.id desc), '[]')
                from (select * from public.coach_assignments c where c.user_id = p_user order by c.id desc limit 10) a));
end; $$;

create or replace function public.admin_errors()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.last desc), '[]') from (
    select e.message, count(*) n, count(distinct e.user_id) people, max(e.created_at) as last,
           (array_agg(e.stack order by e.id desc))[1] as stack, (array_agg(e.info order by e.id desc))[1] as info
    from public.client_errors e group by e.message order by max(e.created_at) desc limit 100) t);
end; $$;

-- Görüntüler büyük: listede yalnızca sayısı döner, admin_feedback_images ile tek tek açılır
create or replace function public.admin_feedback()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.done, t.id desc), '[]') from (
    select f.id, f.user_id, u.email, left(u.raw_user_meta_data ->> 'name', 80) as name, f.created_at, f.kind, f.body, f.info, f.done,
           f.shots as images
    from public.feedback f join auth.users u on u.id = f.user_id order by f.done, f.id desc limit 300) t);
end; $$;

create or replace function public.admin_feedback_images(p_id bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select f.images from public.feedback f where f.id = p_id);
end; $$;

create or replace function public.admin_feedback_done(p_id bigint, p_done boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  update public.feedback f set done = p_done where f.id = p_id;
end; $$;

create or replace function public.admin_set_ai(p_user uuid, p_blocked boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if p_blocked then
    insert into public.ai_blocked (user_id) values (p_user) on conflict do nothing;
  else
    delete from public.ai_blocked b where b.user_id = p_user;
  end if;
end; $$;

-- Askıya alma: yeni giriş ve oturum yenileme durur; açık oturum en geç bir saatte düşer
create or replace function public.admin_set_ban(p_user uuid, p_banned boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if p_banned and exists (select 1 from public.admins a where a.user_id = p_user) then
    raise exception 'Yönetici askıya alınamaz';
  end if;
  update auth.users u set banned_until = case when p_banned then now() + interval '100 years' end where u.id = p_user;
end; $$;

drop function if exists public.admin_recipients(text, uuid);
create or replace function public.admin_recipients(p_audience text, p_user uuid, p_users uuid[])
returns setof uuid language sql stable security definer set search_path = '' as $$
  select a.user_id from public.admin_activity a
  where not a.banned and case p_audience
    when 'all'       then true
    when 'active7'   then a.seen >  now() - interval '7 days'
    when 'inactive7' then a.seen <= now() - interval '7 days'
    when 'user'      then a.user_id = p_user or a.user_id = any(p_users)
    else false end;
$$;

drop function if exists public.admin_audience(text, uuid);
create or replace function public.admin_audience(p_audience text, p_user uuid default null, p_users uuid[] default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select jsonb_build_object('people', count(*), 'push', count(*) filter (where exists
      (select 1 from public.user_devices d where d.user_id = r and d.token is not null)))
    from public.admin_recipients(p_audience, p_user, p_users) r);
end; $$;

drop function if exists public.admin_send(text, text, text, uuid);
drop function if exists public.admin_send(text, text, text, uuid, text);
create or replace function public.admin_send(p_title text, p_body text, p_audience text, p_user uuid default null, p_kind text default 'info',
  p_users uuid[] default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_id    bigint;
  v_title text := btrim(coalesce(p_title, ''));
  v_body  text := btrim(coalesce(p_body, ''));
  v_batch text[];
begin
  perform public.assert_admin();
  if length(v_title) not between 1 and 80 or length(v_body) not between 1 and 500 then
    raise exception 'Başlık 1–80, metin 1–500 karakter olmalı';
  end if;
  insert into public.messages (title, body, audience, kind)
    values (v_title, v_body, p_audience, case when p_kind = 'share' then 'share' else 'info' end) returning id into v_id;
  insert into public.message_recipients (message_id, user_id) select v_id, r from public.admin_recipients(p_audience, p_user, p_users) r;
  if not found then raise exception 'Bu seçime uyan kullanıcı yok'; end if;

  for v_batch in
    select array_agg(t.token) from (
      select d.token, (row_number() over (order by d.token) - 1) / 100 as grp
      from public.user_devices d join public.message_recipients r on r.user_id = d.user_id and r.message_id = v_id
      where d.token is not null) t
    group by t.grp
  loop
    insert into public.push_batches (message_id, tokens, n, req) values (v_id, v_batch, cardinality(v_batch), net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := (select jsonb_agg(jsonb_build_object('to', x.token, 'title', v_title, 'body', v_body, 'sound', 'default', 'priority', 'high',
                 'channelId', 'kilo-takip', 'data', jsonb_build_object('message', v_id)) order by x.i)
               from unnest(v_batch) with ordinality x(token, i)),
      timeout_milliseconds := 20000));
  end loop;
  return v_id;
end; $$;

-- Program, diyet listesi, hedef ya da hatırlatma ayarı gönderir; kişi uygulamada onaylayınca geçerli olur
create or replace function public.admin_assign(p_user uuid, p_kind text, p_payload jsonb, p_note text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  perform public.assert_admin();
  if not public.shares_with_coach(p_user) then raise exception 'Bu kişi koç paylaşımını açmamış'; end if;
  if p_payload is null or length(p_payload::text) > 200000 then raise exception 'İçerik boş ya da çok uzun'; end if;
  -- Aynı türde yanıtlanmamış eski gönderinin yerine geçer
  update public.coach_assignments a set status = 'replaced', decided_at = now()
    where a.user_id = p_user and a.kind = p_kind and a.status = 'pending';
  insert into public.coach_assignments (user_id, kind, payload, note)
    values (p_user, p_kind, p_payload, nullif(left(btrim(coalesce(p_note, '')), 300), '')) returning id into v_id;
  perform public.admin_send(case p_kind when 'program' then 'Yeni antrenman programın var' when 'menu' then 'Yeni diyet listen var'
      when 'targets' then 'Yeni hedeflerin var' else 'Yeni hatırlatma önerisi' end,
    'İncelemek ve uygulamak için uygulamayı aç.', 'user', p_user);
  return v_id;
end; $$;

-- Expo'nun yanıtlarını okur: önce kabul (bilet), sonra Apple/Google'a teslim (makbuz)
create or replace function public.settle_pushes()
returns void language plpgsql security definer set search_path = '' as $$
declare
  b     record;
  v     record;
  v_ids jsonb;
begin
  for b in select * from public.push_batches p
           where p.receipts is null and p.error is null and p.created_at > now() - interval '1 day' for update loop
    begin
      if b.tickets is null then
        select r.status_code, r.content, r.error_msg into v from net._http_response r where r.id = b.req;
        if not found then continue; end if;
        if v.status_code is distinct from 200 then
          update public.push_batches p set error = left(coalesce(v.error_msg, v.content, 'yanıt yok'), 300) where p.id = b.id;
          continue;
        end if;
        b.tickets := v.content::jsonb -> 'data';
        update public.push_batches p set tickets = b.tickets where p.id = b.id;
        -- Uygulamayı silmiş telefonların adresi temizlenir (biletler adreslerle aynı sırada)
        delete from public.user_devices d using jsonb_array_elements(b.tickets) with ordinality x(t, i)
          where x.t -> 'details' ->> 'error' = 'DeviceNotRegistered' and d.token = b.tokens[x.i::int];
      end if;

      select jsonb_agg(x.t ->> 'id') into v_ids from jsonb_array_elements(b.tickets) x(t) where x.t ? 'id';
      if v_ids is null then
        update public.push_batches p set receipts = '{}' where p.id = b.id;
        continue;
      end if;
      if b.rreq is not null then
        select r.status_code, r.content into v from net._http_response r where r.id = b.rreq;
        if not found then continue; end if;
        if v.status_code = 200 and (select count(*) from jsonb_object_keys(v.content::jsonb -> 'data')) >= jsonb_array_length(v_ids) then
          update public.push_batches p set receipts = v.content::jsonb -> 'data' where p.id = b.id;
          delete from public.user_devices d using jsonb_array_elements(b.tickets) with ordinality x(t, i)
            where v.content::jsonb -> 'data' -> (x.t ->> 'id') -> 'details' ->> 'error' = 'DeviceNotRegistered'
              and d.token = b.tokens[x.i::int];
          continue;
        end if;
      end if;
      update public.push_batches p set rreq = net.http_post(
        url := 'https://exp.host/--/api/v2/push/getReceipts',
        body := jsonb_build_object('ids', v_ids), timeout_milliseconds := 20000) where p.id = b.id;
    exception when others then
      update public.push_batches p set error = left(sqlerrm, 300) where p.id = b.id;
    end;
  end loop;
  -- Saklama: adresler iş bitince, kişiye özel mesaj hesap silinince, hepsi 180 günde silinir
  update public.push_batches p set tokens = '{}'
    where cardinality(p.tokens) > 0 and (p.receipts is not null or p.error is not null or p.created_at < now() - interval '1 day');
  delete from public.messages m where m.created_at < now() - interval '180 days'
    or (m.audience = 'user' and not exists (select 1 from public.message_recipients r where r.message_id = m.id));
end; $$;

-- Bir bildirimin alıcıları: önce okuyanlar (son okuyan üstte), sonra okumayanlar
create or replace function public.admin_message_people(p_id bigint)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('email', u.email, 'name', left(u.raw_user_meta_data ->> 'name', 80), 'read_at', r.read_at)
                                    order by r.read_at desc nulls last, u.email), '[]')
          from public.message_recipients r join auth.users u on u.id = r.user_id where r.message_id = p_id);
end; $$;

-- Metni yerinde değiştirir: henüz okumamış olanlar yeni metni görür, telefona düşmüş bildirim değişmez
create or replace function public.admin_edit_message(p_id bigint, p_title text, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_title text := btrim(coalesce(p_title, ''));
  v_body  text := btrim(coalesce(p_body, ''));
begin
  perform public.assert_admin();
  if length(v_title) not between 1 and 80 or length(v_body) not between 1 and 500 then
    raise exception 'Başlık 1–80, metin 1–500 karakter olmalı';
  end if;
  update public.messages m set title = v_title, body = v_body where m.id = p_id;
  if not found then raise exception 'Bildirim bulunamadı'; end if;
end; $$;

create or replace function public.admin_messages()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  perform public.settle_pushes();
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.id desc), '[]') from (
    select m.id, m.created_at, m.title, m.body, m.audience, m.kind,
           case when m.audience = 'user' then (
             select jsonb_agg(jsonb_build_object('id', u.id, 'label', coalesce(nullif(left(u.raw_user_meta_data ->> 'name', 80), ''), u.email)))
             from public.message_recipients r join auth.users u on u.id = r.user_id where r.message_id = m.id) end as users,
           (select count(*) from public.message_recipients r where r.message_id = m.id) as people,
           (select count(*) from public.message_recipients r where r.message_id = m.id and r.read_at is not null) as read,
           (select coalesce(sum(p.n), 0) from public.push_batches p where p.message_id = m.id) as push,
           (select count(*) from public.push_batches p, jsonb_each(p.receipts) x
              where p.message_id = m.id and x.value ->> 'status' = 'ok') as delivered,
           (select coalesce(jsonb_agg(distinct f.why), '[]') from (
              select p.error as why from public.push_batches p where p.message_id = m.id and p.error is not null
              union all
              select coalesce(x.t -> 'details' ->> 'error', x.t ->> 'message') from public.push_batches p, jsonb_array_elements(p.tickets) x(t)
                where p.message_id = m.id and x.t ->> 'status' = 'error'
              union all
              select coalesce(x.value -> 'details' ->> 'error', x.value ->> 'message') from public.push_batches p, jsonb_each(p.receipts) x
                where p.message_id = m.id and x.value ->> 'status' = 'error') f) as problems
    from public.messages m order by m.id desc limit 50) t);
end; $$;

-- ------------------------------------------------------------ yetkiler
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace
           and (p.proname like 'admin\_%' or p.proname in
                ('assert_admin','settle_pushes','shares_with_coach','my_assignments','answer_assignment','register_device','forget_device','my_messages','read_message','send_feedback')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function
  public.register_device(text, text, text, text), public.forget_device(text), public.my_messages(), public.my_assignments(), public.answer_assignment(bigint, boolean, boolean), public.read_message(bigint),
  public.send_feedback(text, text, jsonb, jsonb), public.admin_feedback(), public.admin_feedback_images(bigint), public.admin_feedback_done(bigint, boolean),
  public.admin_overview(), public.admin_users(), public.admin_errors(), public.admin_messages(), public.admin_edit_message(bigint, text, text), public.admin_message_people(bigint),
  public.admin_set_ai(uuid, boolean), public.admin_set_ban(uuid, boolean),
  public.admin_audience(text, uuid, uuid[]), public.admin_send(text, text, text, uuid, text, uuid[]),
  public.admin_person(uuid), public.admin_assign(uuid, text, jsonb, text)
  to authenticated;

-- Panel açılmasa da teslim sonuçları okunur ve eski adresler temizlenir
select cron.schedule('settle-pushes', '*/15 * * * *', 'select public.settle_pushes()');
-- Gizlilik metnindeki söz: bildirimler 90 gün sonra silinir
select cron.schedule('purge-feedback', '20 3 * * *', $$delete from public.feedback where created_at < now() - interval '90 days'$$);
