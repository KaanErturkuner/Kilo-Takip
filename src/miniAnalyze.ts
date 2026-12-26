/**
 * Mini'nin çözümleme işleri — istemci tarafı.
 *
 * İki iş: sakatlık metnini antrenman bölgelerine eşlemek ve tahlil dosyasını
 * yorumlamak. İkisi de `mini-analyze` Edge Function'ına gider; anahtar
 * istemcide yoktur. Dönen her şey ÖNERİDİR: kullanıcı onaylamadan hiçbir
 * ayar değişmez.
 */

import { Caution } from './exercises';
import { getLang, t } from './i18n';
import { readLabFile } from './labs';
import { macrosFor, restingEnergy, tdee } from './onboarding';
import { functionErrorText, supabase } from './supabase';
import { LabChange, LabFile, LabReview, Settings, UserPlan } from './types';

const FUNCTION = 'mini-analyze';

/** Sunucu hatasını kullanıcıya gösterilecek metne çevirir. */
function friendly(error: unknown): Error {
  const raw = functionErrorText(error);
  if (raw.includes('503')) return new Error(t('common.notConfigured'));
  if (raw.includes('403')) return new Error(t('rev.ai.dailyLimit'));
  if (raw.includes('429')) return new Error(t('common.busy'));
  if (raw.includes('413')) return new Error(t('labReview.errTooLarge'));
  return new Error(t('common.offline'));
}

/* ------------------------------------------------------------------ */
/* Sakatlık                                                            */
/* ------------------------------------------------------------------ */

export type InjuryResult = {
  cautions: Caution[];
  summary: string;
  seeDoctor: boolean;
  unclear: boolean;
};

const CAUTION_KEYS: Caution[] = ['knee', 'lowBack', 'shoulder', 'elbow', 'wrist'];

export async function analyzeInjury(text: string): Promise<InjuryResult> {
  const { data, error } = await supabase.functions.invoke<Partial<InjuryResult> & { error?: string }>(
    FUNCTION,
    { body: { kind: 'injury', text: text.slice(0, 1500), lang: getLang() } }
  );
  if (error) throw friendly(error);
  if (data?.error) throw new Error(t('common.error'));
  // Sunucu zaten süzüyor; istemci de güvenmeden bir kez daha süzer.
  const cautions = (data?.cautions ?? []).filter((c): c is Caution => CAUTION_KEYS.includes(c as Caution));
  return {
    cautions: Array.from(new Set(cautions)),
    summary: typeof data?.summary === 'string' ? data.summary : '',
    seeDoctor: data?.seeDoctor === true,
    unclear: data?.unclear === true,
  };
}

/* ------------------------------------------------------------------ */
/* Tahlil                                                              */
/* ------------------------------------------------------------------ */

/** Hedef denetimi için gereken profil — ayarlardan ve son kilodan. */
export type LabProfile = {
  settings: Settings;
  plan: UserPlan | null;
  weightKg?: number;
};

/**
 * Önerilen kalori/makro hedefi uygulamanın beslenme kurallarına uyuyor mu.
 * Kurallar `knowledge/beslenme.md`'den:
 *   §3 güvenlik tabanı: kilo verme ve korumada kalori ≥ max(BMR, 1200, TDEE × 0.75)
 *   §4 yağ tabanı: yağ ≥ max(kalori × 0.25 / 9, kilo × 0.8)
 *   §8 enerji tutarlılığı: p×4 + k×4 + y×9, kalorinin ±%15'i içinde
 * Uymayan öneri kullanıcıya hiç sunulmaz ('blocked').
 */
