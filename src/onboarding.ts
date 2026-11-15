import { getLang, t } from './i18n';
import { Targets } from './types';
import { fmt } from './utils';

/**
 * Sabit tablolarda görünen metin: `label` ve `hint` alanları getter olur,
 * her okunuşta geçerli dilde döner. Modül yüklenirken t() çağrılmaz; dil
 * değişince tablo yeniden kurulmadan yeni metni verir. Alanların tipi ve adı
 * aynı kaldığı için çağıranlar değişmeden çalışır.
 */
function withText<T extends object>(
  o: T,
  labelKey: string,
  hintKey: string
): T & { label: string; hint: string } {
  return Object.defineProperties(o, {
    label: { get: () => t(labelKey), enumerable: true },
    hint: { get: () => t(hintKey), enumerable: true },
  }) as T & { label: string; hint: string };
}

export type Sex = 'male' | 'female';
export type ActivityKey = 'sedentary' | 'light' | 'moderate' | 'active' | 'veryActive';
export type GoalKey = 'lose' | 'maintain' | 'muscle' | 'gain';

/**
 * Aktivite katsayıları — PAL (physical activity level) değerleri.
 *
 * ## Neden eski 1.2 / 1.375 / 1.55 / 1.725 / 1.9 merdiveni düşürüldü
 *
 * O merdiven internette yaygın ama kategorilerin *anlamı* ile uygulamadaki
 * etiketler birbirine uymuyordu. DRI (Institute of Medicine) PAL bantları
 * çifte etiketli su (DLW) ölçümlerinden türetildi ve kategorileri şöyle
 * tanımlıyor:
 *
 * | PAL bandı | DRI adı | Karşılığı |
 * |---|---|---|
 * | 1.00–1.39 | hareketsiz (sedentary) | yalnızca günlük yaşam aktiviteleri |
 * | 1.40–1.59 | az aktif (low active)  | günlük yaşam + **her gün** 30–60 dk orta şiddet |
 * | 1.60–1.89 | aktif (active)         | günlük yaşam + **her gün** 60 dk orta şiddet |
 * | 1.90–2.50 | çok aktif              | günlük yaşam + her gün 60 dk orta + 60 dk yüksek şiddet |
 *
 * Yani 1.55, "her gün yarım–bir saat orta şiddetli hareket" demek. Masa başı
 * çalışıp **haftada 3–4 gün** antrenman yapan biri bunun kabaca yarısını
 * yapıyor; doğru yeri 1.40 civarı, yani "az aktif" bandının altı. Aynı kaydırma
 * üst basamaklarda da var: haftada 5–6 antrenman ≈ 1.55, her gün ağır
 * antrenman/fiziksel iş ≈ 1.75.
 *
 * Basamaklar arası farkın ölçülen antrenman maliyetiyle tutarlılığı: 1.20 → 1.40
 * adımı, 2.100 kcal bazal değere sahip birinde günlük ~420 kcal, haftada ~2.950
 * kcal eder. 3–4 seansa bölününce seans başına ~800 kcal. Ölçülen ağırlık
 * antrenmanı seansları 64–534 kcal aralığında (70 kg civarı denekler); 113 kg'da
 * ağırlıkla ölçeklenince ~860 kcal'e kadar çıkıyor. Yani bu merdiven hâlâ
 * cömert tarafta — eskisi (1.20 → 1.55, günlük ~750 kcal, seans başına ~1.500
 * kcal) ise ölçülen değerin iki–üç katıydı. Kullanıcının "kalori çok fazla"
 * şikâyetinin ana kaynağı buydu.
 *
 * Hareketsiz basamağı 1.20'de bırakıldı: DRI'nin hareketsiz bandının
 * (1.00–1.39) orta noktası zaten 1.20.
 *
 * Kaynaklar raporda; bu tablo bir **beslenme kararı** olduğu için
 * `knowledge/beslenme.md` 2. bölümüyle eşitlenmesi diyetisyen onayı bekler.
 */
export const ACTIVITIES: { key: ActivityKey; label: string; hint: string; factor: number }[] = [
  withText({ key: 'sedentary' as const, factor: 1.2 }, 'app.activity.sedentary', 'app.activity.sedentaryHint'),
  withText({ key: 'light' as const, factor: 1.3 }, 'app.activity.light', 'app.activity.lightHint'),
  withText({ key: 'moderate' as const, factor: 1.4 }, 'app.activity.moderate', 'app.activity.moderateHint'),
  withText({ key: 'active' as const, factor: 1.55 }, 'app.activity.active', 'app.activity.activeHint'),
  withText({ key: 'veryActive' as const, factor: 1.75 }, 'app.activity.veryActive', 'app.activity.veryActiveHint'),
];

