import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { aliasesOf } from './foodAliases';
import { FoodDef, visibleFoods } from './foods';
import { foldCore } from './search';
import { getLang, t } from './i18n';
import { functionErrorText, supabase } from './supabase';

/** Fotoğraftan çıkan tek besin. `amount` ve `unit` modelin tahmini miktarı. */
export type PhotoFood = {
  name: string;
  amount: number;
  unit: 'g' | 'ml' | 'adet';
  kcal: number;
  p: number;
  c: number;
  f: number;
};

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
/** Sunucu sınırının biraz altı: base64 büyütmesinden sonra da sığsın. */
const MAX_BYTES = 4_400_000;

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Baytları base64'e çevirir. Parçalar dizi olarak birleşir: büyük fotoğrafta hızlıdır. */
export function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    const n = (a << 16) | (b << 8) | c;
    parts.push(
      ALPHA[(n >> 18) & 63],
      ALPHA[(n >> 12) & 63],
      i + 1 < bytes.length ? ALPHA[(n >> 6) & 63] : '=',
      i + 2 < bytes.length ? ALPHA[n & 63] : '='
    );
  }
  return parts.join('');
}

/** Dosya okunup kontrol edilir: biçim ve boyut. Hatalı dosyada açıklayıcı hata atar. */
async function readAsset(uri: string, rawMime: string): Promise<{ base64: string; mime: string }> {
  const mime = rawMime.toLowerCase();
  if (!ALLOWED.includes(mime)) {
    throw new Error(t('diet.photo.err.format'));
  }
  // Web'de seçilen dosya blob/data adresidir
  const buf = Platform.OS === 'web' ? await (await fetch(uri)).arrayBuffer() : await new File(uri).arrayBuffer();
  if (buf.byteLength > MAX_BYTES) {
    throw new Error(t('diet.photo.err.tooLarge'));
  }
  return { base64: toBase64(new Uint8Array(buf)), mime };
}

/**
 * Seçilen görsel. Telefonda paket base64'ü küçültülmüş JPEG olarak verir; dosyanın
 * kendisi iPhone'da HEIC ya da sıkıştırılmamış PNG kalabildiği için okunmaz.
 */
async function readPicked(a: { uri: string; mimeType?: string; base64?: string | null }) {
  if (!a.base64?.startsWith('/9j/')) return readAsset(a.uri, a.mimeType ?? 'image/jpeg');
  if (a.base64.length * 0.75 > MAX_BYTES) throw new Error(t('diet.photo.err.tooLarge'));
  return { base64: a.base64, mime: 'image/jpeg' };
}

/**
 * Galeriden bir fotoğraf seçtirir. Kütüphane izni verilmezse açıklayıcı hata
 * atar; seçim iptalinde null. expo-image-picker dinamik yüklenir (bkz. captureFoodPhoto).
 */
export async function pickFoodPhoto(): Promise<{ base64: string; mime: string } | null> {
  const ImagePicker = await import('expo-image-picker');
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error(t('diet.photo.err.galleryPerm'));
  }
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, base64: Platform.OS !== 'web' });
  if (res.canceled || !res.assets?.length) return null;
  return readPicked(res.assets[0]);
}

/** Galeriden en çok `limit` görsel seçtirir (istek ve hata bildirimi). İptalde boş liste. */
export async function pickImages(limit: number): Promise<{ base64: string; mime: string }[]> {
  const ImagePicker = await import('expo-image-picker');
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw new Error(t('diet.photo.err.galleryPerm'));
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.5,
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    base64: Platform.OS !== 'web',
  });
  if (res.canceled) return [];
  return Promise.all(res.assets.slice(0, limit).map(readPicked));
}

/**
 * Kameradan çeker. expo-image-picker dinamik yüklenir: bu paketi olmayan eski
 * build'lerde uygulama açılışta çökmez, yalnızca bu düğmede hata verir.
 */
export async function captureFoodPhoto(): Promise<{ base64: string; mime: string } | null> {
  const ImagePicker = await import('expo-image-picker');
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    throw new Error(t('diet.photo.err.cameraPerm'));
  }
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  return readAsset(asset.uri, asset.mimeType ?? 'image/jpeg');
}

/**
 * Ana ekrandan açılan fotoğraf ekranı, kaynağı (kamera/galeri) hemen başlatsın
 * diye bekleyen isteği burada tutar. Ekran açılınca bir kez okunup temizlenir.
 */
export type PhotoSource = 'camera' | 'library';
let pendingSource: PhotoSource | null = null;
export function requestPhotoSource(source: PhotoSource): void {
  pendingSource = source;
}
export function takePendingSource(): PhotoSource | null {
  const s = pendingSource;
  pendingSource = null;
  return s;
}

