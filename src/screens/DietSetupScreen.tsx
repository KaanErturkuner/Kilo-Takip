import React, { useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CalorieBar, { goalBand, zoneLabel, zoneOf } from '../components/CalorieBar';
import KeyboardScroll from '../components/KeyboardScroll';
import MacroSheet from '../components/MacroSheet';
import { Button, Card, Chip, DismissBackdrop, Field, KeyboardDoneBar, Muted, Row } from '../components/ui';
import {
  DEFAULT_DIET_OPTIONS,
  generateWeekMenu,
  MealCount,
  menuAverages,
  parseMenuText,
  shoppingFromMenu,
} from '../dietGen';
import {
  DIET_STYLES,
  DietStyle,
  visibleFoods,
  GENERATED_KINDS,
  KIND_LABELS,
  KIND_ORDER,
  Restriction,
  RESTRICTIONS,
} from '../foods';
import { mealLabel } from '../dietLog';
import { foodLine, foodName } from '../foods';
import { analyzeDietPrefs, PrefCatalog, PrefItem, PrefMatch } from '../dietPrefs';
import { getLocale, t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import { targetText } from '../onboarding';
import { useStore } from '../store';
import { GOAL_PRESETS, mlLabel, WATER_GOAL_MAX, WATER_GOAL_MIN } from '../water';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { MenuDay } from '../types';
import { parseNum, shortDayName } from '../utils';
import MenuEditorScreen from './MenuEditorScreen';

/**
 * Kurulumda seçilebilen öğün sayıları: tek seçim, varsayılan 3. Üretici
 * (`dietGen.ts → LAYOUTS`) yalnızca 3–6 öğünü biliyor; 1–2 öğün elle kurulur.
 */
type MealChoice = 1 | 2 | 3 | 4;
const MEAL_CHOICES: MealChoice[] = [1, 2, 3, 4];
const DEFAULT_MEALS: MealChoice = 3;
/** Bu değerin altındaki kalori girişi "Emin misin?" penceresi açar (tasarım eşiği). */
const KCAL_WARN_BELOW = 1000;
/** Girilebilecek en yüksek kalori (geçersiz girdiyi engellemek için). */
const KCAL_LIMIT = 6000;
/**
 * Kayda yazılan öğün adları — anahtar olarak Türkçe kalır (bildirim saati ve
 * besin süzgeci bu adlara bakar). Ekranda `mealLabel` ile çevrilir.
 */
const MEAL_NAMES = ['Kahvaltı', 'Öğle', 'Ara öğün', 'Akşam', 'İkindi', 'Gece'];

/**
 * Boş haftadaki öğün adları. 1–2 öğünde adların içinde "öğle/akşam"
 * geçiyor; düzenleyici besin havuzunu buna bakarak ana öğün olarak süzüyor.
 */
const mealNamesFor = (n: MealChoice): string[] =>
  n === 1
    ? ['Akşam (tek öğün)']
    : n === 2
      ? ['Öğle (ilk öğün)', 'Akşam (ikinci öğün)']
      : Array.from({ length: n }, (_, i) => MEAL_NAMES[i] ?? `Öğün ${i + 1}`);

/** 1–2 öğünün ne anlama geldiğini anlatan ipuçlarının sözlük anahtarları. */
const FASTING_HINTS: Partial<Record<MealChoice, string>> = {
  1: 'diet.setup.fasting1',
  2: 'diet.setup.fasting2',
};

/** Alerji ve sağlık nedeni olarak sorulan kısıtlar (yapısal seçim, Mini'ye gitmez). */
const ALLERGY_KEYS: Restriction[] = ['lactoseFree', 'glutenFree', 'nutFree'];

/** Makro kalorileri: protein 4, karbonhidrat 4, yağ 9 kcal/g. */
const KCAL_PER_G = { protein: 4, carbs: 4, fat: 9 } as const;

/**
 * Enerji tutarlılığı sınırı: `protein×4 + karb.×4 + yağ×9` beyan edilen
 * kalorinin ±%15'i içinde kalmalı. Kaynak: knowledge/beslenme.md §8
 * "Enerji tutarlılığı" satırı.
 */
const MACRO_TOLERANCE = 0.15;

/** Protein g/kg: tek ondalık, dilin ayırıcısıyla (Türkçede "1,8"). */
function oneDecimal(n: number): string {
  try {
    return new Intl.NumberFormat(getLocale(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(n);
  } catch {
    return n.toFixed(1).replace('.', ',');
  }
}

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
  return t('diet.setup.macroWarn', {
    sum: Math.round(sum),
    kcal,
    diff: `${diff > 0 ? '+' : '-'}${Math.abs(diff)}`,
    limit,
  });
}

/** Mini eşleşmesinin okunur adı. */
function matchLabel(m: PrefMatch): string {
  if (m.type === 'restriction') return RESTRICTIONS.find((r) => r.key === m.key)?.label ?? m.key;
  const f = visibleFoods().find((x) => x.id === m.id);
  return f ? foodName(f) : m.id;
}

/** Makro tutarsızlığı uyarısı — renk tek başına bilgi taşımasın diye metinli. */
function MacroAlert({ text }: { text: string }) {
  return (
    <View
      style={s.warnBox}
      accessibilityRole="alert"
      accessibilityLabel={t('diet.setup.warnA11y', { text })}
    >
      <Text style={s.warnMark}>!</Text>
      <Text style={s.warnText}>{text}</Text>
    </View>
  );
}

/** Özet satırı: solda etiket, sağda değer. */
function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 }}>
      <Text style={s.avgLabel}>{label}</Text>
      <Text style={s.sumValue}>{value}</Text>
    </Row>
  );
}

