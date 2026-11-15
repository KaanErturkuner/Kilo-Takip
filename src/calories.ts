/**
 * Antrenman kalori hesabı. Saf fonksiyonlar — React yok, durum yok,
 * test edilebilir. Program düzenleyici ve program kartı aynı hesabı kullanır
 * ki kullanıcı iki yerde farklı sayı görmesin.
 *
 * ## Ağırlık hareketleri
 *
 *     hareket süresi  = set × tekrar × 4 sn
 *     dinlenme süresi = (set − 1) × 30 sn
 *     toplam süre     = (hareket + dinlenme) / 60   → dakika
 *     kalori          = toplam süre × kcal/dk × 0.85
 *
 * Tekrar "10–12" gibi bir aralıksa **küçük** olan alınır — kullanıcı aralığın
 * alt sınırını yapmış varsayılır, kalori abartılmasın.
 *
 * 0.85 çarpanı, hareketin tamamının tam efor olmadığını (ara, kurulum, teknik
 * molası) hesaba katıyor.
 *
 * > **Birim notu:** istenen algoritma "toplam süre dakika cinsinden" diyor ama
 * > verdiği çarpanlar saniye (tekrar başına 4, set arası 30). Saniyeden
 * > dakikaya çeviren okuma doğru olanıdır: 3 set × 10 tekrar için
 * > (120 + 60) / 60 = **3 dakika** çıkar ki gerçekçi. Çevirmeden okunursa
 * > aynı set 180 dakika olurdu — bu yüzden bölme burada kalmalı.
 *
 * ## Kardiyo hareketleri
 *
 *     kalori = süre (dk) × kcal/dk × 0.95
 *
 * 0.95 çarpanı %5 yanılma payı — tempo kullanıcının bildirdiği kadar
 * düzenli olmaz.
 *
 * Her iki sonuç da tam sayıya yuvarlanır. Kullanıcı bu ara adımları görmez,
 * yalnızca sonucu görür.
 *
 * `kcal/dk` değerleri `src/exercises.ts` içindeki `kcalPerMinOf()` üzerinden
 * geliyor (MET tabanlı, 70 kg); havuzda olmayan bir hareket için
 * `KCAL_PER_MIN_UNKNOWN` varsayılanı kullanılır.
 *
 * ## Ağırlığa göre ölçekleme
 *
 * MET formülü `kcal/dk = MET × 3.5 × kilo / 200` — yani harcama kiloyla
 * **doğru orantılı**. Havuzdaki sayılar 70 kg içindi; 113 kg'lık biri aynı
 * hareketten yaklaşık %61 daha fazla yakıyor. Bu yüzden hesap fonksiyonlarının
 * sonuna opsiyonel `weightKg` parametresi eklendi.
 *
 * **Verilmezse davranış bugünküyle aynı kalır** (70 kg varsayımı) — çağıran
 * ekranlar değişmek zorunda değil. Kiloyu bilen bir ekran geçirdiğinde sayı
 * kullanıcıya özel hâle gelir.
 *
 * ## Günlük kalori hedefiyle ilişkisi — çifte sayım yok
 *
 * Buradaki sayılar **günlük kalori hedefine eklenmez**. Hedef
 * (`src/onboarding.ts → tdee()`) BMR'ı aktivite katsayısıyla çarpıyor ve o
 * katsayı antrenmanı zaten içeriyor. Bu dosyanın çıktısı yalnızca gösterim:
 * `gym.ts → prescriptionLine`, `ProgramEditorScreen`,
 * `GymModeScreen`. Hepsi sunum katmanı; hiçbiri hedefe toplama yapmıyor.
 * Eklenirse aynı antrenman iki kez sayılmış olur — bu kural korunmalı.
 *
 * Tutarlılık kontrolü: haftada 3–4 antrenman "Orta" (1.40) basamağına karşılık
 * geliyor ve hareketsiz basamaktan (1.20) farkı ~2.100 kcal bazal değerde
 * günlük ~420 kcal. Buradaki hesapla 60 dakikalık bir salon seansı 113 kg için
 * ~300–500 kcal çıkıyor; haftada 3,5 seans ≈ günlük ~200 kcal. İki yöntem aynı
 * büyüklük mertebesinde, aktivite katsayısı biraz cömert tarafta — yani hedef
 * kalori antrenmanı eksik saymıyor.
 */

import { exerciseByName, kcalPerMinOf, KCAL_PER_MIN_UNKNOWN } from './exercises';

/** Tekrar başına geçen süre (saniye). */
export const REP_SECONDS = 4;
/** Setler arası dinlenme (saniye). */
export const REST_SECONDS = 30;
/** Ağırlık antrenmanı düzeltme çarpanı. */
export const STRENGTH_FACTOR = 0.85;
/** Kardiyo yanılma payı çarpanı (%5). */
export const CARDIO_FACTOR = 0.95;
/** `kcalPerMin` değerlerinin türetildiği referans ağırlık (kg). */
export const REFERENCE_WEIGHT_KG = 70;

/**
 * Ağırlığa göre ölçekleme çarpanı — MET formülü kiloyla doğru orantılı.
 * Kilo verilmezse (ya da anlamsızsa) 1 döner: 70 kg varsayımı, bugünkü davranış.
 * Uygulamanın kabul ettiği kilo aralığına (35–300 kg) kırpılır ki bozuk girdi
 * saçma sonuç üretmesin.
 */
