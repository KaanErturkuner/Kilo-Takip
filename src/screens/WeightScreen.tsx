import React, { useEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, Switch, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { ArtScale } from '../components/Art';
import CalorieSuggestCard from '../components/CalorieSuggestCard';
import BackLink from '../components/BackLink';
import { IconScale } from '../components/Icons';
import Screen from '../components/Screen';
import { Card, Field } from '../components/ui';
import { formatNumber, getLang, getLocale, t } from '../i18n';
import { Alert } from '../alert';
import { healthAvailable, healthStoreName, readHealthWeights, requestWeightPermission } from '../health';
import { useStore } from '../store';
import { trendAt, trendSeries } from '../trend';
import { alpha } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { addDays, daysBetween, formatDate, formatShort, fmt, fromKey, parseNum, todayKey } from '../utils';

/** Eğilim grafiğinin gösterdiği gün sayısı (bugün dahil). */
const WINDOW_DAYS = 14;
/** Trend ortalaması: son 7 gün (bugün dahil). Ana ekranla aynı pencere. */
const TREND_DAYS = 7;
const CHART_H = 160;
const PAD = { top: 14, right: 16, bottom: 24, left: 38 };

/** Kilo değeri alana yerel ondalık ayırıcıyla yazılır: "78,4" / "78.4". */
function decimalText(kg: number): string {
  const sep = formatNumber(1.5).includes(',') ? ',' : '.';
  return String(kg).replace('.', sep);
}

/** Grafik eksen tarihi: Türkçede "gg.aa", diğer dillerde dilin kısa gün-ay biçimi. */
function axisDate(key: string): string {
  if (getLang() === 'tr') return formatShort(key);
  try {
    return new Intl.DateTimeFormat(getLocale(), { day: '2-digit', month: '2-digit' }).format(fromKey(key));
  } catch {
    return formatShort(key);
  }
}

/**
 * Kilo ekranı: son kayıt, kilo girişi, 14 günlük eğilim, hatırlatma ve
 * hedefe kalan kilo. Renkler nötr: artış ya da azalış kırmızı-yeşil ile
 * gösterilmez. Gün başına tek kayıt; aynı gün tekrar girilirse üzerine yazılır.
 */
export default function WeightScreen({ onBack }: { onBack: () => void }) {
  const { weights, settings, setWeight, updateSettings } = useStore();
  const today = todayKey();
  const todayEntry = weights.find((w) => w.date === today);
  const todayKg = todayEntry?.kg;
  const last = weights[weights.length - 1];

  /** Giriş alanı: bugünün kaydı varsa onunla başlar, yoksa boş. */
  const [input, setInput] = useState(() => (todayKg != null ? decimalText(todayKg) : ''));
  /** Bugünün kaydı dışarıdan değişince (ör. senkron) alan yeniden dolar; render sırasında eşitlenir. */
  const [syncedKg, setSyncedKg] = useState(todayKg);
  if (syncedKg !== todayKg) {
    setSyncedKg(todayKg);
    setInput(todayKg != null ? decimalText(todayKg) : '');
  }

  const parsed = parseNum(input);
  const validKg = parsed != null && parsed > 20 && parsed <= 400 ? Math.round(parsed * 10) / 10 : undefined;

  const save = () => {
    if (validKg == null) return;
    setWeight({ date: today, kg: validKg, note: todayEntry?.note });
    setInput(decimalText(validKg));
  };

  /** Son 7 günün ortalaması — ana ekranla aynı pencere (bugün dahil). */
  const weekAvg = useMemo(() => {
    const from = addDays(today, -(TREND_DAYS - 1));
    const xs = weights.filter((w) => w.date >= from && w.date <= today);
    return xs.length ? xs.reduce((sum, w) => sum + w.kg, 0) / xs.length : undefined;
  }, [weights, today]);

  /**
   * Grafik verisi: günlük kayıtlar (pencere içinde) ve her kayıt gününde
   * trend (trend.ts — üstel ağırlıklı ortalama, bütün ekranlarla aynı hesap).
   * Trend pencere dışındaki kayıtları da kullanır; yalnızca çizim pencereye
   * göre yapılır.
   */
  const series = useMemo(() => {
    const start = addDays(today, -(WINDOW_DAYS - 1));
    const inWin = weights.filter((w) => w.date >= start && w.date <= today);
    const all = trendSeries(weights);
    const trend = inWin.map((w) => ({ date: w.date, kg: trendAt(all, w.date) ?? w.kg }));
    return { start, inWin, trend };
  }, [weights, today]);

  /** Hedefe kalan kilo: son kayda göre, yönü ne olursa olsun mutlak fark. */
  const goalText = useMemo(() => {
    if (last == null || !settings.targetWeight) return null;
    const diff = last.kg - settings.targetWeight;
    if (Math.abs(diff) < 0.05) return t('weight.goal.reached', { goal: fmt(settings.targetWeight) });
    return t('weight.goal.left', { kg: fmt(Math.abs(diff)), goal: fmt(settings.targetWeight) });
  }, [last, settings.targetWeight]);

  const [healthOk, setHealthOk] = useState(false);
  useEffect(() => {
    let alive = true;
    void healthAvailable().then((ok) => {
      if (alive) setHealthOk(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const toggleHealth = async (on: boolean) => {
    if (!on) {
      updateSettings({ healthWeight: false });
      return;
    }
    const store = healthStoreName();
    const r = await requestWeightPermission();
    if (r !== 'ok') {
      Alert.alert(
        t('rev.healthWeight.title', { store }),
        r === 'denied' ? t('rev.healthWeight.denied', { store }) : t('native.steps.unsupported')
      );
      return;
    }
    // Kayıtları App içindeki alıcı ekler; burada yalnızca veri gelip gelmediği söylenir
    updateSettings({ healthWeight: true });
    if (!(await readHealthWeights()).length) {
      Alert.alert(t('rev.healthWeight.title', { store }), t('rev.healthWeight.none', { store }));
    }
  };

  const reminder = settings.weightReminder ?? 'weekly';
  const reminderOptions: { key: 'off' | 'weekly' | 'daily'; label: string }[] = [
    { key: 'off', label: t('weight.reminder.off') },
    { key: 'weekly', label: t('weight.reminder.weekly') },
    { key: 'daily', label: t('weight.reminder.daily') },
  ];

  const lastAgo = last ? Math.max(0, daysBetween(last.date, today)) : undefined;
  const lastHint =
    lastAgo == null
      ? t('weight.last.none')
      : lastAgo === 0
      ? t('weight.last.today')
      : lastAgo === 1
      ? t('weight.last.ago.one')
      : t('weight.last.ago', { n: lastAgo });

  const gap = { marginTop: 12 };
  const enterDisabled = validKg == null;

  return (
    <Screen title={t('weight.title')} doneBar right={<BackLink onPress={onBack} label={t('weight.back')} />}>
      {/* Son kayıt */}
      <Card>
        <View style={s.headRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.kick}>{t('weight.last.label')}</Text>
            <Text style={s.heroValue}>{last ? `${fmt(last.kg)} ${t('weight.unit')}` : '—'}</Text>
            <Text style={s.hint}>{lastHint}</Text>
            {weekAvg != null ? (
              <Text style={s.hint}>{t('weight.week.avg', { kg: fmt(weekAvg) })}</Text>
            ) : null}
          </View>
          <ArtScale size={44} />
        </View>
      </Card>

      {/* Kilo gir */}
      <Card style={gap}>
        <Text style={s.kick}>{t('weight.enter')}</Text>
        <Field
          value={input}
          onChangeText={setInput}
          placeholder={last ? fmt(last.kg) : '—'}
          keyboardType="decimal-pad"
          suffix={t('weight.unit')}
          accessibilityLabel={t('weight.enter.a11y')}
          style={s.fieldValue}
        />
        <Text style={s.dateText}>
          {t('weight.enter.date', { day: t('weight.today'), date: formatDate(today) })}
        </Text>
        <Pressable
          onPress={save}
          disabled={enterDisabled}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.enterBtn,
            enterDisabled && { opacity: 0.4 },
            pressed && !enterDisabled && { opacity: 0.75 },
          ]}
        >
          <IconScale color={colors.onAccent} size={20} />
          <Text style={s.enterText}>{t('weight.enter')}</Text>
        </Pressable>
      </Card>

      {/* Eğilim grafiği */}
      <Card style={gap}>
        <Text style={[s.kick, { marginBottom: 4 }]}>{t('weight.chart.title', { n: WINDOW_DAYS })}</Text>
        <TrendChart
          start={series.start}
          today={today}
          inWin={series.inWin}
          trend={series.trend}
          draftKg={validKg}
        />
      </Card>

      {healthOk ? (
        <Card style={gap}>
          <View style={s.goalRow}>
            <Text style={[s.goalTitle, { flex: 1 }]}>{t('rev.healthWeight.title', { store: healthStoreName() })}</Text>
            <Switch
              value={settings.healthWeight ?? false}
              onValueChange={toggleHealth}
              accessibilityRole="switch"
              accessibilityLabel={t('rev.healthWeight.title', { store: healthStoreName() })}
              accessibilityState={{ checked: settings.healthWeight ?? false }}
              trackColor={{ false: colors.border, true: colors.accentDeep }}
            />
          </View>
          <Text style={s.hint}>{t('rev.healthWeight.desc')}</Text>
        </Card>
      ) : null}

      {/* Hatırlatma */}
      <Card style={gap}>
        <Text style={s.kick}>{t('weight.reminder.title')}</Text>
        <View style={s.seg} accessibilityRole="radiogroup">
          {reminderOptions.map((o) => {
            const on = reminder === o.key;
            return (
              <Pressable
                key={o.key}
                onPress={() => updateSettings({ weightReminder: o.key })}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={o.label}
                style={({ pressed }) => [s.segItem, on && s.segItemOn, pressed && { opacity: 0.8 }]}
              >
                <Text style={[s.segText, on && s.segTextOn]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Hedefe kalan kilo */}
      <Card style={gap}>
        <View style={s.goalRow}>
          <Text style={[s.goalTitle, { flex: 1 }]}>{t('weight.goal.title')}</Text>
          <Switch
            value={settings.showGoalRemaining ?? false}
            onValueChange={(v) => updateSettings({ showGoalRemaining: v })}
            accessibilityRole="switch"
            accessibilityLabel={t('weight.goal.title')}
            accessibilityState={{ checked: settings.showGoalRemaining ?? false }}
            trackColor={{ true: colors.accentDeep, false: colors.border }}
            thumbColor={colors.paper}
          />
        </View>
        {settings.showGoalRemaining && goalText ? <Text style={s.goalText}>{goalText}</Text> : null}
      </Card>

      <CalorieSuggestCard />
    </Screen>
  );
}

/**
 * Eğilim grafiği. Çizgi: 7 günlük ortalama. Soluk noktalar: günlük kayıtlar.
 * Kesikli halka: girilmekte olan değer (kaydedilmeden önce önizleme).
 * Yatay eksen takvim gününe göre orantılı; kayıt olmayan günler boş kalır.
 */
function TrendChart({
  start,
  today,
  inWin,
  trend,
  draftKg,
}: {
  start: string;
  today: string;
  inWin: { date: string; kg: number }[];
  trend: { date: string; kg: number }[];
  draftKg?: number;
}) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const chart = useMemo(() => {
    if (width === 0) return null;
    const values = [
      ...inWin.map((w) => w.kg),
      ...trend.map((p) => p.kg),
      ...(draftKg != null ? [draftKg] : []),
    ];
    if (values.length === 0) return null;

    // Düz çizgi tek değerde bile okunur kalsın diye en az 2 kg aralık.
    const lo0 = Math.min(...values);
    const hi0 = Math.max(...values);
    const span = Math.max(hi0 - lo0, 2);
    const lo = lo0 - span * 0.15;
    const hi = hi0 + span * 0.15;

    const innerW = width - PAD.left - PAD.right;
    const innerH = CHART_H - PAD.top - PAD.bottom;
    const x = (k: string) => PAD.left + (daysBetween(start, k) / (WINDOW_DAYS - 1)) * innerW;
    const y = (v: number) => PAD.top + innerH - ((v - lo) / (hi - lo)) * innerH;

    const linePath = trend.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(p.date)} ${y(p.kg)}`).join(' ');
    const grid = [0, 1, 2].map((i) => {
      const v = lo + ((hi - lo) * i) / 2;
      return { v, y: y(v) };
    });
    const dots = inWin.map((w) => ({ key: w.date, cx: x(w.date), cy: y(w.kg) }));

    const lastTrend = trend[trend.length - 1];
    const draft =
      draftKg != null ? { cx: x(today), cy: y(draftKg), value: draftKg } : null;
    const connector =
      draft && lastTrend
        ? { x1: x(lastTrend.date), y1: y(lastTrend.kg), x2: draft.cx, y2: draft.cy }
        : null;

    const mid = addDays(start, Math.floor((WINDOW_DAYS - 1) / 2));
    const labels = [
      { key: 'a', x: x(start), text: axisDate(start), anchor: 'start' as const },
      { key: 'm', x: x(mid), text: axisDate(mid), anchor: 'middle' as const },
      { key: 'z', x: x(today), text: axisDate(today), anchor: 'end' as const },
    ];

    return { grid, linePath, dots, draft, connector, labels };
  }, [width, inWin, trend, draftKg, start, today]);

  const empty = width > 0 && chart == null;

  return (
    <View
      onLayout={onLayout}
      accessibilityRole="image"
      accessibilityLabel={t('weight.chart.a11y', { n: WINDOW_DAYS })}
      style={{ width: '100%', height: CHART_H }}
    >
      {chart ? (
        <Svg width={width} height={CHART_H}>
          {chart.grid.map((g, i) => (
            <G key={`g${i}`}>
              <Line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={g.y}
                y2={g.y}
                stroke={colors.border}
                strokeWidth={1}
                strokeDasharray="3 5"
              />
              <SvgText x={PAD.left - 8} y={g.y + 4} fill={colors.textFaint} fontSize="10" textAnchor="end">
                {fmt(g.v)}
              </SvgText>
            </G>
          ))}

          {chart.linePath ? (
            <Path
              d={chart.linePath}
              stroke={colors.accent}
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {chart.connector ? (
            <Line
              x1={chart.connector.x1}
              y1={chart.connector.y1}
              x2={chart.connector.x2}
              y2={chart.connector.y2}
              stroke={colors.accent}
              strokeWidth={2}
              strokeDasharray="4 4"
              strokeLinecap="round"
            />
          ) : null}

          {chart.dots.map((d) => (
            <Circle key={d.key} cx={d.cx} cy={d.cy} r={3} fill={colors.textDim} fillOpacity={0.55} />
          ))}

          {chart.draft ? (
            <G>
              <Circle
                cx={chart.draft.cx}
                cy={chart.draft.cy}
                r={7}
                fill={alpha(colors.accent, 0.12)}
                stroke={colors.text}
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <SvgText
                x={chart.draft.cx + 6}
                y={Math.max(chart.draft.cy - 12, 12)}
                fill={colors.text}
                fontSize="12"
                fontWeight="700"
                textAnchor="end"
              >
                {fmt(chart.draft.value)}
              </SvgText>
            </G>
          ) : null}

          {chart.labels.map((l) => (
            <SvgText key={l.key} x={l.x} y={CHART_H - 6} fill={colors.textFaint} fontSize="10" textAnchor={l.anchor}>
              {l.text}
            </SvgText>
          ))}
        </Svg>
      ) : empty ? (
        <View style={s.chartEmpty}>
          <Text style={s.hint}>{t('weight.chart.empty')}</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = themedStyles((colors) => ({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  kick: { color: colors.textDim, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heroValue: { color: colors.text, fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'], marginTop: 2 },
  hint: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  fieldValue: { fontSize: 26, fontWeight: '700', fontVariant: ['tabular-nums'] },
  dateText: { color: colors.textDim, fontSize: 12, marginTop: 6 },
  enterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: colors.accentDeep,
    backgroundColor: colors.accentDeep,
  },
  enterText: { color: colors.onAccent, fontSize: 15, fontWeight: '700' },
  seg: { flexDirection: 'row', gap: 6, marginTop: 10 },
  segItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: colors.border,
    backgroundColor: 'transparent',
  },
  segItemOn: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  segText: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  segTextOn: { color: colors.text, fontWeight: '800' },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  goalTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  goalText: { color: colors.textDim, fontSize: 13, marginTop: 10 },
  chartEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
}));
