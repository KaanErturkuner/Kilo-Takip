/**
 * Hesap silme — Supabase Edge Function (Deno).
 *
 * Neden sunucuda: Bir kullanıcıyı `auth.users` tablosundan silmek yönetici
 * yetkisi ister. O yetkinin anahtarı (servis rolü) uygulamaya hiçbir koşulda
 * konamaz. Supabase bu anahtarı Edge Function ortamına kendisi koyar
 * (`SUPABASE_SERVICE_ROLE_KEY`); depoda, istemcide ya da logda yer almaz.
 *
 * Akış:
 *   1. İstekteki oturum jetonundan kullanıcı bulunur (`verify_jwt` açık).
 *   2. Gönderilen şifre, kullanıcının e-postasıyla yeniden doğrulanır —
 *      açık kalmış bir telefondan başkası hesabı silemesin.
 *   3. Kullanıcının bulut verisi (`app_data`) ve hesabı silinir.
 *
 * Onay cümlesi ("Hesabımın silinmesini onaylıyorum") istemcide denetlenir;
 * asıl güvenlik şifre doğrulamasıdır.
 *
 * Dağıtım (kilo-takip klasöründen):
 *   supabase functions deploy delete-account
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json(405, { error: 'method' });

  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return json(503, { error: 'not_configured' });

  const auth = req.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return json(401, { error: 'no_session' });

  let body: { password?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_json' });
  }
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) return json(400, { error: 'no_password' });

  // 1. Oturumun sahibi
  const asUser = createClient(url, anon, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await asUser.auth.getUser();
  const user = userData?.user;
  if (userError || !user?.email) return json(401, { error: 'no_session' });

  // 2. Şifre yeniden doğrulanır (yeni ve bağımsız bir istemciyle)
  const checker = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: pwError } = await checker.auth.signInWithPassword({ email: user.email, password });
  if (pwError) return json(403, { error: 'wrong_password' });
  await checker.auth.signOut().catch(() => {});

  // 3. Veri ve hesap silinir
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: dataError } = await admin.from('app_data').delete().eq('user_id', user.id);
  if (dataError) return json(500, { error: 'data_delete_failed' });

  const { error: delError } = await admin.auth.admin.deleteUser(user.id);
  if (delError) return json(500, { error: 'user_delete_failed' });

  return json(200, { ok: true });
});
