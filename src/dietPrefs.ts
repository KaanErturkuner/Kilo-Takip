/**
 * Diyet tercih metninin Mini ile çözümlenmesi — istemci tarafı.
 *
 * Metin `mini-analyze` Edge Function'ına `kind: 'diet'` ile gider; anahtar
 * istemcide yoktur. Dönen her madde ÖNERİDİR: yalnızca bilinen bir kısıt
 * anahtarına ya da bilinen bir besin kimliğine eşlenenler alınır, geri
 * kalanı `match: null` olur ve hiçbir yerde kullanılmaz. Kullanıcı her
 * maddeyi ayrıca onaylar; onaylanmayan madde kaydedilmez.
 */

import type { Restriction } from './foods';
import { getLang, t } from './i18n';
import { functionErrorText, supabase } from './supabase';

export type PrefMatch = { type: 'restriction'; key: Restriction } | { type: 'food'; id: string };

export type PrefItem = {
  /** Listedeki sıra; onay durumunu tutar. */
  id: string;
  /** Kullanıcının metninde geçen ifade (en fazla 60 karakter). */
  source: string;
  /** Bilinen bir kısıt ya da besine eşleşti mi. Eşleşmeyen madde kaydedilmez. */
  match: PrefMatch | null;
};

/** Sunucuya bilinen kataloğun tamamı gönderilir; eşleşme yalnızca bu listeye göre olur. */
export type PrefCatalog = {
  restrictions: { key: Restriction; label: string }[];
  foods: { id: string; name: string }[];
};

const FUNCTION = 'mini-analyze';

/** Sunucu hatasını kullanıcıya gösterilecek metne çevirir. */
function friendly(error: unknown): Error {
  const raw = functionErrorText(error);
  if (raw.includes('503')) return new Error(t('common.notConfigured'));
  if (raw.includes('403')) return new Error(t('rev.ai.dailyLimit'));
  if (raw.includes('429')) return new Error(t('common.busy'));
  return new Error(t('common.offline'));
}

export async function analyzeDietPrefs(text: string, catalog: PrefCatalog): Promise<PrefItem[]> {
  const { data, error } = await supabase.functions.invoke<{ items?: unknown; error?: string }>(FUNCTION, {
    body: { kind: 'diet', text: text.slice(0, 500), lang: getLang(), catalog },
  });
  if (error) throw friendly(error);
  if (data?.error) throw new Error(t('common.error'));

  const raw = Array.isArray(data?.items) ? (data!.items as unknown[]) : [];
  const restrictionKeys = new Set<string>(catalog.restrictions.map((r) => r.key));
  const foodIds = new Set(catalog.foods.map((f) => f.id));

  const items: PrefItem[] = [];
  raw.slice(0, 12).forEach((entry, i) => {
    const x = (entry ?? {}) as Record<string, unknown>;
    const source = typeof x.source === 'string' ? x.source.trim().slice(0, 60) : '';
    if (!source) return;
    let match: PrefMatch | null = null;
    if (x.kind === 'restriction' && typeof x.key === 'string' && restrictionKeys.has(x.key)) {
      match = { type: 'restriction', key: x.key as Restriction };
    } else if (x.kind === 'food' && typeof x.key === 'string' && foodIds.has(x.key)) {
      match = { type: 'food', id: x.key };
    }
    items.push({ id: String(i), source, match });
  });
  return items;
}
