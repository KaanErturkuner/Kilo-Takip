import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import BackLink from '../components/BackLink';
import Screen from '../components/Screen';
import {
  Button,
  Field,
  Mosaic,
  MosaicTile,
  Muted,
  Row,
  TileHint,
  TileLabel,
} from '../components/ui';
import { dayMealsWithSlots, mealAt, mealLabel, unitLabel } from '../dietLog';
import { ensureAiConsent } from '../aiConsent';
import { t } from '../i18n';
import {
  analyzeFoodPhoto,
  captureFoodPhoto,
  estimateFood,
  findPoolFood,
  PhotoFood,
  pickFoodPhoto,
  PhotoSource,
  takePendingSource,
} from '../foodPhoto';
import { addPhotoCheck, energyConsistent, loadPhotoChecks, photoAccuracy, PhotoCheck } from '../photoAccuracy';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { Food } from '../types';
import { signed, todayKey } from '../utils';

type Unit = PhotoFood['unit'];

/**
 * Değerlerin hangi miktara ait olduğu. Satırın o anki değerleri bu tabandan
 * oransal hesaplanır: miktar 2 katına çıkarsa değerler de 2 katına çıkar.
 */
type Base = { amount: number; unit: Unit; kcal: number; p: number; c: number; f: number };

/**
 * Değerin nereden geldiği. `pending`: ad değişti, değer henüz hesaplanıyor.
 * `failed`: tahmin alınamadı; bu satır kaydedilmez.
 */
type Source = 'photo' | 'pool' | 'ai' | 'pending' | 'failed';

/** Tahmin satırı. */
type Guess = {
  id: number;
  include: boolean;
  name: string;
  amountText: string;
  unit: Unit;
  base: Base;
  source: Source;
  /** Fotoğraftan gelen ilk kalori tahmini; doğruluk ölçümü bununla yapılır. */
  estKcal: number;
};

/** Değer kaynağının açıklaması — sözlük anahtarı, render sırasında çevrilir. */
const SOURCE_KEY: Record<Source, string> = {
  photo: 'diet.photo.src.photo',
  pool: 'diet.photo.src.pool',
  ai: 'diet.photo.src.ai',
  pending: 'diet.photo.src.pending',
  failed: 'diet.photo.src.failed',
};