export const GOALS: { key: GoalKey; label: string; hint: string }[] = [
  withText({ key: 'lose' as const }, 'app.goal.lose', 'app.goal.loseHint'),
  withText({ key: 'maintain' as const }, 'app.goal.maintain', 'app.goal.maintainHint'),
  withText({ key: 'muscle' as const }, 'app.goal.muscle', 'app.goal.muscleHint'),
  withText({ key: 'gain' as const }, 'app.goal.gain', 'app.goal.gainHint'),
];

export type PaceKey = 'slow' | 'steady' | 'fast';

/**
 * Hedefe ilerleme hızı. Haftalık kilo değişimi kcal açığına/fazlasına
 * çevrilir: 1 kg yağ ≈ 7.700 kcal.
 */
export const PACES: Record<GoalKey, { key: PaceKey; label: string; hint: string; kgPerWeek: number }[]> = {
  lose: [
    withText({ key: 'slow' as const, kgPerWeek: -0.25 }, 'app.pace.slow', 'app.pace.loseSlowHint'),
    withText({ key: 'steady' as const, kgPerWeek: -0.5 }, 'app.pace.steady', 'app.pace.loseSteadyHint'),
    withText({ key: 'fast' as const, kgPerWeek: -0.75 }, 'app.pace.fast', 'app.pace.loseFastHint'),
  ],
  maintain: [
    withText({ key: 'steady' as const, kgPerWeek: 0 }, 'app.pace.maintain', 'app.pace.maintainHint'),
  ],
  muscle: [
    withText({ key: 'slow' as const, kgPerWeek: 0.125 }, 'app.pace.lean', 'app.pace.muscleSlowHint'),
    withText({ key: 'steady' as const, kgPerWeek: 0.25 }, 'app.pace.steady', 'app.pace.muscleSteadyHint'),
    withText({ key: 'fast' as const, kgPerWeek: 0.5 }, 'app.pace.fast', 'app.pace.muscleFastHint'),
  ],
  gain: [
    withText({ key: 'slow' as const, kgPerWeek: 0.25 }, 'app.pace.slow', 'app.pace.gainSlowHint'),
    withText({ key: 'steady' as const, kgPerWeek: 0.5 }, 'app.pace.steady', 'app.pace.gainSteadyHint'),
    withText({ key: 'fast' as const, kgPerWeek: 0.75 }, 'app.pace.fast', 'app.pace.gainFastHint'),
  ],
};

export function paceFor(goal: GoalKey, key?: PaceKey) {
  const list = PACES[goal];
  return list.find((p) => p.key === key) ?? list.find((p) => p.key === 'steady') ?? list[0];
}

/**
 * Yağ oranı aralığı: `label` ve `range` okunduğu anda geçerli dilde yazılır
 * ("%8–13" / "8–13%"). `max` yoksa üst sınırsız ("%25+").
 */
function fatRange(labelKey: string, min: number, max?: number): { label: string; range: string } {
  return {
    get label() {
      return t(labelKey);
    },
    get range() {
      return max == null ? t('app.pctPlus', { a: min }) : t('app.pctRange', { a: min, b: max });
    },
  };
}

/** Sağlıklı sayılan vücut yağ aralıkları — hedef yağ oranı sorusunda gösterilir. */
export const BODY_FAT_RANGES: Record<Sex, { label: string; range: string }[]> = {
  male: [
    fatRange('app.bodyFat.athletic', 8, 13),
    fatRange('app.bodyFat.fit', 14, 17),
    fatRange('app.bodyFat.average', 18, 24),
    fatRange('app.bodyFat.high', 25),
  ],
  female: [
    fatRange('app.bodyFat.athletic', 16, 20),
    fatRange('app.bodyFat.fit', 21, 24),
    fatRange('app.bodyFat.average', 25, 31),
    fatRange('app.bodyFat.high', 32),
  ],
};

/** Kurulumda seçilebilen haftalık antrenman günleri (1 gün seçeneği yok, 2 gün ile aynı bant). */
export const SPORT_DAY_OPTIONS = [0, 2, 3, 4, 5, 6, 7] as const;

/**
 * Haftalık antrenman gününden hareketlilik düzeyi. Bantlar `knowledge/beslenme.md`
 * §2 "Karşılığı" sütunundan: 0 → hareketsiz, 1–2 → az hareketli, 3–4 → orta,
 * 5–6 → aktif, her gün → çok aktif. Katsayılar hâlâ diyetisyen onayı bekliyor.
 */