/**
 * Fotoğrafı işlev üzerinden analiz eder. Sonuç yalnızca önerilir: kullanıcı
 * onaylamadan hiçbir şey kaydedilmez, bu yüzden burada yazma yok.
 */
export async function analyzeFoodPhoto(base64: string, mime: string): Promise<PhotoFood[]> {
  const { data, error } = await supabase.functions.invoke<{
    items?: PhotoFood[];
    error?: string;
  }>('food-photo', { body: { image: base64, mime, lang: getLang() } });

  if (error) {
    const raw = functionErrorText(error);
    if (raw.includes('503')) throw new Error(t('diet.photo.err.notConfigured'));
    if (raw.includes('403')) throw new Error(t('rev.ai.dailyLimit'));
    if (raw.includes('429')) throw new Error(t('common.busy'));
    if (raw.includes('413')) throw new Error(t('diet.photo.err.tooLarge'));
    throw new Error(t('diet.photo.err.offline'));
  }
  if (data?.error) throw new Error(t('diet.photo.err.unparsed'));
  return data?.items ?? [];
}

/* ------------------------------------------------------------------ */
/* Ad değişince değer: önce besin havuzu, yoksa tahmin                  */
/* ------------------------------------------------------------------ */

/**
 * Karşılaştırma için ad: Türkçe harfler katlanır (ş→s, ı→i …), parantez içi
 * ve noktalama atılır. Böylece "tavuk gogsu" ile "Tavuk göğsü (ızgara)" eşleşir.
 */
function normName(s: string): string {
  return foldCore(s);
}

/** Besin değerini değiştirmeyen niteleyiciler (katlanmış yazımla). */
const NEUTRAL = new Set(['izgara', 'taze', 'buyuk', 'kucuk', 'orta', 'boy']);

/**
 * Kullanıcının yazdığı ada en uygun havuz besini. Önce tam eşleşme, sonra
 * yalnızca tek bir besine ait günlük ad (`foodAliases.ts`); yoksa kısa
 * aramalarda yanlış besin çıkmasın diye en az 4 harf şartı ile içeren ya da
 * içerilen ad aranır (en kısa / en uzun ad kazanır). Eşleşme yoksa null.
 *
 * Ad tam sözcük olarak aranır ("balıklı" içinde "bal" bulunmaz). İçerilen ad,
 * yazılanın sonunda olmalı: "ızgara tavuk göğsü" tavuk göğsüdür, "çilek reçeli"
 * çilek değildir. `strict` (onaysız kayıt) yalnız sonu tutan adları kabul eder:
 * "mısır" → "Mısır unu" olmaz.
 */
export function findPoolFood(name: string, strict = false): FoodDef | null {
  const q = normName(name);
  if (q.length < 2) return null;
  const pool = visibleFoods();
  const exact = pool.find((f) => normName(f.name) === q);
  if (exact) return exact;
  const byAlias = pool.filter((f) => aliasesOf(f.id).some((a) => normName(a) === q));
  if (byAlias.length === 1) return byAlias[0];
  if (q.length >= 4) {
    const within = pool.filter((f) => {
      const n = ` ${normName(f.name)} `;
      return strict ? n.endsWith(` ${q} `) : n.includes(` ${q} `);
    }).sort(
      (a, b) => normName(a.name).length - normName(b.name).length
    );
    if (within[0]) return within[0];
  }
  const inside = pool.filter((f) => {
    const n = normName(f.name);
    if (n.length < 3 || !` ${q}`.endsWith(` ${n}`)) return false;
    // Onaysız kayıtta atılan sözcük değeri değiştirmemeli: "kuru dut" dut değildir
    return !strict || q.slice(0, -n.length).split(' ').every((w) => !w || NEUTRAL.has(w));
  }).sort((a, b) => normName(b.name).length - normName(a.name).length);
  return inside[0] ?? null;
}

/**
 * Havuzda olmayan bir ad için tahmin: verilen miktara göre değerler. Sonuç
 * yalnızca önerilir; kaydetmeden önce kullanıcı onaylar.
 */
export async function estimateFood(name: string, amount: number, unit: 'g' | 'ml' | 'adet'): Promise<PhotoFood> {
  const { data, error } = await supabase.functions.invoke<{ items?: PhotoFood[]; error?: string }>(
    'food-photo',
    { body: { name, amount, unit, lang: getLang() } }
  );
  if (error) throw new Error(t('diet.photo.err.estimate'));
  const item = data?.items?.[0];
  if (!item) throw new Error(t('diet.photo.err.notFound'));
  return item;
}
