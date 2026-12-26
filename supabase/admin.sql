-- Kilo Takip — yönetici paneli (admin/index.html)
-- schema.sql'den sonra çalıştırılır. Tekrar çalıştırmak güvenlidir.
--
-- Yetki yalnızca burada denetlenir: her admin_* işlevi önce assert_admin çağırır.
-- Yönetici eklemek için (panelden yapılamaz, bilerek):
--   insert into public.admins (user_id) values ('<kullanıcı kimliği>');
-- Kilo, öğün, tahlil gibi kayıtların içeriği hiçbir işlevden dönmez; yalnızca sayıları döner.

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

create or replace function public.my_messages()
returns table (id bigint, title text, body text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.title, m.body
  from public.message_recipients r join public.messages m on m.id = r.message_id
  where r.user_id = auth.uid() and r.read_at is null and m.created_at > now() - interval '30 days'
  order by m.id limit 5;
$$;

create or replace function public.read_message(p_id bigint)
returns void language sql security definer set search_path = '' as $$
  update public.message_recipients r set read_at = now()
  where r.user_id = auth.uid() and r.message_id = p_id and r.read_at is null;
$$;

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

create or replace function public.admin_errors()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.last desc), '[]') from (
    select e.message, count(*) n, count(distinct e.user_id) people, max(e.created_at) as last,
           (array_agg(e.stack order by e.id desc))[1] as stack, (array_agg(e.info order by e.id desc))[1] as info
    from public.client_errors e group by e.message order by max(e.created_at) desc limit 100) t);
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

create or replace function public.admin_recipients(p_audience text, p_user uuid)
returns setof uuid language sql stable security definer set search_path = '' as $$
  select a.user_id from public.admin_activity a
  where not a.banned and case p_audience
    when 'all'       then true
    when 'active7'   then a.seen >  now() - interval '7 days'
    when 'inactive7' then a.seen <= now() - interval '7 days'
    when 'user'      then a.user_id = p_user
    else false end;
$$;

create or replace function public.admin_audience(p_audience text, p_user uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return (select jsonb_build_object('people', count(*), 'push', count(*) filter (where exists
      (select 1 from public.user_devices d where d.user_id = r and d.token is not null)))
    from public.admin_recipients(p_audience, p_user) r);
end; $$;

create or replace function public.admin_send(p_title text, p_body text, p_audience text, p_user uuid default null)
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
  insert into public.messages (title, body, audience) values (v_title, v_body, p_audience) returning id into v_id;
  insert into public.message_recipients (message_id, user_id) select v_id, r from public.admin_recipients(p_audience, p_user) r;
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

create or replace function public.admin_messages()
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  perform public.settle_pushes();
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.id desc), '[]') from (
    select m.id, m.created_at, m.title, m.body, m.audience,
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
                ('assert_admin','settle_pushes','register_device','forget_device','my_messages','read_message')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function
  public.register_device(text, text, text, text), public.forget_device(text), public.my_messages(), public.read_message(bigint),
  public.admin_overview(), public.admin_users(), public.admin_errors(), public.admin_messages(),
  public.admin_set_ai(uuid, boolean), public.admin_set_ban(uuid, boolean),
  public.admin_audience(text, uuid), public.admin_send(text, text, text, uuid)
  to authenticated;

-- Panel açılmasa da teslim sonuçları okunur ve eski adresler temizlenir
select cron.schedule('settle-pushes', '*/15 * * * *', 'select public.settle_pushes()');