export function activityForSportDays(days: number): ActivityKey {
  if (days <= 0) return 'sedentary';
  if (days <= 2) return 'light';
  if (days <= 4) return 'moderate';
  if (days <= 6) return 'active';
  return 'veryActive';
}

export function activityFactor(key?: ActivityKey): number {
  // Seçim yapılmamışsa "az hareketli" varsayılır — fazla tahmin etmemek için
  // merdivenin alt basamaklarından biri.
  return ACTIVITIES.find((a) => a.key === key)?.factor ?? 1.3;
}

/**
 * Bazal metabolizma hızı — Mifflin-St Jeor denklemi, **gerçek vücut ağırlığıyla**.
 *
 * Obez aralıkta "toplam ağırlık yerine düzeltilmiş vücut ağırlığı (adjusted body
 * weight) kullanılmalı" şeklinde yaygın bir inanç var; literatür bunu
 * desteklemiyor ve bu yüzden burada **uygulanmadı**:
 *
 * - Academy of Nutrition and Dietetics kanıt kütüphanesi, indirekt kalorimetri
 *   yoksa **gerçek vücut ağırlığı + Mifflin-St Jeor** kullanılmasını öneriyor;
 *   düzeltilmiş ağırlığın kilo durumuna göre bazen düşük bazen yüksek tahmin
 *   ürettiği not edilmiş.
 * - Mifflin-St Jeor obez bireylerde ölçülen değerin ±%10'u içinde kalma oranı
 *   en yüksek denklem; obez örneklemlerde sapma yönü **yüksek değil, düşük**
 *   tarafta bulunmuş (bazı çalışmalarda hafif düşük tahmin).
 *
 * Yani BMR tarafında şişme yoktu; fazlalık aktivite katsayısındaydı
 * (`ACTIVITIES` açıklamasına bak). Mifflin'in ağırlık katsayısı (10/kg) zaten
 * Harris-Benedict'in (13.75/kg) çok altında — obezitede az şişmesinin nedeni bu.
 *
 * Doğruluk sınırı: obez bireylerde isabet oranı zayıf kalıyor (±%10 bandında
 * ~%70, BMI 40 üzerinde daha da düşük). Bu yüzden sonuç bir tahmin olarak
 * sunulmalı, kesin değer olarak değil.
 */
export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

/** Vücut yağ oranının fizyolojik olarak mümkün aralığı — bozuk girdiye karşı kalkan. */
const BODY_FAT_LIMITS: Record<Sex, { min: number; max: number }> = {
  male: { min: 5, max: 60 },
  female: { min: 10, max: 65 },
};

/**
 * Yağsız kütleden bazal metabolizma — **Katch-McArdle**.
 *
 *     BMR = 370 + 21.6 × yağsız kütle(kg)
 *
 * Dinlenme harcamasını belirleyen asıl doku yağsız kütle; yağ dokusunun
 * metabolik hızı çok daha düşük. Vücut yağ oranı biliniyorsa bu yüzden
 * vücut kompozisyonuna dayanan denklem tercih edilir — sağlıklı yetişkinlerde
 * kompozisyon temelli denklemler arasında en isabetlilerden biri çıkıyor.
 *
 * Uyarı: obez bireylerde Katch-McArdle'ın **düşük tahmin etme** eğilimi
 * bildirildi. Güvenlik tabanı (`goalKcal`) bu yüzden burada da korunuyor.
 */
export function bmrFromBodyFat(weightKg: number, bodyFatPct: number, sex: Sex = 'male'): number {
  const lim = BODY_FAT_LIMITS[sex];
  const pct = Math.min(lim.max, Math.max(lim.min, bodyFatPct));
  const leanKg = weightKg * (1 - pct / 100);
  return Math.round(370 + 21.6 * leanKg);
}

/**
 * Kullanılacak bazal metabolizma: vücut yağ oranı girilmişse Katch-McArdle,
 * girilmemişse gerçek ağırlıkla Mifflin-St Jeor. Seçim gerekçeleri iki
 * fonksiyonun kendi açıklamalarında.
 *
 * Yağ oranı girildiğinde iki tahminin **küçüğü** alınır. Gerekçe: yağ oranı
 * kullanıcının beyanı (çoğu zaman bir tartının tahmini) ve hatalı girildiğinde
 * Katch-McArdle yukarı doğru çok duyarlı — örneğin 113 kg'lık biri için %5
 * yağ oranı 107 kg yağsız kütle, yani 2.690 kcal bazal değer demek. Gerçekten
 * kaslı bir kullanıcıda iki tahmin birbirine çok yakın çıkıyor (75 kg / %15:
 * 1.747'ye karşı 1.730 kcal), yani bu kalkanın doğru girdide bedeli neredeyse
 * sıfır; yanlış girdide ise kaloriyi şişirmesini engelliyor.
 *
 * Yön tercihi bilinçli: harcamayı fazla tahmin etmek kilo kaybını durdurup
 * uygulamaya olan güveni bitiriyor, az tahmin etmenin sonucu ise güvenlik
 * tabanıyla sınırlı. Bu bir **tasarım kararı**, literatür değeri değil —
 * diyetisyen gözden geçirmesi gereken yerlerden biri.
 */
