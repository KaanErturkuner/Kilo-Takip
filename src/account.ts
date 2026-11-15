/**
 * Hesap silme — istemci tarafı.
 *
 * Silmenin kendisi `delete-account` Edge Function'ında yapılır: kullanıcıyı
 * silmek yönetici yetkisi ister ve o yetki uygulamaya konmaz. Burada yalnızca
 * istek atılır, başarılıysa telefondaki kopya da temizlenir.
 */

import { t } from './i18n';
import { deleteAllLabFiles } from './labs';
import { wipe } from './storage';
import { supabase } from './supabase';

/** Kullanıcının uygulama dilinde harfi harfine yazması gereken cümle. */
export function confirmPhrase(): string {
  return t('account.phrase');
}

/**
 * Yazılan cümle onay cümlesiyle aynı mı. Baştaki ve sondaki boşluk
 * (klavyenin otomatik eklediği) sayılmaz; harfler, büyük-küçük harf ve
 * noktalama birebir aynı olmalı.
 */
export function phraseMatches(typed: string): boolean {
  return typed.trim() === confirmPhrase();
}

/** Başarılıysa null, değilse kullanıcıya gösterilecek hata metni döner. */
export async function deleteAccount(password: string): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>(
    'delete-account',
    { body: { password } }
  );

  if (error) {
    const raw = String((error as { message?: string }).message ?? error);
    // Supabase hatayı HTTP durumuyla sarmalıyor; gövdeyi okuyamadığımız durumlar için metne bakılır.
    let code = '';
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') code = ((await ctx.json()) as { error?: string })?.error ?? '';
    } catch {
      // gövde okunamadı
    }
    if (code === 'wrong_password' || raw.includes('403')) return t('account.wrongPassword');
    if (code === 'not_configured' || raw.includes('503') || raw.includes('404')) return t('common.notConfigured');
    if (raw.includes('401')) return t('account.sessionExpired');
    return t('account.failed');
  }
  if (!data?.ok) return t('account.failed');

  // Hesap sunucuda silindi: telefondaki her şey de gider.
  deleteAllLabFiles();
  await wipe();
  // Hesap artık yok; sunucuya çıkış isteği atmadan yalnızca yerel oturumu kapat.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  return null;
}