export function weightScale(weightKg?: number | null): number {
  if (weightKg == null || !Number.isFinite(weightKg) || weightKg <= 0) return 1;
  return Math.min(300, Math.max(35, weightKg)) / REFERENCE_WEIGHT_KG;
}

/** Ayrıştırılmış set bilgisi. `reps` aralığın küçük ucu. */
export type ParsedSets = { count: number; reps: number };

/** Hesap için gereken en az hareket bilgisi — `types.ts > Exercise` bunu karşılar. */
export type CalcExercise = {
  name: string;
  sets?: string;
  minutes?: string;
  kcal?: string;
};

/**
 * "3 x 8–12", "4 x 8-12", "3x10", "4 × 10", "3 * 10" → { count, reps }.
 * Aralıkta küçük sayı alınır. Ayrıştırılamazsa `null` — 0 değil, çünkü
 * "hesaplanamadı" ile "sıfır kalori" farklı şeyler.
 */
export function parseSets(sets: string | undefined | null): ParsedSets | null {
  if (!sets) return null;
  // set sayısı, ayraç (x / × / *), sonra tekrarın ilk sayısı
  const m = sets.match(/^\s*(\d+)\s*[x×*]\s*\D*?(\d+)/i);
  if (!m) return null;
  const count = Number(m[1]);
  const reps = Number(m[2]);
  if (!Number.isFinite(count) || !Number.isFinite(reps)) return null;
  if (count < 1 || reps < 1) return null;
  return { count, reps };
}

/**
 * "20", "20 dk", "20,5 dk" → dakika. Sayı bulunamazsa `null`.
 * Sayı da verilebilir (form dışı çağrılar için).
 */
export function parseMinutes(value: string | number | undefined | null): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (!value) return null;
  const m = value.match(/(\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Set/tekrardan toplam süre (dakika) — hareket + dinlenme. */
export function strengthMinutes(p: ParsedSets): number {
  const work = p.count * p.reps * REP_SECONDS;
  const rest = (p.count - 1) * REST_SECONDS;
  return (work + rest) / 60;
}

/**
 * Ağırlık hareketi için tahmini kalori. `sets` ayrıştırılamazsa `null`.
 * `weightKg` verilirse oran 70 kg'dan kullanıcının kilosuna ölçeklenir.
 */
export function strengthKcal(
  sets: string | undefined | null,
  kcalPerMin: number,
  weightKg?: number | null
): number | null {
  const p = parseSets(sets);
  if (!p) return null;
  const rate = kcalPerMin * weightScale(weightKg);
  return Math.round(strengthMinutes(p) * rate * STRENGTH_FACTOR);
}

/**
 * Kardiyo hareketi için tahmini kalori. Süre okunamazsa `null`.
 * `weightKg` verilirse oran 70 kg'dan kullanıcının kilosuna ölçeklenir.
 */
export function cardioKcal(
  minutes: string | number | undefined | null,
  kcalPerMin: number,
  weightKg?: number | null
): number | null {
  const min = parseMinutes(minutes);
  if (min == null) return null;
  const rate = kcalPerMin * weightScale(weightKg);
  return Math.round(min * rate * CARDIO_FACTOR);
}

/**
 * Hareket kardiyo mu — havuzdan ada göre çözülür. Havuzda yoksa
 * ağırlık hareketi varsayılır (kullanıcının elle yazdığı hareketler).
 */
export function isCardioName(name: string): boolean {
  return exerciseByName(name)?.muscle === 'cardio';
}

/**
 * Adı verilen hareketin dakikada yaktığı kalori. `weightKg` verilmezse 70 kg
 * referansı, verilirse o kiloya ölçeklenmiş değer döner.
 */
export function kcalPerMinForName(name: string, weightKg?: number | null): number {
  const def = exerciseByName(name);
  const base = def ? kcalPerMinOf(def) : KCAL_PER_MIN_UNKNOWN;
  return base * weightScale(weightKg);
}

/**
 * Hareketin tahmini kalorisi — kardiyo/ağırlık ayrımını kendi yapar.
 * Hesaplanamazsa `null`.
 *
 * Ölçekleme burada **bir kez** uygulanır: oran `kcalPerMinForName` içinde
 * kiloya göre ayarlanıyor, bu yüzden alt fonksiyonlara kilo geçilmiyor.
 */
export function estimateKcal(ex: CalcExercise, weightKg?: number | null): number | null {
  const rate = kcalPerMinForName(ex.name, weightKg);
  return isCardioName(ex.name)
    ? cardioKcal(ex.minutes, rate)
    : strengthKcal(ex.sets, rate);
}

/**
 * Gösterilecek kalori: kullanıcı elle girdiyse onun değeri, boşsa hesaplanan.
 * Program kartı ve düzenleyici aynı yerden okur.
 */
export function resolveKcal(ex: CalcExercise, weightKg?: number | null): number | null {
  const typed = parseMinutes(ex.kcal); // aynı "ilk sayıyı al" kuralı işe yarıyor
  if (typed != null) return Math.round(typed);
  return estimateKcal(ex, weightKg);
}