export function restingEnergy(input: {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  bodyFatPct?: number;
}): number {
  const mifflin = bmr(input.sex, input.weightKg, input.heightCm, input.age);
  const bf = input.bodyFatPct;
  if (bf != null && Number.isFinite(bf) && bf > 0) {
    return Math.min(mifflin, bmrFromBodyFat(input.weightKg, bf, input.sex));
  }
  return mifflin;
}

/**
 * Günlük toplam enerji harcaması.
 *
 * Aktivite katsayısı antrenmanı **zaten içeriyor** (`ACTIVITIES` tablosuna bak).
 * Bu yüzden `src/calories.ts` içindeki hareket kalorileri günlük hedefe
 * **eklenmez** — eklenirse aynı antrenman iki kez sayılır. O değerler yalnızca
 * program kartında ve seans ekranında gösterim amaçlı; `grep resolveKcal` ile
 * doğrulanabilir: çağrıların tamamı sunum katmanında.
 */
export function tdee(bmrValue: number, activity?: ActivityKey): number {
  return Math.round(bmrValue * activityFactor(activity));
}

/**
 * Hedefe göre günlük kalori: `TDEE + (haftalık kg × 7700) / 7`.
 *
 * Kilo verme ve koruma hedeflerinde güvenlik tabanı uygulanır:
 * `max(BMR, 1200, TDEE × 0.75)` — metabolik uyumu ve kas kaybını sınırlamak
 * için var, gevşetilmesi diyetisyen kararı (`knowledge/beslenme.md` §3).
 *
 * Taban artık **düzeltilmiş** (daha düşük) bir TDEE üzerinden hesaplanıyor;
 * `TDEE × 0.75` terimi şişirilmiş harcamaya bağlı olmadığı için izin verdiği
 * mutlak açık da kendiliğinden küçüldü. Yön güvenli: fazla tahmin edilmiş bir
 * harcamanın dörtte birini açık saymak yerine, gerçekçi bir harcamanın
 * dörtte birini açık sayıyor.
 *
 * Yuvarlama: sonuç 10'a yuvarlanır, ama taban devreye girdiyse **yukarı**
 * yuvarlanır. Eskiden `Math.round` taban değerini 1–9 kcal aşağı çekebiliyordu
 * (örnek: taban 1.444 → 1.440 çıkıyordu). Küçük bir sapma ama tabanın anlamı
 * "altına inilmez" olduğu için kapatıldı.
 */
export function goalKcal(
  tdeeValue: number,
  goal: GoalKey,
  bmrValue: number,
  pace?: PaceKey
): number {
  // Seçilen hıza karşılık gelen günlük kalori farkı (1 kg ≈ 7.700 kcal)
  const kgPerWeek = paceFor(goal, pace).kgPerWeek;
  const raw = tdeeValue + (kgPerWeek * 7700) / 7;

  // Metabolizmayı yavaşlatmamak için bazal değerin ve 1.200 kcal'in altına inilmez,
  // açık da harcamanın dörtte birini geçmez.
  const floor = Math.max(bmrValue, 1200, tdeeValue * 0.75);
  const floored = goal === 'lose' || goal === 'maintain';
  const safe = floored ? Math.max(raw, floor) : raw;
  const rounded = Math.round(safe / 10) * 10;
  // Taban bağlayıcıysa 10'a yuvarlama onu aşağı kırpmasın
  if (floored && rounded < floor) return Math.ceil(floor / 10) * 10;
  return rounded;
}

/** Hedef kiloya seçilen hızla kaç haftada ulaşılır. */
export function weeksToTarget(
  currentKg: number,
  targetKg: number,
  goal: GoalKey,
  pace?: PaceKey
): number | null {
  const kgPerWeek = paceFor(goal, pace).kgPerWeek;
  if (!kgPerWeek) return null;
  const diff = targetKg - currentKg;
  if (Math.abs(diff) < 0.1) return 0;
  // Yön uyuşmuyorsa (kilo vermek isteyip hedefi yukarıda yazmak gibi) hesap yapılmaz
  if (Math.sign(diff) !== Math.sign(kgPerWeek)) return null;
  return Math.ceil(Math.abs(diff / kgPerWeek));
}