/** Yapıştırma alanındaki örnek — dil değişince güncel kalsın diye çağrıda üretilir. */
const sample = () => t('diet.setup.sample');

type Mode = 'generate' | 'build' | 'paste';

export default function DietSetupScreen({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const padSheet = useKeyboardPad(insets.bottom + 12);
  const padWater = useKeyboardPad(insets.bottom + 16);
  const { plan, setPlan, settings, updateSettings, weights } = useStore();

  const [mode, setMode] = useState<Mode>('generate');
  const [text, setText] = useState('');
  // Öğün sayısı tek seçim (1–4); mod değişse de değişmez.
  const [mealCount, setMealCount] = useState<MealChoice>(DEFAULT_MEALS);
  const [style, setStyle] = useState<DietStyle>('balanced');
  const [restrictions, setRestrictions] = useState<Restriction[]>([]);
  const [dislikes, setDislikes] = useState<string[]>([]);
  const [quickOnly, setQuickOnly] = useState(false);
  const [sweetSnacks, setSweetSnacks] = useState(false);
  const [dislikeOpen, setDislikeOpen] = useState(false);
  const [dislikeQuery, setDislikeQuery] = useState('');
  /** Kalori girişi (boşsa kayıtlı hedef gösterilir) ve onay bekleyen düşük değer. */
  const [kcalDraft, setKcalDraft] = useState('');
  const [kcalPending, setKcalPending] = useState<number | null>(null);
  /** Mini'ye giden tercih metni, çözümlenen maddeler ve yalnızca onaylananlar. */
  const [prefText, setPrefText] = useState('');
  const [prefItems, setPrefItems] = useState<PrefItem[] | null>(null);
  const [prefApproved, setPrefApproved] = useState<string[]>([]);
  const [prefBusy, setPrefBusy] = useState(false);
  const [prefError, setPrefError] = useState<string | null>(null);

  const [preview, setPreview] = useState<MenuDay[] | null>(null);
  const [openDay, setOpenDay] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [macroOpen, setMacroOpen] = useState(false);
  /** Su hedefi icin "kendin gir" penceresi. */
  const [waterOpen, setWaterOpen] = useState(false);
  const [waterText, setWaterText] = useState("");
  /**
   * Elle girilen makrolar. Alan boşken kayıtlı hedef görünür; yazılan değer
   * alandan çıkıldığında plana işlenir.
   */
  const [macroDraft, setMacroDraft] = useState({ protein: '', carbs: '', fat: '' });

  const targets = plan?.targets;
  const averages = useMemo(() => (preview ? menuAverages(preview) : null), [preview]);

  /** Son tartı — protein hedefinin kg başına karşılığı için. */
  const currentKg = weights.length ? weights[weights.length - 1].kg : undefined;

  /** Elle girilen makrolar kayıtlı hedefin üstüne biner. */
  const editedTargets = useMemo(() => {
    if (!targets) return undefined;
    return {
      ...targets,
      protein: manualGram(macroDraft.protein) ?? targets.protein,
      carbs: manualGram(macroDraft.carbs) ?? targets.carbs,
      fat: manualGram(macroDraft.fat) ?? targets.fat,
    };
  }, [targets, macroDraft]);

  /** Mini'de onaylanan ve bilinen bir karşılığa eşleşen maddeler. */
  const approvedItems = (prefItems ?? []).filter((i) => i.match !== null && prefApproved.includes(i.id));
  const approvedRestrictions: Restriction[] = [];
  const approvedFoodIds: string[] = [];
  for (const i of approvedItems) {
    if (i.match?.type === 'restriction') approvedRestrictions.push(i.match.key);
    else if (i.match?.type === 'food') approvedFoodIds.push(i.match.id);
  }
  /** Üretime giden kısıtlar: elle seçilenler ve onaylı Mini maddeleri. */
  const effRestrictions = Array.from(new Set<Restriction>([...restrictions, ...approvedRestrictions]));
  const effDislikes = Array.from(new Set<string>([...dislikes, ...approvedFoodIds]));

  const options = {
    ...DEFAULT_DIET_OPTIONS,
    // Üretici 3–6 öğün biliyor; 1–2 öğünde üretim yapılmaz (elle kur önerilir).
    mealCount: (mealCount === 4 ? 4 : 3) as MealCount,
    restrictions: effRestrictions,
    style,
    dislikes: effDislikes,
    quickOnly,
    sweetSnacks,
  };

  const toggle = <T,>(list: T[], value: T, set: (v: T[]) => void) =>
    set(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

  const dislikeList = useMemo(() => {
    const q = dislikeQuery.trim().toLocaleLowerCase('tr-TR');
    // Sevmediklerin yalnızca menüye girebilen kategorilerden seçilir
    const matching = visibleFoods().filter(
      (f) =>
        GENERATED_KINDS.includes(f.kind) &&
        (!q || f.name.toLocaleLowerCase('tr-TR').includes(q))
    );
    return KIND_ORDER.map((k) => ({ kind: k, items: matching.filter((f) => f.kind === k) })).filter(
      (g) => g.items.length > 0
    );
  }, [dislikeQuery]);

  const parse = () => {
    Keyboard.dismiss();
    const parsed = parseMenuText(text);
    if (parsed.length === 0) {
      Alert.alert(t('diet.unreadable'), t('diet.setup.unreadableMsg'));
      return;
    }
    setPreview(parsed);
    setOpenDay(0);
  };

  /**
   * Alanlardaki makroları plana yazar ve alanları boşaltır — böylece
   * kutular yeniden kayıtlı hedefi gösterir.
   */
  const commitMacros = () => {
    if (!plan || !editedTargets) return;
    const saved = plan.targets;
    const changed =
      editedTargets.protein !== saved.protein ||
      editedTargets.carbs !== saved.carbs ||
      editedTargets.fat !== saved.fat;
    if (changed) setPlan({ ...plan, targets: editedTargets });
    setMacroDraft({ protein: '', carbs: '', fat: '' });
  };

  const build = () => {
    if (!editedTargets || mealCount < 3) return;
    commitMacros();
    setPreview(generateWeekMenu(editedTargets, options));
    setOpenDay(0);
  };

  const persist = (menu: MenuDay[]) => {
    if (!plan) return;
    // Hedefler menüyle aynı çağrıda yazılıyor; alanlarda yazan makro kaybolmasın
    setPlan({
      ...plan,
      targets: editedTargets ?? plan.targets,
      weekMenu: menu,
      shopping: shoppingFromMenu(menu),
    });
    setMacroDraft({ protein: '', carbs: '', fat: '' });
    Alert.alert(t('diet.setup.ready'), t('diet.setup.readyMsg'), [
      { text: t('common.ok'), onPress: onClose },
    ]);
  };

  /**
   * Düzenleyiciye boş bir hafta verir — sıfırdan kuranlar için. Gün adı,
   * `kind` ve öğün adları kayda girer; Türkçe kalır, ekranda çevrilir.
   */
  const emptyWeek = (): MenuDay[] =>
    ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'].map((d) => ({
      day: d,
      kind: 'Kendi menün',
      meals: mealNamesFor(mealCount).map((name) => ({ name, items: [] })),
    }));

  /** Kalori girişi: geçerli bir sayı mı, hangi değer. */
  const kcalParsed = kcalDraft.trim() ? parseNum(kcalDraft) : undefined;
  const kcalNumber =
    kcalParsed !== undefined && Number.isFinite(kcalParsed) && kcalParsed >= 1 && kcalParsed <= KCAL_LIMIT
      ? Math.round(kcalParsed)
      : null;

  /** Kalori hedefini planda yazar; makro alanlarındaki taslak da bu çağrıda işlenir. */
  const applyKcal = (kcal: number) => {
    if (!plan || !editedTargets) return;
    setPlan({ ...plan, targets: { ...editedTargets, kcal } });
    setMacroDraft({ protein: '', carbs: '', fat: '' });
    setKcalDraft('');
  };

  /** Uygula: 1000 kcal altında "Emin misin?" penceresi, diğerlerinde doğrudan kaydet. */
  const requestKcal = () => {
    if (kcalNumber == null) return;
    if (kcalNumber < KCAL_WARN_BELOW) {
      setKcalPending(kcalNumber);
      return;
    }
    applyKcal(kcalNumber);
  };

  /** Mini'ye gönderilecek katalog: yalnızca bilinen kısıtlar ve menüye girebilen besinler. */
  const prefCatalog = (): PrefCatalog => ({
    restrictions: RESTRICTIONS.map((r) => ({ key: r.key, label: r.label })),
    foods: visibleFoods()
      .filter((f) => GENERATED_KINDS.includes(f.kind))
      .map((f) => ({ id: f.id, name: foodName(f) })),
  });

  /** Tercih metni boşsa hiçbir şey gönderilmez; menü yine kurulabilir. */
  const sendPrefs = async () => {
    const value = prefText.trim();
    if (!value || prefBusy) return;
    setPrefBusy(true);
    setPrefError(null);
    try {
      const items = await analyzeDietPrefs(value, prefCatalog());
      setPrefItems(items);
      setPrefApproved([]);
    } catch (e) {
      // Metin taslakta kalır; kullanıcı yeniden deneyebilir.
      setPrefError(e instanceof Error ? e.message : t('common.offline'));
    } finally {
      setPrefBusy(false);
    }
  };

  const toggleApprove = (id: string) =>
    setPrefApproved((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  /** Metin değişince önceki sonuç ve onaylar geçersiz: onay bir metne bağlıdır. */
  const changePrefText = (v: string) => {
    setPrefText(v);
    setPrefItems(null);
    setPrefApproved([]);
    setPrefError(null);
  };

  if (!targets) {
    return (
      <View style={[s.wrap, { paddingTop: insets.top + 20 }]}>
        <Text style={s.title}>{t('diet.setup.needTargets')}</Text>
        <Muted style={{ marginTop: 8 }}>{t('diet.setup.needTargetsMsg')}</Muted>
        <Button title={t('common.close')} variant="soft" onPress={onClose} style={{ marginTop: 20 }} />
      </View>
    );
  }

  /** Ekranda geçerli olan hedefler: alanlarda yazan değerler dahil. */
  const eff = editedTargets ?? targets;
  const macroWarn = macroWarning(eff.kcal, eff.protein, eff.carbs, eff.fat);
  const proteinPerKg = currentKg ? oneDecimal(eff.protein / currentKg) : null;
  const band = goalBand(targets.kcal);
  const barValue = kcalNumber ?? targets.kcal;

  if (editorOpen) {
    return (
      <MenuEditorScreen
        initial={preview ?? (plan?.weekMenu?.length ? plan.weekMenu : emptyWeek())}
        targets={eff}
        onSave={(menu) => {
          setEditorOpen(false);
          persist(menu);
        }}
        onClose={() => setEditorOpen(false)}
      />
    );
  }

  const dietRestrictions = RESTRICTIONS.filter((r) => !ALLERGY_KEYS.includes(r.key));
  const allergyRestrictions = RESTRICTIONS.filter((r) => ALLERGY_KEYS.includes(r.key));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.top, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={onClose} hitSlop={10}>
          <Text style={s.topAction}>{t('common.close')}</Text>
        </Pressable>
        <Text style={s.topTitle}>{t('diet.setup.title')}</Text>
        <View style={{ width: 44 }} />
      </View>

      <KeyboardScroll
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 30 }}
        showsVerticalScrollIndicator={false}
      >
        <Card tone="accent">
          <Row style={{ alignItems: 'center' }}>
            <Text style={s.label}>{t('diet.setup.yourTarget')}</Text>
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={() => setMacroOpen(true)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('diet.setup.editKcalA11y')}
            >
              <Text style={s.editLink}>{t('diet.setup.editKcal')}</Text>
            </Pressable>
          </Row>

          <Field
            label={t('dietv2.kcal.label')}
            value={kcalDraft || String(targets.kcal)}
            onChangeText={setKcalDraft}
            keyboardType="number-pad"
            suffix="kcal"
            accessibilityLabel={t('dietv2.kcal.a11y')}
            accessibilityHint={t('diet.setup.clearHint')}
            style={{ marginTop: 10 }}
          />

          <CalorieBar value={barValue} target={targets.kcal} />

          {kcalNumber != null ? (
            <Muted style={{ marginTop: 10, lineHeight: 18 }}>
              {t('dietv2.kcal.status', { kcal: Math.round(kcalNumber).toLocaleString(getLocale()), zone: zoneLabel(zoneOf(kcalNumber, targets.kcal)) })}
            </Muted>
          ) : kcalDraft.trim() ? (
            <Muted style={{ marginTop: 10, lineHeight: 18 }}>{t('dietv2.kcal.invalid')}</Muted>
          ) : null}
          <Muted style={{ marginTop: 4, lineHeight: 18 }}>
            {t('dietv2.kcal.bandNote', { low: band.low.toLocaleString(getLocale()), high: band.high.toLocaleString(getLocale()) })}
          </Muted>
          <Button
            title={t('dietv2.kcal.apply')}
            variant="soft"
            disabled={kcalNumber == null}
            onPress={requestKcal}
            style={{ marginTop: 10 }}
          />

          {/* Üç makro burada da elle değiştirilebilir; boş alan kayıtlı hedefe döner */}
          <Row style={{ marginTop: 12 }}>
            <Field
              label={t('diet.field.protein')}
              value={macroDraft.protein || String(targets.protein)}
              onChangeText={(v) => setMacroDraft((d) => ({ ...d, protein: v }))}
              onBlur={commitMacros}
              keyboardType="number-pad"
              suffix="g"
              accessibilityLabel={t('diet.setup.proteinA11y')}
              accessibilityHint={t('diet.setup.clearHint')}
            />
            <Field
              label={t('diet.field.carbs')}
              value={macroDraft.carbs || String(targets.carbs)}
              onChangeText={(v) => setMacroDraft((d) => ({ ...d, carbs: v }))}
              onBlur={commitMacros}
              keyboardType="number-pad"
              suffix="g"
              accessibilityLabel={t('diet.setup.carbsA11y')}
              accessibilityHint={t('diet.setup.clearHint')}
            />
          </Row>
          <Row style={{ marginTop: 10 }}>
            <Field
              label={t('diet.field.fat')}
              value={macroDraft.fat || String(targets.fat)}
              onChangeText={(v) => setMacroDraft((d) => ({ ...d, fat: v }))}
              onBlur={commitMacros}
              keyboardType="number-pad"
              suffix="g"
              accessibilityLabel={t('diet.setup.fatA11y')}
              accessibilityHint={t('diet.setup.clearHint')}
            />
            <View style={{ flex: 1 }} />
          </Row>

          <Muted style={{ marginTop: 10, lineHeight: 18 }}>
            {proteinPerKg ? t('diet.setup.proteinPerKg', { v: proteinPerKg }) : ''}
            {t('diet.setup.macroSum', {
              kcal: Math.round(macroKcal(eff.protein, eff.carbs, eff.fat)),
            })}
          </Muted>

          {macroWarn ? <MacroAlert text={macroWarn} /> : null}
        </Card>

        {/* Su hedefi burada sorulur; su ekranı bu değeri kullanır. */}
        <Card style={{ marginTop: 12 }}>
          <Text style={s.label}>{t('diet.setup.waterGoal')}</Text>
          <Row style={{ marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {GOAL_PRESETS.map((g) => (
              <Chip
                key={g}
                label={mlLabel(g)}
                active={settings.waterGoalMl === g}
                onPress={() => updateSettings({ waterGoalMl: g })}
              />
            ))}
            <Chip
              label={t('diet.setup.custom')}
              active={!GOAL_PRESETS.includes(settings.waterGoalMl)}
              onPress={() => {
                setWaterText(String(settings.waterGoalMl));
                setWaterOpen(true);
              }}
            />
          </Row>
          <Muted style={{ marginTop: 8, lineHeight: 18 }}>
            {t('diet.setup.waterNow', {
              now: mlLabel(settings.waterGoalMl),
              suggested: targetText(targets.water),
            })}
          </Muted>
        </Card>

        <View style={s.switcher}>
          {(
            [
              ['generate', t('diet.setup.mode.generate')],
              ['build', t('diet.setup.mode.build')],
              ['paste', t('diet.setup.mode.paste')],
            ] as [Mode, string][]
          ).map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => {
                setMode(key);
                setPreview(null);
              }}
              style={[s.switchBtn, mode === key && s.switchOn]}
            >
              <Text style={[s.switchText, mode === key && s.switchTextOn]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        {(mode === 'generate' || mode === 'build') && (
          <>
            <Text style={s.section}>{t('dietv2.meals.title')}</Text>
            <Row style={{ flexWrap: 'wrap' }}>
              {MEAL_CHOICES.map((n) => (
                <Chip
                  key={n}
                  label={t('diet.setup.nMeals', { n })}
                  active={mealCount === n}
                  onPress={() => setMealCount(n)}
                />
              ))}
            </Row>
            <Muted style={{ marginTop: 8, lineHeight: 18 }}>{t('dietv2.meals.note')}</Muted>
            {mode === 'build' && FASTING_HINTS[mealCount] ? (
              <Muted style={{ marginTop: 8, lineHeight: 18 }}>
                {`${t(FASTING_HINTS[mealCount]!)} ${t('diet.setup.fastingTail')}`}
              </Muted>
            ) : null}
            {mode === 'generate' && mealCount < 3 ? (
              <Card style={{ marginTop: 12 }}>
                <Text style={s.cardTitle}>{t('dietv2.meals.lowTitle')}</Text>
                <Muted style={{ marginTop: 6, lineHeight: 19 }}>{t('dietv2.meals.lowText')}</Muted>
                <Button
                  title={t('dietv2.meals.manual')}
                  variant="soft"
                  onPress={() => {
                    setMode('build');
                    setPreview(null);
                  }}
                  style={{ marginTop: 12 }}
                />
              </Card>
            ) : null}
          </>
        )}

        {mode === 'build' && (
          <>
            <Card style={{ marginTop: 16 }}>
              <Text style={s.cardTitle}>{t('diet.setup.buildTitle')}</Text>
              <Muted style={{ marginTop: 6, lineHeight: 19 }}>{t('diet.setup.buildText')}</Muted>
            </Card>

            <Button
              title={
                plan?.weekMenu?.length ? t('diet.setup.editExisting') : t('diet.setup.startEmpty')
              }
              onPress={() => {
                commitMacros();
                setPreview(null);
                setEditorOpen(true);
              }}
              style={{ marginTop: 20 }}
            />
          </>
        )}

        {mode === 'generate' && mealCount >= 3 && (
          <>
            <Text style={s.section}>{t('diet.setup.style')}</Text>
            {DIET_STYLES.map((o) => (
              <Pressable
                key={o.key}
                onPress={() => setStyle(o.key)}
                style={[s.option, style === o.key && s.optionOn]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[s.optionTitle, style === o.key && { color: colors.accent }]}>
                    {o.label}
                  </Text>
                  <Text style={s.optionHint}>{o.hint}</Text>
                </View>
                <View style={[s.radio, style === o.key && s.radioOn]} />
              </Pressable>
            ))}

            <Text style={s.section}>{t('dietv2.allergy.title')}</Text>
            <Muted style={{ marginBottom: 10, lineHeight: 18 }}>{t('dietv2.allergy.hint')}</Muted>
            <View style={s.chips}>
              {allergyRestrictions.map((r) => (
                <Chip
                  key={r.key}
                  label={r.label}
                  active={restrictions.includes(r.key)}
                  onPress={() => toggle(restrictions, r.key, setRestrictions)}
                />
              ))}
            </View>
            <Card style={{ marginTop: 10 }}>
              <Text style={s.optionHint}>{t('dietv2.allergy.pending')}</Text>
            </Card>
            <Text style={s.medical}>{t('dietv2.medical')}</Text>

            <Text style={s.section}>{t('dietv2.tercih.title')}</Text>
            <Muted style={{ marginBottom: 8 }}>{t('dietv2.tercih.optional')}</Muted>
            <Card>
              <Text style={s.optionTitle}>{t('dietv2.tercih.notice')}</Text>
              <Text style={s.optionHint}>{t('dietv2.tercih.providerNote')}</Text>
              <Text style={s.tag}>{t('dietv2.tercih.decision')}</Text>
            </Card>
            <View style={{ marginTop: 10 }}>
              <Field
                label={t('dietv2.tercih.label')}
                value={prefText}
                onChangeText={changePrefText}
                placeholder={t('dietv2.tercih.placeholder')}
                placeholderTextColor={colors.textFaint}
                multiline
                textAlignVertical="top"
              />
            </View>
            <Button
              title={prefBusy ? t('dietv2.tercih.sending') : t('dietv2.tercih.send')}
              variant="soft"
              disabled={!prefText.trim() || prefBusy}
              onPress={sendPrefs}
              style={{ marginTop: 10 }}
            />
            {prefError ? <Muted style={{ marginTop: 8, lineHeight: 18 }}>{prefError}</Muted> : null}

            {prefItems ? (
              <>
                <Text style={s.section}>{t('dietv2.mini.title')}</Text>
                <Muted style={{ marginBottom: 8, lineHeight: 18 }}>{t('dietv2.mini.hint')}</Muted>
                {prefItems.length === 0 ? (
                  <Muted style={{ lineHeight: 18 }}>{t('dietv2.mini.none')}</Muted>
                ) : (
                  <Card>
                    {prefItems.map((item) => {
                      const approved = prefApproved.includes(item.id);
                      return (
                        <Row key={item.id} style={{ alignItems: 'center', paddingVertical: 6 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={s.optionTitle}>
                              {item.match ? matchLabel(item.match) : item.source}
                            </Text>
                            <Text style={s.optionHint}>
                              {item.match
                                ? t('dietv2.mini.source', { text: item.source })
                                : `${t('dietv2.mini.source', { text: item.source })} · ${t('dietv2.mini.unmatched')}`}
                            </Text>
                          </View>
                          {item.match ? (
                            <Chip
                              label={approved ? t('dietv2.mini.approved') : t('dietv2.mini.approve')}
                              active={approved}
                              onPress={() => toggleApprove(item.id)}
                            />
                          ) : null}
                        </Row>
                      );
                    })}
                  </Card>
                )}
                <Muted style={{ marginTop: 8, lineHeight: 18 }}>
                  {t('dietv2.mini.count', { n: approvedItems.length })}
                </Muted>
              </>
            ) : null}

            <Text style={s.section}>{t('diet.setup.restrictions')}</Text>
            <Muted style={{ marginBottom: 10 }}>{t('diet.setup.restrictionsHint')}</Muted>
            <View style={s.chips}>
              {dietRestrictions.map((r) => (
                <Chip
                  key={r.key}
                  label={r.label}
                  active={restrictions.includes(r.key)}
                  onPress={() => toggle(restrictions, r.key, setRestrictions)}
                />
              ))}
            </View>

            <Text style={s.section}>{t('diet.setup.dislikes')}</Text>
            <Muted style={{ marginBottom: 10 }}>{t('diet.setup.dislikesHint')}</Muted>
            {dislikes.length > 0 && (
              <View style={[s.chips, { marginBottom: 10 }]}>
                {dislikes.map((id) => {
                  const f = visibleFoods().find((x) => x.id === id);
                  if (!f) return null;
                  return (
                    <Chip
                      key={id}
                      label={`${foodName(f)} ✕`}
                      active
                      onPress={() => toggle(dislikes, id, setDislikes)}
                    />
                  );
                })}
              </View>
            )}
            <Button
              title={
                dislikes.length
                  ? t('diet.setup.dislikesSelected', { n: dislikes.length })
                  : t('diet.setup.pickFoods')
              }
              variant="soft"
              onPress={() => setDislikeOpen(true)}
            />

            <Text style={s.section}>{t('diet.setup.extras')}</Text>
            <Card>
              <Row style={{ alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.optionTitle}>{t('diet.setup.quick')}</Text>
                  <Text style={s.optionHint}>{t('diet.setup.quickHint')}</Text>
                </View>
                <Switch
                  value={quickOnly}
                  onValueChange={setQuickOnly}
                  trackColor={{ true: colors.accentDeep, false: colors.border }}
                  thumbColor="#fff"
                />
              </Row>
              <View style={s.sep} />
              <Row style={{ alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.optionTitle}>{t('diet.setup.sweet')}</Text>
                  <Text style={s.optionHint}>{t('diet.setup.sweetHint')}</Text>
                </View>
                <Switch
                  value={sweetSnacks}
                  onValueChange={setSweetSnacks}
                  trackColor={{ true: colors.accentDeep, false: colors.border }}
                  thumbColor="#fff"
                />
              </Row>
            </Card>

            <Text style={s.section}>{t('dietv2.sum.title')}</Text>
            <Card>
              <SumRow label={t('dietv2.sum.kcal')} value={`${eff.kcal} kcal`} />
              <SumRow label={t('dietv2.sum.meals')} value={t('diet.setup.nMeals', { n: mealCount })} />
              <SumRow
                label={t('dietv2.sum.allergy')}
                value={
                  allergyRestrictions.filter((r) => effRestrictions.includes(r.key)).map((r) => r.label).join(', ') ||
                  t('dietv2.sum.none')
                }
              />
              <SumRow
                label={t('dietv2.sum.approved')}
                value={approvedItems.map((i) => (i.match ? matchLabel(i.match) : i.source)).join(', ') || t('dietv2.sum.none')}
              />
            </Card>

            <Button
              title={preview ? t('diet.setup.regenerate') : t('diet.createMenu')}
              onPress={build}
              style={{ marginTop: 20 }}
            />
          </>
        )}

        {mode === 'paste' && (
          <>
            <Text style={s.section}>{t('diet.setup.pasteTitle')}</Text>
            <Muted style={{ marginBottom: 10, lineHeight: 19 }}>{t('diet.setup.pasteHint')}</Muted>
            <Card style={{ padding: 10 }}>
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                textAlignVertical="top"
                placeholder={sample()}
                placeholderTextColor={colors.textFaint}
                style={s.input}
              />
            </Card>
            <Button title={t('diet.convert')} onPress={parse} style={{ marginTop: 14 }} />
          </>
        )}

        {preview && averages && mode !== 'build' && (
          <>
            <Text style={s.section}>{t('diet.setup.preview')}</Text>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={s.avgLabel}>{t('diet.setup.dailyAvg')}</Text>
                <Text style={s.avgValue}>{averages.kcal} kcal</Text>
              </Row>
              <Muted style={{ marginTop: 6 }}>
                {t('diet.macrosLine', { p: averages.p, c: averages.c, f: averages.f })}
              </Muted>
              <View style={s.diff}>
                <Text
                  style={[
                    s.diffText,
                    {
                      color:
                        Math.abs(averages.kcal - eff.kcal) <= eff.kcal * 0.07
                          ? colors.good
                          : colors.warn,
                    },
                  ]}
                >
                  {t('diet.setup.diff', {
                    diff: `${averages.kcal - eff.kcal > 0 ? '+' : ''}${averages.kcal - eff.kcal}`,
                  })}
                </Text>
              </View>
            </Card>

            <View style={[s.chips, { marginTop: 10 }]}>
              {preview.map((d, i) => (
                <Chip
                  key={d.day}
                  label={shortDayName(d.day)}
                  active={openDay === i}
                  onPress={() => setOpenDay(i)}
                />
              ))}
            </View>

            {preview[openDay]?.meals.map((m) => (
              <Card key={m.name} style={{ marginTop: 10 }}>
                <Text style={s.meal}>{mealLabel(m.name)}</Text>
                {m.items.map((it, k) => (
                  <View key={k} style={s.item}>
                    <Text style={s.itemName}>{foodLine(it.name)}</Text>
                    <Text style={s.itemKcal}>{t('diet.itemMeta', { kcal: it.kcal, p: it.p })}</Text>
                  </View>
                ))}
              </Card>
            ))}

            <Row style={{ marginTop: 18 }}>
              <Button
                title={t('common.edit')}
                variant="soft"
                onPress={() => {
                  commitMacros();
                  setEditorOpen(true);
                }}
                style={{ flex: 1 }}
              />
              <Button title={t('common.save')} onPress={() => persist(preview)} style={{ flex: 1.3 }} />
            </Row>
            <Muted style={{ marginTop: 10, textAlign: 'center' }}>
              {t('diet.setup.editHint', { edit: t('common.edit') })}
            </Muted>
          </>
        )}
      </KeyboardScroll>
      <KeyboardDoneBar />

      {/* Sevmediğin besinler */}
      <Modal
        visible={dislikeOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setDislikeOpen(false)}
      >
        <View style={s.modalBg}>
          <DismissBackdrop />
          <View style={[s.modalSheet, { paddingBottom: padSheet }]}>
            <Row style={{ alignItems: 'center' }}>
              <Text style={s.modalTitle}>{t('diet.setup.dislikesTitle')}</Text>
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => setDislikeOpen(false)} hitSlop={10}>
                <Text style={s.topAction}>{t('common.done')}</Text>
              </Pressable>
            </Row>
            <TextInput
              value={dislikeQuery}
              onChangeText={setDislikeQuery}
              placeholder={t('common.search')}
              returnKeyType="search"
              onSubmitEditing={Keyboard.dismiss}
              placeholderTextColor={colors.textFaint}
              style={s.search}
            />
            <ScrollView style={{ marginTop: 12 }} keyboardShouldPersistTaps="handled">
              {dislikeList.map((g) => (
                <View key={g.kind} style={{ marginBottom: 14 }}>
                  <Text style={s.group}>{KIND_LABELS[g.kind].toLocaleUpperCase(getLocale())}</Text>
                  <View style={s.chips}>
                    {g.items.map((f) => (
                      <Chip
                        key={f.id}
                        label={foodName(f)}
                        active={dislikes.includes(f.id)}
                        onPress={() => toggle(dislikes, f.id, setDislikes)}
                      />
                    ))}
                  </View>
                </View>
              ))}
              <View style={{ height: 24 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Kalori 1000 altında: "Emin misin?" — engel yok, Evet girişe izin verir */}
      <Modal
        visible={kcalPending != null}
        animationType="fade"
        transparent
        onRequestClose={() => setKcalPending(null)}
      >
        <View style={s.waterBg}>
          <DismissBackdrop />
          <View style={[s.waterCard, { paddingBottom: padWater }]}>
            <Text style={s.waterTitle}>{t('dietv2.warn.title')}</Text>
            <Muted style={{ marginTop: 8, lineHeight: 19 }}>
              {t('dietv2.warn.body', { kcal: kcalPending ?? 0, limit: KCAL_WARN_BELOW })}
            </Muted>
            <Muted style={{ marginTop: 8, lineHeight: 19 }}>{t('dietv2.warn.noBlock')}</Muted>
            <Row style={{ marginTop: 16 }}>
              <Button
                title={t('dietv2.warn.yes')}
                onPress={() => {
                  if (kcalPending != null) applyKcal(kcalPending);
                  setKcalPending(null);
                }}
                style={{ flex: 1 }}
              />
              <Button
                title={t('dietv2.warn.back')}
                variant="ghost"
                onPress={() => setKcalPending(null)}
                style={{ flex: 1 }}
              />
            </Row>
          </View>
        </View>
      </Modal>

      {/* Su hedefi: kendi değerini gir */}
      <Modal
        visible={waterOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setWaterOpen(false)}
      >
        <View style={s.waterBg}>
          <DismissBackdrop />
          <View style={[s.waterCard, { paddingBottom: padWater }]}>
            <Text style={s.waterTitle}>{t('diet.setup.waterTitle')}</Text>
            <Muted style={{ marginTop: 6 }}>
              {t('diet.setup.waterRange', { min: WATER_GOAL_MIN, max: WATER_GOAL_MAX })}
            </Muted>
            <Row style={{ marginTop: 14 }}>
              <Field
                value={waterText}
                onChangeText={setWaterText}
                keyboardType="number-pad"
                placeholder="3000"
                suffix="ml"
                autoFocus
              />
            </Row>
            <Row style={{ marginTop: 16 }}>
              <Button
                title={t('common.cancel')}
                variant="ghost"
                onPress={() => setWaterOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={t('common.save')}
                onPress={() => {
                  const n = parseNum(waterText);
                  if (n == null || n < WATER_GOAL_MIN || n > WATER_GOAL_MAX) {
                    Alert.alert(
                      t('diet.setup.outOfRange'),
                      t('diet.setup.outOfRangeMsg', { min: WATER_GOAL_MIN, max: WATER_GOAL_MAX })
                    );
                    return;
                  }
                  updateSettings({ waterGoalMl: Math.round(n) });
                  setWaterOpen(false);
                }}
                style={{ flex: 1.2 }}
              />
            </Row>
          </View>
        </View>
      </Modal>

      <MacroSheet
        visible={macroOpen}
        targets={eff}
        onSave={(next) => {
          // Pencereden gelen değer alanlardaki taslağı geçersiz kılar
          setMacroDraft({ protein: '', carbs: '', fat: '' });
          setKcalDraft('');
          if (plan) setPlan({ ...plan, targets: next });
        }}
        onClose={() => setMacroOpen(false)}
      />
    </View>
  );
}

const s = themedStyles((colors) => ({
  wrap: { flex: 1, backgroundColor: colors.bg, padding: 20 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.bgElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  topAction: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  label: { color: colors.textDim, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  editLink: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  waterBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  waterCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  waterTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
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
  section: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switcher: {
    flexDirection: 'row',
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 4,
    marginTop: 16,
  },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  switchOn: { backgroundColor: colors.accentDeep },
  switchText: { color: colors.textDim, fontSize: 12.5, fontWeight: '700' },
  switchTextOn: { color: colors.onAccent },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: 9,
  },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.cardAlt },
  optionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  optionHint: { color: colors.textFaint, fontSize: 12, marginTop: 3, lineHeight: 17 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border },
  radioOn: { borderColor: colors.accent, borderWidth: 6 },
  sep: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  input: { minHeight: 200, color: colors.text, fontSize: 14, lineHeight: 20, padding: 4 },
  avgLabel: { color: colors.textDim, fontSize: 13, fontWeight: '700' },
  avgValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  sumValue: { color: colors.text, fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  /** Tıbbi güvence notu: sol kenarda vurgu çizgisi, metin her zaman yazılı. */
  medical: {
    color: colors.text,
    fontSize: 12.5,
    lineHeight: 18,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    paddingLeft: 10,
    marginTop: 10,
  },
  tag: {
    alignSelf: 'flex-start',
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '700',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.textDim,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginTop: 8,
  },
  diff: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
  diffText: { fontSize: 12.5, fontWeight: '700' },
  meal: {
    color: colors.accent,
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginBottom: 6,
  },
  item: { paddingVertical: 5 },
  itemName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  itemKcal: { color: colors.textFaint, fontSize: 12, marginTop: 1 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    height: '85%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  search: {
    marginTop: 12,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 15,
  },
  group: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
}));
