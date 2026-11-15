import React, { useEffect, useMemo, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../components/KeyboardScroll';
import { useKeyboardPad } from '../keyboard';
import { Button, Card, Chip, Field, KeyboardDoneBar, Muted, Row } from '../components/ui';
import {
  ActivityKey,
  ACTIVITIES,
  activityForSportDays,
  SPORT_DAY_OPTIONS,
  BODY_FAT_RANGES,
  buildTargets,
  durationText,
  GoalKey,
  GOALS,
  PaceKey,
  PACES,
  Sex,
  targetText,
  weeklyChangeText,
  weeksToTarget,
} from '../onboarding';
import InjuryCard, { emptyInjury, injuryNeedsReview, useInjury } from '../components/InjuryCard';
import LocalePicker from '../components/LocalePicker';
import ThemePicker from '../components/ThemePicker';
import { Lang, t } from '../i18n';
import { deviceCountry, suggestedLang } from '../i18n/countries';
import { useLang } from '../i18n/LangProvider';
import { useStore } from '../store';
import { radius, Scheme } from '../theme';
import { colors, themedStyles, useTheme } from '../themeContext';
import { fmt, parseNum, todayKey } from '../utils';

type Step = 'locale' | 'profile' | 'activity' | 'goal' | 'goalDetail' | 'result' | 'theme' | 'consent';
const ORDER: Step[] = ['locale', 'profile', 'activity', 'goal', 'goalDetail', 'result', 'theme', 'consent'];

/**
 * Dil seçilince uygulama ağacı yeni dille yeniden kurulur (bkz. App.tsx) ve
 * bu ekranın durumu sıfırlanır. Seçim ekranında kalmak ve seçilen ülkeyi
 * kaybetmemek için ikisi modül düzeyinde tutulur.
 */
let resume: { step: Step; country?: string; langPicked: boolean } | null = null;

const SPORT_DAYS: readonly number[] = SPORT_DAY_OPTIONS;

/** Makro kalorileri: protein 4, karbonhidrat 4, yağ 9 kcal/g. */
const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 } as const;

/**
 * Enerji tutarlılığı sınırı: `protein×4 + karb.×4 + yağ×9` beyan edilen
 * kalorinin ±%15'i içinde kalmalı. Kaynak: knowledge/beslenme.md §8
 * "Enerji tutarlılığı" satırı.
 */
const MACRO_TOLERANCE = 0.15;

/** Elle yazılan makro metnini grama çevirir; boş ya da geçersizse undefined. */
function manualGram(text: string): number | undefined {
  const n = parseNum(text);
  if (n == null || !Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n);
}

/** Makroların ettiği kalori. */
function macroKcal(protein: number, carbs: number, fat: number): number {
  return protein * KCAL_PER_G.protein + carbs * KCAL_PER_G.carbs + fat * KCAL_PER_G.fat;
}

/**
 * Makro toplamı hedef kaloriden ±%15'ten fazla sapıyorsa uyarı metni üretir.
 * Fark kcal cinsinden yazılır; kullanıcı ne kadar kaydığını görsün.
 */
function macroWarning(kcal: number, protein: number, carbs: number, fat: number): string | null {
  if (!kcal) return null;
  const sum = macroKcal(protein, carbs, fat);
  const diff = Math.round(sum - kcal);
  const limit = Math.round(kcal * MACRO_TOLERANCE);
  if (Math.abs(diff) <= limit) return null;
  return t('app.onb.macroWarn', {
    sum: Math.round(sum),
    kcal,
    diff: `${diff > 0 ? '+' : '-'}${Math.abs(diff)}`,
    limit,
  });
}

/** Alanın altındaki açıklama — değer hesaptan mı geldi, elle mi girildi. */
function macroHint(manual: string): string {
  return manual
    ? t('app.onb.macroManualHint')
    : t('app.onb.macroAutoHint');
}