/** "yaklaşık 14 hafta (3,5 ay)" */
export function durationText(weeks: number | null): string {
  if (weeks == null) return '—';
  if (weeks === 0) return t('app.duration.atGoal');
  const months = weeks / 4.345;
  return months >= 1.5
    ? t('app.duration.weeksMonths', { w: weeks, m: fmt(months, 1) })
    : t('app.duration.weeks', { w: weeks });
}

/**
 * Makro dağılımı. Protein vücut ağırlığına göre, yağ kalorinin yüzdesi
 * olarak belirlenir; kalan kalori karbonhidrata gider.
 */
export function macrosFor(kcal: number, weightKg: number, goal: GoalKey) {
  const proteinPerKg: Record<GoalKey, number> = {
    lose: 2.0,
    maintain: 1.6,
    muscle: 2.0,
    gain: 1.8,
  };
  const protein = Math.round(weightKg * proteinPerKg[goal]);
  const fat = Math.max(Math.round((kcal * 0.25) / 9), Math.round(weightKg * 0.8));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { protein, fat, carbs };
}

/**
 * Profil bilgilerinden tam hedef seti üretir.
 *
 * `bodyFatPct` opsiyonel: verilirse bazal metabolizma yağsız kütleden
 * (Katch-McArdle) hesaplanır, verilmezse Mifflin-St Jeor. Kurulum akışında
 * kullanıcı yağ oranını giriyorsa (`settings.currentBodyFat`) buraya geçirmek
 * tahmini iyileştirir; geçirilmezse davranış eskisiyle aynı kalır.
 */
export function buildTargets(input: {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityKey;
  goal: GoalKey;
  pace?: PaceKey;
  kcalOverride?: number;
  bodyFatPct?: number;
}): Targets & { bmr: number; tdee: number } {
  const b = restingEnergy(input);
  const t = tdee(b, input.activity);
  const kcal = input.kcalOverride ?? goalKcal(t, input.goal, b, input.pace);
  const m = macrosFor(kcal, input.weightKg, input.goal);

  // Su ihtiyacı kabaca 35 ml/kg; 2,5–4 L aralığında tutuluyor
  const waterL = Math.min(4, Math.max(2.5, Math.round((input.weightKg * 0.035) * 10) / 10));

  return {
    kcal,
    protein: m.protein,
    carbs: m.carbs,
    fat: m.fat,
    fiber: '25–35 g',
    satFat: `≤${Math.round((kcal * 0.1) / 9)} g`,
    salt: '≤2.300 mg sodyum',
    water: `${String(waterL).replace('.', ',')} L`,
    bmr: b,
    tdee: t,
  };
}

/** Hedefe göre haftalık beklenen değişim — kullanıcıya gerçekçi bir çerçeve verir. */
export function weeklyChangeText(goal: GoalKey, kcal: number, tdeeValue: number): string {
  const diff = kcal - tdeeValue;
  const kgPerWeek = (diff * 7) / 7700;
  const abs = fmt(Math.abs(kgPerWeek), 2);
  if (Math.abs(kgPerWeek) < 0.05) return t('app.weekly.maintain');
  return kgPerWeek < 0 ? t('app.weekly.lose', { kg: abs }) : t('app.weekly.gain', { kg: abs });
}

/**
 * Hedef setindeki metin alanlarını (lif, doymuş yağ, tuz, su) gösterim için
 * çevirir. Bu değerler kullanıcının planında **Türkçe saklanıyor**
 * (`buildTargets`, `plan.ts` varsayılanları, eski kayıtlar); saklanan değer
 * değişmez, yalnızca ekranda yazılan hâli dile uyar:
 * "≤2.300 mg sodyum" → "≤2,300 mg sodium", "2,5 L" → "2.5 L".
 * Tanınmayan kelime içeren (kullanıcının yazdığı) metne dokunulmaz.
 */
export function targetText(value?: string): string {
  if (!value) return '—';
  if (getLang() === 'tr') return value;
  let out = value.replace(/sodyum/g, t('app.targets.sodium'));
  const comma = fmt(0.5, 1).includes(',');
  // Türkçe binlik nokta ("2.300") ve ondalık virgül ("2,5") dilin ayırıcılarına
  out = out.replace(/\d+(?:\.\d{3})+|\d+,\d+/g, (num) => {
    if (num.includes(',')) return comma ? num : num.replace(',', '.');
    return comma ? num : num.replace(/\./g, ',');
  });
  return out;
}