export function targetsAllowed(
  c: Extract<LabChange, { kind: 'targets' }>,
  p: LabProfile
): boolean {
  const s = p.settings;
  const kg = p.weightKg;
  const energy = c.protein * 4 + c.carbs * 4 + c.fat * 9;
  if (Math.abs(energy - c.kcal) > c.kcal * 0.15) return false;
  if (kg) {
    if (c.fat < Math.max((c.kcal * 0.25) / 9, kg * 0.8) - 0.5) return false;
  }
  const goal = s.goal ?? 'maintain';
  if ((goal === 'lose' || goal === 'maintain') && kg && s.age && s.heightCm && s.sex) {
    const rest = restingEnergy({
      sex: s.sex,
      age: s.age,
      heightCm: s.heightCm,
      weightKg: kg,
      bodyFatPct: s.currentBodyFat,
    });
    // Kurulumdaki hesapla aynı: taban, düzeltilmiş dinlenme harcaması üzerinden (onboarding.goalKcal).
    const floor = Math.max(rest, 1200, tdee(rest, s.activity) * 0.75);
    if (c.kcal < floor) return false;
  } else if (c.kcal < 1200) {
    return false;
  }
  return true;
}

/** Mini'ye verilen bağlam: mevcut hedefler ve uyulması gereken sınırlar. */
function contextOf(p: LabProfile): string {
  const s = p.settings;
  const tg = p.plan?.targets;
  const lines = [
    `goal: ${s.goal ?? 'maintain'}`,
    s.sex ? `sex: ${s.sex}` : '',
    s.age ? `age: ${s.age}` : '',
    s.heightCm ? `height_cm: ${s.heightCm}` : '',
    p.weightKg ? `weight_kg: ${p.weightKg}` : '',
    `water_goal_ml: ${s.waterGoalMl}`,
    tg ? `targets: ${tg.kcal} kcal, protein ${tg.protein} g, carbs ${tg.carbs} g, fat ${tg.fat} g` : 'targets: none',
    'limits: calories never below max(BMR, 1200, TDEE*0.75) when losing or maintaining;',
    p.weightKg
      ? `fat at least max(kcal*0.25/9, ${(p.weightKg * 0.8).toFixed(0)} g); protein*4+carbs*4+fat*9 within ±15% of kcal`
      : 'fat at least kcal*0.25/9; protein*4+carbs*4+fat*9 within ±15% of kcal',
  ];
  if (p.weightKg && tg == null) {
    // Hedef yoksa varsayılan makroları da bildir ki öneri bir yerden başlasın.
    const m = macrosFor(2000, p.weightKg, s.goal ?? 'maintain');
    lines.push(`default_macros_2000kcal: protein ${m.protein}, carbs ${m.carbs}, fat ${m.fat}`);
  }
  return lines.filter(Boolean).join('\n');
}

/** Dosya okuma hatasını kullanıcı diline çevirir. */
function readError(e: unknown): Error {
  const m = String((e as { message?: string })?.message ?? e);
  if (m === 'unsupported') return new Error(t('labReview.errFormat'));
  if (m === 'missing') return new Error(t('labReview.errMissing'));
  if (m === 'too_large') return new Error(t('labReview.errTooLarge'));
  return new Error(t('labReview.errRead'));
}

export async function analyzeLab(entry: LabFile, profile: LabProfile): Promise<LabReview> {
  let file: { base64: string; mime: string };
  try {
    file = await readLabFile(entry);
  } catch (e) {
    throw readError(e);
  }

  const { data, error } = await supabase.functions.invoke<{
    comment?: string;
    findings?: LabReview['findings'];
    changes?: Omit<LabChange, 'state'>[];
    seeDoctor?: boolean;
    unreadable?: boolean;
    error?: string;
  }>(FUNCTION, {
    body: {
      kind: 'lab',
      file: file.base64,
      mime: file.mime,
      lang: getLang(),
      context: contextOf(profile),
    },
  });
  if (error) throw friendly(error);
  if (data?.error) throw new Error(t('common.error'));

  const changes: LabChange[] = (data?.changes ?? []).map((c) => {
    const change = { ...c, state: 'pending' } as LabChange;
    // Beslenme kurallarına uymayan hedef önerisi kullanıcıya sunulmaz.
    if (change.kind === 'targets' && !targetsAllowed(change, profile)) {
      return { ...change, state: 'blocked' };
    }
    return change;
  });

  return {
    at: new Date().toISOString(),
    comment: data?.comment ?? '',
    findings: Array.isArray(data?.findings) ? data!.findings : [],
    changes,
    seeDoctor: data?.seeDoctor === true,
    unreadable: data?.unreadable === true,
    lang: getLang(),
  };
}