/** Ad değiştikten sonra kısa süre beklenir; her harfte istek gitmesin. */
const ESTIMATE_DELAY_MS = 700;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Kullanıcının yazdığı miktar; geçersizse null. */
function parseAmount(text: string): number | null {
  const n = Number(text.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Satırın o anki değerleri: miktara göre oransal. */
function valuesOf(row: Guess): { kcal: number; p: number; c: number; f: number } | null {
  const amount = parseAmount(row.amountText);
  if (amount == null || row.base.amount <= 0) return null;
  const k = amount / row.base.amount;
  return {
    kcal: Math.round(row.base.kcal * k),
    p: round1(row.base.p * k),
    c: round1(row.base.c * k),
    f: round1(row.base.f * k),
  };
}

const baseOfPhoto = (f: PhotoFood): Base => ({
  amount: f.amount,
  unit: f.unit,
  kcal: f.kcal,
  p: f.p,
  c: f.c,
  f: f.f,
});

/** Değer henüz yokken satır sıfır görünür; kaydedilmez. */
const zeroBase = (unit: Unit): Base => ({ amount: 1, unit, kcal: 0, p: 0, c: 0, f: 0 });

/** Kaydedilebilir satır: dahil, adı ve geçerli miktarı var, değeri hazır. */
function usable(r: Guess): boolean {
  return (
    r.include &&
    r.name.trim() !== '' &&
    valuesOf(r) != null &&
    (r.source === 'photo' || r.source === 'pool' || r.source === 'ai')
  );
}

export default function FoodPhotoScreen({ back }: { back: () => void }) {
  const { dietLogs, setMealItems, settings, updateSettings } = useStore();
  // Boş günde de dört sabit öğün gelir: menü kurmadan kayıt yapılabilir
  const meals = dayMealsWithSlots(dietLogs, todayKey(), settings.reminders);

  const [phase, setPhase] = useState<'idle' | 'busy' | 'review'>('idle');
  const [rows, setRows] = useState<Guess[]>([]);
  const [meal, setMeal] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Son kaydın onayı; yeni fotoğrafta silinir. */
  const [saved, setSaved] = useState<string | null>(null);

  /** Kişi miktarları tartarak girdi: yalnızca bu öğünler doğruluk ölçümüne girer. */
  const [weighed, setWeighed] = useState(false);
  const [checks, setChecks] = useState<PhotoCheck[]>([]);
  useEffect(() => {
    let alive = true;
    void loadPhotoChecks().then((x) => {
      if (alive) setChecks(x);
    });
    return () => {
      alive = false;
    };
  }, []);
  const accuracy = photoAccuracy(checks);

  /** Satır başına bekleyen tahmin zamanlayıcısı. */
  const timers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    const map = timers.current;
    return () => {
      Object.values(map).forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const clearTimers = () => {
    Object.values(timers.current).forEach((timer) => clearTimeout(timer));
    timers.current = {};
  };

  const run = async (source: PhotoSource) => {
    setError(null);
    setSaved(null);
    try {
      const picked = source === 'camera' ? await captureFoodPhoto() : await pickFoodPhoto();
      if (!picked) return;
      // Fotoğraf Anthropic'e gider: önce açık rıza. Rıza yoksa hiçbir şey gönderilmez.
      const consented = await ensureAiConsent(settings.aiConsent, () => updateSettings({ aiConsent: true }));
      if (!consented) {
        setError(t('aiConsent.declined'));
        return;
      }
      setPhase('busy');
      const found = await analyzeFoodPhoto(picked.base64, picked.mime);
      if (!found.length) {
        setError(t('diet.photo.noFood'));
        setPhase('idle');
        return;
      }
      clearTimers();
      setRows(
        found.map((f, i) => ({
          id: i,
          include: true,
          name: f.name,
          amountText: String(f.amount).replace('.', ','),
          unit: f.unit,
          base: baseOfPhoto(f),
          source: 'photo',
          estKcal: f.kcal,
        }))
      );
      setWeighed(false);
      setMeal(mealAt(meals));
      setPhase('review');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('diet.photo.genericError'));
      setPhase('idle');
    }
  };

  const update = (id: number, patch: Partial<Guess>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  /**
   * Adı değişen besin için değer: önce havuz, yoksa ada göre tahmin. Havuzda
   * besin bulunursa tahmini değerler yerine havuzun değerleri gösterilir;
   * havuzun birimi farklıysa miktar havuzun porsiyonuna çekilir.
   */
  const changeName = (r: Guess, name: string) => {
    clearTimeout(timers.current[r.id]);
    const hit = findPoolFood(name);
    if (hit) {
      update(r.id, {
        name,
        unit: hit.unit,
        amountText: hit.unit === r.unit ? r.amountText : String(hit.per).replace('.', ','),
        base: { amount: hit.per, unit: hit.unit, kcal: hit.kcal, p: hit.p, c: hit.c, f: hit.f },
        source: 'pool',
      });
      return;
    }
    if (!name.trim()) {
      update(r.id, { name, source: 'failed', base: zeroBase(r.unit) });
      return;
    }
    update(r.id, { name, source: 'pending', base: zeroBase(r.unit) });
    scheduleEstimate(r.id, name, r.amountText, r.unit);
  };

  /** Miktar değişince: havuz ve tahmin değerleri oransal akar; bekleyen ya da hatalı satır yeniden denenir. */
  const changeAmount = (r: Guess, text: string) => {
    update(r.id, { amountText: text });
    if (r.source === 'pending' || r.source === 'failed') scheduleEstimate(r.id, r.name, text, r.unit);
  };

  const scheduleEstimate = (id: number, name: string, amountText: string, unit: Unit) => {
    clearTimeout(timers.current[id]);
    const amount = parseAmount(amountText);
    if (!name.trim() || amount == null) return;
    // Tahmin Anthropic'e gider: rıza verilmediyse hiç çağrılmaz (rıza fotoğraf akışında sorulur).
    if (!settings.aiConsent) return;
    timers.current[id] = setTimeout(() => {
      // Yanıt geldiğinde satır hâlâ aynı ad, birim ve miktarda mı? Değilse eski yanıt atılır.
      const still = (r: Guess) =>
        r.id === id && r.name === name && r.unit === unit && parseAmount(r.amountText) === amount;
      estimateFood(name.trim(), amount, unit)
        .then((est) =>
          setRows((prev) =>
            prev.map((r) =>
              still(r)
                ? {
                    ...r,
                    source: 'ai',
                    base: { amount, unit, kcal: est.kcal, p: est.p, c: est.c, f: est.f },
                  }
                : r
            )
          )
        )
        .catch(() =>
          setRows((prev) => prev.map((r) => (still(r) ? { ...r, source: 'failed' } : r)))
        );
    }, ESTIMATE_DELAY_MS);
  };

  // Ana ekrandaki düğmeden gelindiyse seçilen kaynak hemen açılır.
  useEffect(() => {
    const source = takePendingSource();
    if (!source) return;
    // Bir tur ertelenir: efekt içinde senkron state güncellemesi yapılmasın.
    const timer = setTimeout(() => void run(source), 0);
    return () => clearTimeout(timer);
    // Yalnızca ekran açılışında çalışır; sonraki render'larda tekrar başlamaz.
  }, []);

  const chosen = rows.filter(usable);
  const canSave = chosen.length > 0 && meal != null;

  const save = () => {
    if (!canSave || !meal) return;
    const target = meals.find((m) => m.name === meal);
    if (!target) return;
    const added: Food[] = chosen.map((r) => {
      const v = valuesOf(r)!;
      const amount = parseAmount(r.amountText)!;
      // Ad miktarla biter ("Yumurta 2 adet"): öğün satırı sonra düzenlenebilsin.
      // Birim veri olarak Türkçe kalır; `portion.ts` bu kalıbı ayrıştırır.
      return { name: `${r.name.trim()} ${round1(amount)} ${r.unit}`, ...v };
    });
    setMealItems(todayKey(), meal, [...target.items, ...added]);
    if (weighed) {
      const act = added.reduce((sum, x) => sum + x.kcal, 0);
      const est = chosen.reduce((sum, r) => sum + r.estKcal, 0);
      void addPhotoCheck({ est, act }).then(setChecks);
    }
    setWeighed(false);
    clearTimers();
    setRows([]);
    setSaved(t('rev.photo.saved', { n: added.length, meal: mealLabel(meal) }));
    setMeal(null);
    setPhase('idle');
  };

  return (
    <Screen
      title={t('diet.photo.title')}
      subtitle={t('diet.photo.subtitle')}
      right={<BackLink onPress={back} />}
      doneBar
    >
      <Mosaic style={{ marginTop: 12 }}>
        <MosaicTile span="full" tone="accent">
          <TileLabel>{t('diet.photo.label')}</TileLabel>
          <TileHint>{t('diet.photo.hint')}</TileHint>
          {phase === 'busy' ? (
            <Muted>{t('diet.photo.busy')}</Muted>
          ) : (
            <Row style={{ gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Button title={t('diet.photo.take')} onPress={() => run('camera')} />
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  title={t('diet.photo.pick')}
                  variant="soft"
                  onPress={() => run('library')}
                />
              </View>
            </Row>
          )}
          {error ? <Text style={s.error}>{error}</Text> : null}
          {saved ? <Text style={s.saved}>{saved}</Text> : null}
          <TileHint>
            {accuracy
              ? t('rev.photo.accuracy', { n: accuracy.n, off: accuracy.off, bias: signed(accuracy.bias, 0) })
              : t('rev.photo.accuracyNone')}
          </TileHint>
        </MosaicTile>

        {phase === 'review'
          ? rows.map((r) => {
              const v = valuesOf(r);
              const amountOk = parseAmount(r.amountText) != null;
              const ready = usable(r);
              return (
                <MosaicTile key={r.id} span="full" tone={r.include ? 'default' : 'quiet'}>
                  <Pressable
                    onPress={() => update(r.id, { include: !r.include })}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: r.include }}
                    accessibilityLabel={t('diet.photo.includeA11y', { name: r.name })}
                    style={s.toggleRow}
                  >
                    <View style={[s.box, r.include && s.boxOn]}>
                      {r.include ? <Text style={s.tick}>✓</Text> : null}
                    </View>
                    <Text style={s.toggleText}>
                      {r.include ? t('diet.photo.willSave') : t('diet.photo.willSkip')}
                    </Text>
                  </Pressable>

                  <Field
                    label={t('diet.photo.food')}
                    value={r.name}
                    onChangeText={(text) => changeName(r, text)}
                  />
                  <Row style={{ gap: 10, alignItems: 'flex-end' }}>
                    <View style={{ flex: 1 }}>
                      <Field
                        label={t('diet.photo.amount', { unit: unitLabel(r.unit) })}
                        value={r.amountText}
                        onChangeText={(text) => changeAmount(r, text)}
                        keyboardType="decimal-pad"
                        error={amountOk ? null : t('diet.photo.amountError')}
                      />
                    </View>
                  </Row>
                  <TileHint>{t(SOURCE_KEY[r.source])}</TileHint>
                  {!amountOk ? (
                    <TileHint>{t('diet.photo.amountInvalid')}</TileHint>
                  ) : ready && v ? (
                    <TileHint>
                      {t('diet.photo.values', { kcal: v.kcal, p: v.p, c: v.c, f: v.f })}
                    </TileHint>
                  ) : null}
                  {ready && v && !energyConsistent(v) ? <TileHint>{t('rev.photo.inconsistent')}</TileHint> : null}
                </MosaicTile>
              );
            })
          : null}

        {phase === 'review' ? (
          <MosaicTile span="full">
            <TileLabel>{t('diet.photo.whichMeal')}</TileLabel>
            <View style={s.chips}>
              {meals.map((m) => {
                const on = meal === m.name;
                return (
                  <Pressable
                    key={m.name}
                    onPress={() => setMeal(m.name)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={t('diet.photo.addToA11y', { meal: mealLabel(m.name) })}
                    style={[s.chip, on && s.chipOn]}
                  >
                    <Text style={[s.chipText, on && s.chipTextOn]}>{mealLabel(m.name)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={() => setWeighed((x) => !x)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: weighed }}
              accessibilityLabel={t('rev.photo.weighed')}
              style={s.toggleRow}
            >
              <View style={[s.box, weighed && s.boxOn]}>{weighed ? <Text style={s.tick}>✓</Text> : null}</View>
              <Text style={[s.toggleText, { flex: 1 }]}>{t('rev.photo.weighed')}</Text>
            </Pressable>
            <Button
              title={t('diet.photo.save', { n: chosen.length })}
              onPress={save}
              disabled={!canSave}
            />
          </MosaicTile>
        ) : null}
      </Mosaic>
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  error: { color: colors.bad, fontSize: 13, fontWeight: '600' },
  saved: { color: colors.good, fontSize: 14, fontWeight: '700' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tick: { color: colors.onAccent, fontSize: 14, fontWeight: '900' },
  toggleText: { color: colors.textDim, fontSize: 13, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  chipOn: { backgroundColor: colors.accent },
  chipText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  chipTextOn: { color: colors.onAccent },
}));