/** Makro tutarsızlığı uyarısı — renk tek başına bilgi taşımasın diye metinli. */
function MacroAlert({ text }: { text: string }) {
  return (
    <View style={s.warnBox} accessibilityRole="alert" accessibilityLabel={t('app.onb.warningA11y', { text })}>
      <Text style={s.warnMark}>!</Text>
      <Text style={s.warnText}>{text}</Text>
    </View>
  );
}

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const padBottom = useKeyboardPad(insets.bottom + 14);
  const { settings, updateSettings, setPlan } = useStore();
  const { setScheme } = useTheme();

  const { lang, setLang } = useLang();
  const [step, setStep] = useState<Step>(
    () => resume?.step ?? (settings.lang && settings.country ? 'profile' : 'locale')
  );
  const [country, setCountry] = useState<string | undefined>(
    () => resume?.country ?? settings.country ?? deviceCountry()
  );
  /** Kullanıcı dili kendisi seçtiyse ülke seçimi artık dili değiştirmez. */
  const [langPicked, setLangPicked] = useState(() => resume?.langPicked ?? Boolean(settings.lang));
  // Kaldığı yer bir kez okunur; render sırasında değil, kurulduktan sonra temizlenir.
  useEffect(() => {
    resume = null;
  }, []);

  /** Dili hemen uygular: sonraki adımlar seçilen dilde açılır. */
  const switchLang = (next: Lang, picked: boolean, nextCountry = country) => {
    if (next === lang) return;
    resume = { step: 'locale', country: nextCountry, langPicked: picked };
    // Ayarlara da yaz: Arapça yazı yönü için uygulama yeniden başlarsa seçim kaybolmasın.
    updateSettings({ lang: next, ...(nextCountry ? { country: nextCountry } : {}) });
    void setLang(next);
  };

  const pickLang = (next: Lang) => {
    setLangPicked(true);
    switchLang(next, true);
  };

  const pickCountry = (code: string) => {
    setCountry(code);
    // Dil henüz elle seçilmediyse ülkenin dilini öner (Almanya → Deutsch).
    if (!langPicked) switchLang(suggestedLang(code), false, code);
  };

  const [name, setName] = useState(settings.name ?? '');
  const [sex, setSex] = useState<Sex>('male');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  // Hareketlilik düzeyi haftalık antrenman gününden türetilir (aşağıda).
  const [goal, setGoal] = useState<GoalKey>('lose');
  const [kcalText, setKcalText] = useState('');
  /**
   * Elle girilen makrolar. Boş kaldıkça hesaplanan değer kullanılır; bir
   * şey yazıldığında kalori ya da profil değişse de üzerine yazılmaz.
   */
  const [proteinText, setProteinText] = useState('');
  const [carbsText, setCarbsText] = useState('');
  const [fatText, setFatText] = useState('');
  const [targetWeight, setTargetWeight] = useState('');
  const [pace, setPace] = useState<PaceKey>('steady');
  const [bodyFat, setBodyFat] = useState('');
  const [targetFat, setTargetFat] = useState('');
  const [sportDays, setSportDays] = useState(3);
  const activity: ActivityKey = activityForSportDays(sportDays);
  const activityInfo = ACTIVITIES.find((a) => a.key === activity);
  const [themeScheme, setThemeScheme] = useState<Scheme | null>(null);
  /** Onaylar: kişisel veri ve sağlık uyarısı zorunlu; yapay zekâ izni isteğe bağlı. */
  const [consentPrivacy, setConsentPrivacy] = useState(false);
  const [consentHealth, setConsentHealth] = useState(false);
  const [consentAi, setConsentAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Sakatlık sorusu — Mini metni okuyup programda korunacak bölgeleri önerir. */
  const injury = useInjury(
    emptyInjury({
      text: settings.injuryText,
      cautions: settings.cautions,
      summary: settings.injurySummary,
    })
  );

  const profile = useMemo(() => {
    const a = parseNum(age);
    const h = parseNum(height);
    const w = parseNum(weight);
    if (!a || !h || !w) return null;
    return { age: a, heightCm: h, weightKg: w };
  }, [age, height, weight]);

  /**
   * Girilmişse yağ oranı da hesaba katılır: yağsız kütle bilindiğinde
   * dinlenme harcaması Katch-McArdle ile daha iyi tahmin ediliyor.
   * Alan boş bırakılabilir, o zaman Mifflin-St Jeor kullanılır.
   */
  const bodyFatPct = parseNum(bodyFat) ?? undefined;

  const computed = useMemo(() => {
    if (!profile) return null;
    return buildTargets({ sex, ...profile, activity, goal, pace, bodyFatPct });
  }, [profile, sex, activity, goal, pace, bodyFatPct]);

  const finalKcal = parseNum(kcalText) ?? computed?.kcal ?? 0;

  /** Seçilen kaloriye göre hesaplanan hedefler — makroların "otomatik" karşılığı. */
  const autoTargets = useMemo(() => {
    if (!profile) return null;
    return buildTargets({ sex, ...profile, activity, goal, pace, bodyFatPct, kcalOverride: finalKcal });
  }, [profile, sex, activity, goal, pace, bodyFatPct, finalKcal]);

  /** Kaydedilecek hedefler: elle girilen makrolar hesaplananın üstüne biner. */
  const finalTargets = useMemo(() => {
    if (!autoTargets) return null;
    return {
      ...autoTargets,
      protein: manualGram(proteinText) ?? autoTargets.protein,
      carbs: manualGram(carbsText) ?? autoTargets.carbs,
      fat: manualGram(fatText) ?? autoTargets.fat,
    };
  }, [autoTargets, proteinText, carbsText, fatText]);

  const macrosTouched = !!(proteinText || carbsText || fatText);
  const resetMacros = () => {
    setProteinText('');
    setCarbsText('');
    setFatText('');
  };
  const macroWarn = finalTargets
    ? macroWarning(finalKcal, finalTargets.protein, finalTargets.carbs, finalTargets.fat)
    : null;
  const macroSum = finalTargets
    ? macroKcal(finalTargets.protein, finalTargets.carbs, finalTargets.fat)
    : 0;
  /** Protein kilo başına — kullanıcı girdiği gramın ne demek olduğunu görsün. */
  const proteinPerKg =
    profile && finalTargets
      ? fmt(finalTargets.protein / profile.weightKg, 1)
      : '—';

  const targetKg = parseNum(targetWeight);
  const weeks = useMemo(() => {
    if (!profile || targetKg == null) return null;
    return weeksToTarget(profile.weightKg, targetKg, goal, pace);
  }, [profile, targetKg, goal, pace]);

  const stepIndex = ORDER.indexOf(step);
  const progress = ((stepIndex + 1) / ORDER.length) * 100;

  const next = async () => {
    setError(null);
    Keyboard.dismiss();

    if (step === 'locale') {
      if (!country) {
        setError(t('locale.needCountry'));
        return;
      }
      updateSettings({ country, lang });
      setStep('profile');
      return;
    }

    if (step === 'profile') {
      // Yazılmış ama incelenmemiş sakatlık metni önce Mini'ye gider; sonuç
      // ekranda görünsün diye bu basışta adım ilerlemez.
      if (injuryNeedsReview(injury.value)) {
        await injury.review();
        return;
      }
      if (!profile) {
        setError(t('app.onb.errProfile'));
        return;
      }
      if (profile.age < 14 || profile.age > 100) {
        setError(t('app.onb.errAge'));
        return;
      }
      if (profile.heightCm < 120 || profile.heightCm > 230) {
        setError(t('app.onb.errHeight'));
        return;
      }
      if (profile.weightKg < 35 || profile.weightKg > 300) {
        setError(t('app.onb.errWeight'));
        return;
      }
      setStep('activity');
      return;
    }

    if (step === 'activity') {
      setStep('goal');
      return;
    }

    if (step === 'goal') {
      // Hedef kilo için makul bir başlangıç değeri koyuyoruz; kullanıcı değiştirir
      if (!targetWeight && profile) {
        const suggested =
          goal === 'lose'
            ? profile.weightKg * 0.88
            : goal === 'gain'
            ? profile.weightKg * 1.08
            : goal === 'muscle'
            ? profile.weightKg * 1.04
            : profile.weightKg;
        setTargetWeight(String(Math.round(suggested)));
      }
      if (goal === 'maintain') setPace('steady');
      setStep('goalDetail');
      return;
    }

    if (step === 'goalDetail') {
      if (goal !== 'maintain') {
        const tw = parseNum(targetWeight);
        if (tw == null || tw < 35 || tw > 300) {
          setError(t('app.onb.errTarget'));
          return;
        }
        if (profile) {
          const wrongWay =
            (goal === 'lose' && tw >= profile.weightKg) ||
            ((goal === 'gain' || goal === 'muscle') && tw < profile.weightKg);
          if (wrongWay) {
            setError(goal === 'lose' ? t('app.onb.errTargetLose') : t('app.onb.errTargetGain'));
            return;
          }
        }
      }
      setKcalText(String(buildTargets({ sex, ...profile!, activity, goal, pace, bodyFatPct }).kcal));
      setStep('result');
      return;
    }

    if (step === 'result') {
      if (finalKcal < 1000 || finalKcal > 6000) {
        setError(t('app.onb.errKcal'));
        return;
      }
      setStep('theme');
      return;
    }

    if (step === 'theme') {
      setStep('consent');
      return;
    }

    if (step === 'consent') {
      if (!consentPrivacy || !consentHealth) {
        setError(t('app.onb.consentNeeded'));
        return;
      }
      finish();
      return;
    }

    finish();
  };

  const back = () => {
    setError(null);
    setStep(ORDER[Math.max(0, stepIndex - 1)]);
  };

  const finish = () => {
    if (!profile || !finalTargets) return;
    if (finalKcal < 1000 || finalKcal > 6000) {
      setError(t('app.onb.errKcal'));
      return;
    }

    updateSettings({
      name: name.trim(),
      age: profile.age,
      sex,
      activity,
      goal,
      heightCm: profile.heightCm,
      targetWeight: parseNum(targetWeight) ?? Math.round(profile.weightKg),
      pace,
      weeklySportGoal: sportDays,
      ...(parseNum(bodyFat) != null ? { currentBodyFat: parseNum(bodyFat) } : {}),
      ...(parseNum(targetFat) != null ? { targetBodyFat: parseNum(targetFat) } : {}),
      waterGoalMl: Math.round(profile.weightKg * 35),
      lang,
      ...(country ? { country } : {}),
      injuryText: injury.value.text.trim() || undefined,
      cautions: injury.value.cautions,
      injurySummary: injury.value.summary || undefined,
      onboardedAt: new Date().toISOString(),
      consentAt: new Date().toISOString(),
      aiConsent: consentAi,
      ...(themeScheme ? { themeBg: themeScheme } : {}),
    });

    // Tema uygulama kökünü tazeliyor; kurulum bittiği için sorun olmuyor.
    if (themeScheme) setScheme(themeScheme);

    setPlan({
      targets: {
        kcal: finalTargets.kcal,
        protein: finalTargets.protein,
        carbs: finalTargets.carbs,
        fat: finalTargets.fat,
        fiber: finalTargets.fiber,
        satFat: finalTargets.satFat,
        salt: finalTargets.salt,
        water: finalTargets.water,
      },
      weekMenu: [],
      program: [],
      cardio: [],
      cardioNotes: [],
      shopping: [],
      notes: [],
      createdAt: todayKey(),
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.top, { paddingTop: insets.top + 14 }]}>
        <View style={s.barTrack}>
          <View style={[s.barFill, { width: `${progress}%` }]} />
        </View>
        <Text style={s.stepLabel}>
          {stepIndex + 1} / {ORDER.length}
        </Text>
      </View>

      <KeyboardScroll
        contentContainerStyle={{ padding: 20, paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {step === 'goalDetail' && (
          <View>
            <Text style={s.title}>{t('app.onb.detailTitle')}</Text>
            <Muted style={s.sub}>
              {goal === 'maintain'
                ? t('app.onb.detailSubMaintain')
                : t('app.onb.detailSub')}
            </Muted>

            {goal !== 'maintain' && (
              <Card style={{ marginTop: 18 }}>
                <Field
                  label={goal === 'lose' ? t('app.onb.targetDown') : t('app.onb.targetUp')}
                  value={targetWeight}
                  onChangeText={setTargetWeight}
                  keyboardType="decimal-pad"
                  suffix="kg"
                />
                <Muted style={{ marginTop: 8 }}>
                  {profile
                    ? t('app.onb.nowDiff', {
                        now: fmt(profile.weightKg, 1).replace(/[.,]0$/, ''),
                        diff:
                          parseNum(targetWeight) != null
                            ? fmt(Math.abs(parseNum(targetWeight)! - profile.weightKg), 1) + ' kg'
                            : '—',
                      })
                    : t('app.onb.enterWeightFirst')}
                </Muted>
              </Card>
            )}

            {(goal === 'muscle' || goal === 'lose' || goal === 'gain') && (
              <Card style={{ marginTop: 12 }}>
                <Row>
                  <Field
                    label={t('app.onb.currentFat')}
                    value={bodyFat}
                    onChangeText={setBodyFat}
                    keyboardType="decimal-pad"
                    suffix="%"
                    placeholder={t('app.onb.currentFatPlaceholder')}
                  />
                  <Field
                    label={t('app.onb.targetFat')}
                    value={targetFat}
                    onChangeText={setTargetFat}
                    keyboardType="decimal-pad"
                    suffix="%"
                    placeholder={t('common.optional')}
                  />
                </Row>
                <Muted style={{ marginTop: 10, lineHeight: 18 }}>
                  {BODY_FAT_RANGES[sex].map((r) => `${r.label} ${r.range}`).join(' · ')}
                </Muted>
                <Muted style={{ marginTop: 6, color: colors.textFaint, fontSize: 11.5 }}>
                  {t('app.onb.fatNote')}
                </Muted>
              </Card>
            )}

            <Text style={s.label}>{t('app.onb.paceTitle')}</Text>
            {PACES[goal].map((o) => (
              <Pressable
                key={o.key}
                onPress={() => setPace(o.key)}
                style={[s.option, pace === o.key && s.optionOn]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[s.optionTitle, pace === o.key && { color: colors.accent }]}>
                    {o.label}
                  </Text>
                  <Text style={s.optionHint}>{o.hint}</Text>
                </View>
                <View style={[s.radio, pace === o.key && s.radioOn]} />
              </Pressable>
            ))}

            {goal !== 'maintain' && weeks != null && (
              <Card tone="accent" style={{ marginTop: 18 }}>
                <Text style={s.label}>{t('app.onb.estimate')}</Text>
                <Text style={s.estimate}>{durationText(weeks)}</Text>
                <Muted style={{ marginTop: 6 }}>{t('app.onb.estimateNote')}</Muted>
              </Card>
            )}
          </View>
        )}

        {step === 'locale' && (
          <View>
            <Text style={s.title}>{t('locale.title')}</Text>
            <Muted style={s.sub}>{t('locale.sub')}</Muted>
            <LocalePicker country={country} lang={lang} onCountry={pickCountry} onLang={pickLang} />
            <Muted style={{ marginTop: 12, fontSize: 11.5, color: colors.textFaint }}>
              {t('locale.rtlNote')}
            </Muted>
          </View>
        )}

        {step === 'profile' && (
          <View>
            <Text style={s.title}>{t('app.onb.profileTitle')}</Text>
            <Muted style={s.sub}>{t('app.onb.profileSub')}</Muted>

            <Card style={{ marginTop: 18 }}>
              <Field
                label={t('app.settings.name')}
                value={name}
                onChangeText={setName}
                placeholder={t('app.settings.namePlaceholder')}
              />

              <Text style={s.label}>{t('app.onb.sex')}</Text>
              <Row>
                {(['male', 'female'] as Sex[]).map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => setSex(k)}
                    style={[s.pick, sex === k && s.pickOn, { flex: 1 }]}
                  >
                    <Text style={[s.pickText, sex === k && s.pickTextOn]}>
                      {k === 'male' ? t('app.onb.male') : t('app.onb.female')}
                    </Text>
                  </Pressable>
                ))}
              </Row>

              <Row style={{ marginTop: 14 }}>
                <Field
                  label={t('app.onb.age')}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="number-pad"
                  placeholder="25"
                />
                <Field
                  label={t('app.settings.height')}
                  value={height}
                  onChangeText={setHeight}
                  keyboardType="number-pad"
                  placeholder="175"
                />
                <Field
                  label={t('app.onb.weight')}
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="decimal-pad"
                  placeholder="80"
                />
              </Row>
            </Card>

            <Card style={{ marginTop: 12 }}>
              <Text style={s.cardTitle}>{t('injury.title')}</Text>
              <Muted style={{ marginTop: 4, marginBottom: 10, lineHeight: 18 }}>{t('injury.sub')}</Muted>
              <InjuryCard state={injury} />
            </Card>
          </View>
        )}

        {step === 'activity' && (
          <View>
            <Text style={s.title}>{t('app.onb.activityTitle')}</Text>
            <Muted style={s.sub}>{t('app.onb.activitySubDays')}</Muted>
            <Text style={[s.label, { marginTop: 18 }]}>{t('app.onb.sportDays')}</Text>
            <Row style={{ flexWrap: 'wrap' }}>
              {SPORT_DAYS.map((n) => (
                <Chip
                  key={n}
                  label={n === 0 ? t('app.onb.sportNone') : t('app.onb.sportN', { n })}
                  active={sportDays === n}
                  onPress={() => setSportDays(n)}
                />
              ))}
            </Row>
            {activityInfo ? (
              <Card tone="accent" style={{ marginTop: 18 }}>
                <Text style={s.label}>{t('app.onb.activityLevel')}</Text>
                <Text style={s.estimate}>{activityInfo.label}</Text>
                <Muted style={{ marginTop: 6 }}>{activityInfo.hint}</Muted>
              </Card>
            ) : null}
          </View>
        )}

        {step === 'goal' && (
          <View>
            <Text style={s.title}>{t('app.onb.goalTitle')}</Text>
            <Muted style={s.sub}>{t('app.onb.goalSub')}</Muted>
            <View style={{ marginTop: 18 }}>
              {GOALS.map((g) => (
                <Pressable
                  key={g.key}
                  onPress={() => setGoal(g.key)}
                  style={[s.option, goal === g.key && s.optionOn]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[s.optionTitle, goal === g.key && { color: colors.accent }]}>
                      {g.label}
                    </Text>
                    <Text style={s.optionHint}>{g.hint}</Text>
                  </View>
                  <View style={[s.radio, goal === g.key && s.radioOn]} />
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {step === 'result' && profile && computed && autoTargets && finalTargets && (
          <View>
            <Text style={s.title}>{t('app.onb.resultTitle')}</Text>
            <Muted style={s.sub}>{t('app.onb.resultSub')}</Muted>

            <Card tone="accent" style={{ marginTop: 18 }}>
              <Text style={s.label}>{t('app.onb.dailyKcal')}</Text>
              <Row style={{ alignItems: 'flex-end' }}>
                <Field
                  value={kcalText}
                  onChangeText={setKcalText}
                  keyboardType="number-pad"
                  suffix="kcal"
                  accessibilityLabel={t('app.onb.dailyKcalA11y')}
                  style={{ fontSize: 24, fontWeight: '800', paddingVertical: 12 }}
                />
              </Row>
              <Muted style={{ marginTop: 10 }}>
                {weeklyChangeText(goal, finalKcal, computed.tdee)}
              </Muted>
            </Card>

            {/* Makrolar: boşken hesaplanan değer görünür, elle yazılan korunur */}
            <Card style={{ marginTop: 12 }}>
              <Row style={{ alignItems: 'center' }}>
                <Text style={[s.label, { marginTop: 0, marginBottom: 0 }]}>{t('app.onb.macros')}</Text>
                <View style={{ flex: 1 }} />
                {macrosTouched ? (
                  <Pressable
                    onPress={resetMacros}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('app.onb.resetMacrosA11y')}
                  >
                    <Text style={s.resetLink}>{t('app.onb.resetMacros')}</Text>
                  </Pressable>
                ) : null}
              </Row>

              <Row style={{ marginTop: 10 }}>
                <Field
                  label={t('app.onb.protein')}
                  value={proteinText || String(autoTargets.protein)}
                  onChangeText={setProteinText}
                  keyboardType="number-pad"
                  suffix="g"
                  accessibilityLabel={t('app.onb.proteinA11y')}
                  accessibilityHint={macroHint(proteinText)}
                />
                <Field
                  label={t('app.onb.carbs')}
                  value={carbsText || String(autoTargets.carbs)}
                  onChangeText={setCarbsText}
                  keyboardType="number-pad"
                  suffix="g"
                  accessibilityLabel={t('app.onb.carbsA11y')}
                  accessibilityHint={macroHint(carbsText)}
                />
              </Row>
              <Row style={{ marginTop: 12 }}>
                <Field
                  label={t('app.onb.fat')}
                  value={fatText || String(autoTargets.fat)}
                  onChangeText={setFatText}
                  keyboardType="number-pad"
                  suffix="g"
                  accessibilityLabel={t('app.onb.fatA11y')}
                  accessibilityHint={macroHint(fatText)}
                />
                <View style={{ flex: 1 }} />
              </Row>

              <Muted style={{ marginTop: 10, lineHeight: 18 }}>
                {t('app.onb.macroSummary', {
                  perKg: proteinPerKg,
                  kg: fmt(profile.weightKg, 1).replace(/[.,]0$/, ''),
                  sum: Math.round(macroSum),
                })}
              </Muted>

              {macroWarn ? <MacroAlert text={macroWarn} /> : null}
            </Card>

            <Card style={{ marginTop: 12 }}>
              <Line label={t('app.onb.bmr')} value={`${computed.bmr} kcal`} />
              <Line label={t('app.onb.tdee')} value={`${computed.tdee} kcal`} />
              <Line label={t('app.onb.waterGoal')} value={targetText(finalTargets.water)} />
              <Muted style={{ marginTop: 10 }}>{t('app.onb.resultNote')}</Muted>
            </Card>
          </View>
        )}

        {step === 'theme' && (
          <View>
            <Text style={s.title}>{t('app.onb.themeTitle')}</Text>
            <Muted style={s.sub}>{t('app.onb.themeSub')}</Muted>
            <View style={{ marginTop: 18 }}>
              <ThemePicker selectionOnly compact onChange={setThemeScheme} />
            </View>
          </View>
        )}

        {step === 'consent' && (
          <View>
            <Text style={s.title}>{t('app.onb.consentTitle')}</Text>
            <Muted style={s.sub}>{t('app.onb.consentSub')}</Muted>
            <View style={{ marginTop: 16, gap: 12 }}>
              <ConsentRow checked={consentPrivacy} onToggle={() => setConsentPrivacy((v) => !v)} text={t('app.onb.consentPrivacy')} />
              <ConsentRow checked={consentHealth} onToggle={() => setConsentHealth((v) => !v)} text={t('app.onb.consentHealth')} />
              <ConsentRow checked={consentAi} onToggle={() => setConsentAi((v) => !v)} text={t('app.onb.consentAi')} />
            </View>
          </View>
        )}

        {error ? (
          <Text style={s.error} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
      </KeyboardScroll>
      {/* Sayı klavyesinde "enter" yok — kapatma yolu bırakılıyor */}
      <KeyboardDoneBar />

      <View style={[s.bottom, { paddingBottom: padBottom }]}>
        <Row>
          {stepIndex > 0 && (
            <Button title={t('common.back')} variant="ghost" onPress={back} style={{ flex: 1 }} />
          )}
          <Button
            title={step === 'consent' ? t('app.onb.consentAccept') : t('common.continue')}
            onPress={next}
            style={{ flex: 2 }}
          />
        </Row>
        {step === 'theme' && (
          <Muted style={{ marginTop: 10, textAlign: 'center', fontSize: 11.5 }}>
            {t('app.onb.tourNote')}
          </Muted>
        )}
      </View>
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.line}>
      <Text style={s.lineLabel}>{label}</Text>
      <Text style={s.lineValue}>{value}</Text>
    </View>
  );
}

const s = themedStyles((colors) => ({
  top: { paddingHorizontal: 20, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  barTrack: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.bgElevated },
  barFill: { height: 4, borderRadius: 2, backgroundColor: colors.accent },
  stepLabel: { color: colors.textFaint, fontSize: 11, fontWeight: '700' },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  sub: { marginTop: 8, lineHeight: 20 },
  estimate: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 2 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  label: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 8,
  },
  pick: {
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
  },
  pickOn: { borderColor: colors.accent, backgroundColor: 'rgba(56,189,248,0.12)' },
  pickText: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  pickTextOn: { color: colors.accent },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: 10,
  },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.cardAlt },
  optionTitle: { color: colors.text, fontSize: 15.5, fontWeight: '700' },
  optionHint: { color: colors.textFaint, fontSize: 12, marginTop: 3 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
  },
  radioOn: { borderColor: colors.accent, borderWidth: 6 },
  resetLink: { color: colors.accent, fontSize: 12.5, fontWeight: '700' },
  /** Makro tutarsızlığı uyarısı — kenarlık uyarı renginde, metin her zaman yazılı. */
  warnBox: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    padding: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.warn,
    backgroundColor: colors.cardAlt,
  },
  warnMark: { color: colors.warn, fontSize: 14, fontWeight: '800' },
  warnText: { flex: 1, color: colors.text, fontSize: 12.5, lineHeight: 18 },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  lineLabel: { color: colors.textDim, fontSize: 13.5 },
  lineValue: { color: colors.text, fontSize: 13.5, fontWeight: '700' },
  error: { color: colors.bad, fontSize: 13, fontWeight: '600', marginTop: 16, lineHeight: 19 },
  bottom: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bgElevated,
  },
  skip: { color: colors.textFaint, fontSize: 13, textAlign: 'center', fontWeight: '600' },
}));

/** Onay satırı: kutucuk + metin. Ekran okuyucuya işaretli durum bildirir. */
function ConsentRow({ checked, onToggle, text }: { checked: boolean; onToggle: () => void; text: string }) {
  return (
    <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked }} style={cs.row}>
      <View style={[cs.box, checked && cs.boxOn]}>{checked ? <Text style={cs.tick}>✓</Text> : null}</View>
      <Text style={cs.text}>{text}</Text>
    </Pressable>
  );
}

const cs = themedStyles((colors) => ({
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.textDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tick: { color: colors.onAccent, fontSize: 15, fontWeight: '800' },
  text: { color: colors.text, fontSize: 14.5, lineHeight: 21, flex: 1, minWidth: 0 },
}));
