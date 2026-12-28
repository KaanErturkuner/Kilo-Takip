/**
 * İstek ve hata bildirimi. Metin ve isteğe bağlı ekran görüntüleri yöneticiye
 * gider (`send_feedback`, supabase/admin.sql); başka kayıt eklenmez.
 */
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';
import { pickImages } from './foodPhoto';
import { t } from './i18n';
import { supabase } from './supabase';

export type FeedbackKind = 'request' | 'bug' | 'other';
export const FEEDBACK_KINDS: FeedbackKind[] = ['request', 'bug', 'other'];

export type Shot = { base64: string; mime: string };

/** Sunucudaki sınırlarla aynı (admin.sql → send_feedback). */
export const MAX_SHOTS = 3;
export const MAX_TEXT = 2000;
/** Görüntü başına base64 uzunluğu (yaklaşık 2,2 MB). */
const MAX_SHOT_CHARS = 3_000_000;

export async function pickShots(room: number): Promise<Shot[]> {
  const shots = await pickImages(room);
  if (shots.some((x) => x.base64.length > MAX_SHOT_CHARS)) throw new Error(t('diet.photo.err.tooLarge'));
  return shots;
}

export async function sendFeedback(kind: FeedbackKind, text: string, shots: Shot[]): Promise<void> {
  const { error } = await supabase.rpc('send_feedback', {
    p_kind: kind,
    p_body: text.trim(),
    p_images: shots.map((x) => ({ mime: x.mime, data: x.base64 })),
    p_info: {
      os: Platform.OS,
      osVersion: String(Platform.Version ?? ''),
      runtime: Updates.runtimeVersion ?? null,
      update: Updates.updateId ?? null,
    },
  });
  if (error) throw new Error(t(error.message === 'limit' ? 'rev.fb.limit' : error.message === 'dolu' ? 'rev.fb.full' : 'rev.fb.failed'));
}
