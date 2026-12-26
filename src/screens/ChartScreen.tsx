import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import Svg, { Circle, Path } from 'react-native-svg';
import BackLink from '../components/BackLink';
import { IconArrow } from '../components/Icons';
import Screen from '../components/Screen';
import WeightChart from '../components/WeightChart';
import {
  AnimatedBar,
  Badge,
  Empty,
  Mosaic,
  MosaicTile,
  Muted,
  SectionTitle,
  TileHint,
  TileLabel,
  TileValue,
} from '../components/ui';
import { useStore } from '../store';
import { trendAt, trendSeries } from '../trend';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { tCount } from '../achievements';
import { getLang, getLocale, t } from '../i18n';
import { addDays, daysBetween, fmt as fmtTr, formatLong, fromKey, signed as signedTr, todayKey } from '../utils';

/** Etiket her render'da çevrilir: modül düzeyinde yalnızca anahtar durur. */
const RANGES = [
  { key: '7', labelKey: 'home.chart.range.7', days: 7 },
  { key: '30', labelKey: 'home.chart.range.30', days: 30 },
  { key: '90', labelKey: 'home.chart.range.90', days: 90 },
  { key: '365', labelKey: 'home.chart.range.365', days: 365 },
  { key: 'all', labelKey: 'home.chart.range.all', days: 100000 },
];

/** Sabit ondalıklı sayı. Türkçede utils çıktısı birebir; diğer dillerde Intl. */
function fmt(n: number | undefined, digits = 1): string {
  if (getLang() === 'tr' || n == null || !Number.isFinite(n)) return fmtTr(n, digits);
  try {
    return new Intl.NumberFormat(getLocale(), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
    }).format(n);
  } catch {
    return fmtTr(n, digits);
  }
}

function signed(n: number | undefined, digits = 1): string {
  if (getLang() === 'tr' || n == null || !Number.isFinite(n)) return signedTr(n, digits);
  const s = fmt(n, digits);
  return n > 0 ? `+${s}` : s;
}

/** "4 Kasım 2026, Çarşamba". Türkçede eski biçim aynen. */
function longDate(key: string): string {
  if (getLang() === 'tr') return formatLong(key);
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(fromKey(key));
  } catch {
    return formatLong(key);
  }
}

/* ------------------------------------------------------------------ */
/* Yerel çizimler                                                      */
/* ------------------------------------------------------------------ */

/** Icons.tsx ile aynı çizgisel dil: yalnızca kontur, yuvarlak uç ve köşe. */
const line = (color: string, w = 1.9) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

const SPARK_W = 44;
const SPARK_H = 16;

/**
 * Minik eğri. Aralık seçimindeki çipler yalnızca "7 gün / 30 gün" yazıyordu;
 * artık her çip o aralıktaki gidişin kendisini de çiziyor, böylece hangi
 * aralığa bakmak gerektiği seçmeden önce görünüyor.
 *
 * İki noktadan az veri varsa düz bir çizgi çizilir — boş kadraj yerine
 * "burada henüz bir şey yok" demek için.
 */
function Sparkline({ values, color }: { values: number[]; color: string }) {
  const path = useMemo(() => {
    if (values.length < 2) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pad = 2;
    const stepX = (SPARK_W - pad * 2) / (values.length - 1);
    return values
      .map((v, i) => {
        const x = pad + i * stepX;
        const y = pad + (1 - (v - min) / span) * (SPARK_H - pad * 2);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [values]);

  return (
    <Svg width={SPARK_W} height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}>
      {path ? (
        <Path d={path} {...line(color, 1.8)} />
      ) : (
        <Path d={`M 2 ${SPARK_H / 2} H ${SPARK_W - 2}`} {...line(color, 1.6)} strokeDasharray="3 3" />
      )}
    </Svg>
  );
}

/** Ortalama: dalgalı çizginin ortasından geçen düz hat. */
function GlyphAverage({ color, size = 17 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.5 12h17" {...line(color, 1.8)} strokeDasharray="3.5 3" />
      <Path d="M4 16.5c3-7 5.5 1 8-3.5s4.5 2 8-5" {...line(color, 1.8)} />
    </Svg>
  );
}

/** Kayıt sayısı: ızgaraya serpilmiş noktalar. */
function GlyphDots({ color, size = 17 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="6" cy="17" r="1.8" fill={color} />
      <Circle cx="11" cy="12.5" r="1.8" fill={color} />
      <Circle cx="16" cy="14.5" r="1.8" fill={color} />
      <Circle cx="19.5" cy="7.5" r="1.8" fill={color} />
    </Svg>
  );
}

/** Hedef: bayrak. */
function GlyphTarget({ color, size = 17 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6.5 21V3.5" {...line(color)} />
      <Path d="M6.5 4.5c4-2.2 7 1.6 11-.6v8c-4 2.2-7-1.6-11 .6z" {...line(color, 1.8)} />
    </Svg>
  );
}

/**
 * Oranı çizen ince çubuk. Aralık değiştirildiğinde ya da yeni kilo
 * kaydı girildiğinde genişlik zıplamak yerine akar.
 */
function Bar({ ratio, color }: { ratio: number; color: string }) {
  return (
    <AnimatedBar
      pct={Math.max(0, Math.min(1, ratio)) * 100}
      color={color}
      height={6}
      track={colors.scheme === 'dark' ? colors.bgElevated : colors.cardAlt}
    />
  );
}

/**
 * Yön işareti: artış yukarı, azalış aşağı ok; neredeyse değişmediyse
 * yatay çizgi. Renk tek başına bilgi taşımasın diye yön şekille veriliyor.
 */
function TrendMark({ delta, size = 17 }: { delta: number; size?: number }) {
  const flat = Math.abs(delta) < 0.05;
  const color = flat ? colors.textDim : delta < 0 ? colors.good : colors.bad;
  if (flat) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M5 12h14" {...line(color, 2.2)} />
      </Svg>
    );
  }
  return <IconArrow color={color} size={size} dir={delta < 0 ? 'down' : 'up'} />;
}

/** Kilo kaydının çizim için gereken kadarı. */
type Point = { date: string; kg: number };

/** Verilen gün penceresine düşen kayıtlar. */
function seriesFor(weights: Point[], today: string, spanDays: number): Point[] {
  const from = addDays(today, -(spanDays - 1));
  const list = spanDays > 50000 ? weights : weights.filter((w) => w.date >= from);
  return list.map((w) => ({ date: w.date, kg: w.kg }));
}

/** Eğriyi en çok 24 noktaya seyreltir: biçim korunur, çizim ucuz kalır. */
function thin(values: number[], max = 24): number[] {
  if (values.length <= max) return values;
  const step = (values.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => values[Math.round(i * step)]);
}

/**
 * Grafik. Aralık çipleri grafiğin kendi kutucuğuna girdi: aralığı
 * değiştirirken grafik gözden kaybolmuyor, her çip de o aralıktaki
 * gidişi minik bir eğriyle gösteriyor. Özet sayılar eşit hücreler
 * yerine ağırlığına göre geniş/dar kutucuklarda duruyor ve her biri
 * kendi yön okunu ya da oran çubuğunu taşıyor — değişim ve haftalık
 * hız en geniş olanlar.
 */
export default function ChartScreen({ back }: { back: () => void }) {
  const { weights, settings, removeWeight } = useStore();
  const [range, setRange] = useState('30');
  const today = todayKey();

  const days = RANGES.find((r) => r.key === range)!.days;

  const data = useMemo(() => seriesFor(weights, today, days), [weights, days, today]);

  /** Her aralık çipinin kendi minik eğrisi. */
  const sparks = useMemo(() => {
    const out: Record<string, number[]> = {};
    for (const r of RANGES) {
      out[r.key] = thin(seriesFor(weights, today, r.days).map((d) => d.kg));
    }
    return out;
  }, [weights, today]);

  const stats = useMemo(() => {
    if (data.length === 0) return null;
    const vals = data.map((d) => d.kg);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const change = vals[vals.length - 1] - vals[0];
    const spanDays = Math.max(daysBetween(data[0].date, data[data.length - 1].date), 1);
    // Hız trendden (trend.ts) hesaplanır: tek bir yüksek ya da düşük tartı
    // haftalık hızı ve hedef tahminini oynatmasın.
    const series = trendSeries(weights);
    const tStart = trendAt(series, data[0].date) ?? vals[0];
    const tEnd = trendAt(series, data[data.length - 1].date) ?? vals[vals.length - 1];
    const perWeek = data.length > 1 ? ((tEnd - tStart) / spanDays) * 7 : 0;
    const remaining = tEnd - settings.targetWeight;
    const weeksToTarget =
      perWeek < -0.05 && remaining > 0 ? Math.ceil(remaining / Math.abs(perWeek)) : undefined;
    /**
     * Hedefe yaklaşma oranı: aralığın ilk kaydı ile hedef arasındaki
     * mesafenin ne kadarının kapandığı. Çubuk bunu çiziyor.
     */
    const toGo = Math.abs(vals[0] - settings.targetWeight);
    const progress = toGo > 0 ? Math.min(1, Math.max(0, (toGo - Math.abs(remaining)) / toGo)) : 1;
    return { min, max, avg, change, perWeek, weeksToTarget, remaining, progress, count: data.length };
  }, [data, weights, settings.targetWeight]);

  const listed = useMemo(() => [...weights].reverse().slice(0, 60), [weights]);

  const confirmDelete = (date: string) => {
    Alert.alert(t('home.chart.deleteTitle'), t('home.chart.deleteBody', { date: longDate(date) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => removeWeight(date) },
    ]);
  };

  return (
    <Screen
      title={t('home.chart.title')}
      subtitle={tCount('home.chart.count', weights.length)}
      right={<BackLink onPress={back} label={t('home.chart.backToday')} />}
    >
      <Mosaic style={{ marginTop: 12 }}>
        {/* Grafik ve aralık seçimi aynı yüzeyde */}
        <MosaicTile span="full" style={s.chartTile}>
          <View style={s.rangeRow}>
            {RANGES.map((r) => {
              const active = range === r.key;
              const vals = sparks[r.key] ?? [];
              return (
                <Pressable
                  key={r.key}
                  onPress={() => setRange(r.key)}
                  accessibilityRole="button"
                  accessibilityLabel={tCount('home.chart.rangeA11y', vals.length, { label: t(r.labelKey) })}
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    s.rangeItem,
                    active && s.rangeItemOn,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  {/* Aralığın kendi eğrisi: hangi pencereye bakacağını gösterir */}
                  <Sparkline values={vals} color={active ? colors.onAccent : colors.textDim} />
                  <Text style={[s.rangeText, active && { color: colors.onAccent }]}>{t(r.labelKey)}</Text>
                </Pressable>
              );
            })}
          </View>
          <WeightChart data={data} target={settings.targetWeight} height={250} />
        </MosaicTile>

        {stats && (
          <>
            <MosaicTile span="wide" tone="accent">
              <View style={s.statRow}>
                <View style={s.statMark}>
                  <TrendMark delta={stats.change} size={24} />
                </View>
                <View style={{ flex: 1, gap: 5 }}>
                  <TileLabel>
                    {t('home.chart.change', {
                      dir: t(
                        stats.change < -0.05
                          ? 'home.chart.down'
                          : stats.change > 0.05
                          ? 'home.chart.up'
                          : 'home.chart.flat'
                      ),
                    })}
                  </TileLabel>
                  <TileValue unit="kg" tone={stats.change <= 0 ? colors.good : colors.bad}>
                    {signed(stats.change)}
                  </TileValue>
                </View>
              </View>
              <TileHint>{t('home.chart.changeHint')}</TileHint>
            </MosaicTile>

            <MosaicTile span="narrow">
              <View style={s.statHead}>
                <GlyphTarget color={colors.accent} size={19} />
                <TileLabel style={{ flex: 1 }}>{t('home.chart.toGoal')}</TileLabel>
              </View>
              <TileValue unit={stats.weeksToTarget && stats.remaining > 0 ? t('home.chart.weeks') : 'kg'}>
                {stats.remaining <= 0
                  ? '0'
                  : stats.weeksToTarget
                  ? `~${stats.weeksToTarget}`
                  : fmt(stats.remaining)}
              </TileValue>
              {/* Hedefe yaklaşma oranı — sayının şekle dönmüş hâli */}
              <Bar ratio={stats.progress} color={colors.good} />
              <TileHint>
                {stats.remaining <= 0
                  ? t('home.chart.goalReached')
                  : t('home.chart.goalKg', { kg: fmt(settings.targetWeight) })}
              </TileHint>
            </MosaicTile>

            <MosaicTile span="half">
              <View style={s.statHead}>
                <TrendMark delta={stats.perWeek} size={18} />
                <TileLabel style={{ flex: 1 }}>{t('home.chart.perWeek')}</TileLabel>
              </View>
              <TileValue unit="kg" tone={stats.perWeek <= 0 ? colors.good : colors.bad}>
                {signed(stats.perWeek, 2)}
              </TileValue>
              {/* Hızın büyüklüğü: haftada 1 kg tam dolu kabul ediliyor */}
              <Bar
                ratio={Math.min(1, Math.abs(stats.perWeek))}
                color={stats.perWeek <= 0 ? colors.good : colors.bad}
              />
              <TileHint>{t('home.chart.perWeekHint')}</TileHint>
            </MosaicTile>

            <MosaicTile span="half" tone="quiet">
              <View style={s.statHead}>
                <GlyphAverage color={colors.textDim} size={18} />
                <TileLabel style={{ flex: 1 }}>{t('home.chart.avg')}</TileLabel>
              </View>
              <TileValue unit="kg">{fmt(stats.avg)}</TileValue>
              <TileHint>{t('home.chart.avgHint')}</TileHint>
            </MosaicTile>

            <MosaicTile span="third" tone="quiet">
              <View style={s.statHead}>
                <IconArrow color={colors.good} size={16} dir="down" />
                <TileLabel style={{ flex: 1 }}>{t('home.chart.min')}</TileLabel>
              </View>
              <TileValue unit="kg">{fmt(stats.min)}</TileValue>
            </MosaicTile>
            <MosaicTile span="third" tone="quiet">
              <View style={s.statHead}>
                <IconArrow color={colors.bad} size={16} dir="up" />
                <TileLabel style={{ flex: 1 }}>{t('home.chart.max')}</TileLabel>
              </View>
              <TileValue unit="kg">{fmt(stats.max)}</TileValue>
            </MosaicTile>
            <MosaicTile span="third" tone="quiet">
              <View style={s.statHead}>
                <GlyphDots color={colors.textDim} size={16} />
                <TileLabel style={{ flex: 1 }}>{t('home.chart.entries')}</TileLabel>
              </View>
              <TileValue unit={t('home.chart.days')}>{stats.count}</TileValue>
            </MosaicTile>
          </>
        )}
      </Mosaic>

      <SectionTitle>{t('home.chart.list')}</SectionTitle>
      {listed.length === 0 ? (
        <Empty text={t('home.chart.listEmpty')} />
      ) : (
        <Mosaic>
          <MosaicTile span="full" style={s.listTile}>
            {listed.map((w, i) => {
              const prev = weights[weights.length - 1 - i - 1];
              const delta = prev ? w.kg - prev.kg : undefined;
              const moved = delta != null && Math.abs(delta) >= 0.05;
              return (
                <Pressable
                  key={w.date}
                  onLongPress={() => confirmDelete(w.date)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('home.chart.rowA11y', { date: longDate(w.date), kg: fmt(w.kg) })}${
                    moved ? t('home.chart.rowDiff', { d: signed(delta!) }) : ''
                  }`}
                  accessibilityHint={t('home.chart.rowHint')}
                  style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowDate}>{longDate(w.date)}</Text>
                    {w.note ? <Text style={s.rowNote}>{w.note}</Text> : null}
                  </View>
                  {/* Yön oku + rozet: fark hem şekille hem yazıyla görünür */}
                  {moved ? (
                    <>
                      <TrendMark delta={delta!} size={16} />
                      <Badge text={signed(delta!)} tone={delta! <= 0 ? 'good' : 'bad'} />
                    </>
                  ) : null}
                  <Text style={s.rowKg}>{fmt(w.kg)} kg</Text>
                </Pressable>
              );
            })}
          </MosaicTile>
        </Mosaic>
      )}
      <Muted style={{ marginTop: 12, textAlign: 'center' }}>
        {t('home.chart.footer')}
      </Muted>
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  chartTile: { paddingHorizontal: 10, paddingVertical: 14, gap: 12 },
  // Aralık seçimi: beş seçenek genişliği paylaşır, her biri eğrisini taşır
  rangeRow: { flexDirection: 'row', gap: 6 },
  rangeItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 9,
    paddingHorizontal: 2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
  },
  rangeItemOn: { backgroundColor: colors.accentDeep, borderColor: colors.accentDeep },
  rangeText: { color: colors.textDim, fontSize: 10.5, fontWeight: '700' },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  statMark: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  statHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  listTile: { paddingVertical: 10, paddingHorizontal: 8, gap: 0, justifyContent: 'flex-start' },
  // Satır araları çizgiyle değil, dokunulabilir yüzeyin kendi payıyla ayrılıyor
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
  },
  rowDate: { color: colors.text, fontSize: 14 },
  rowNote: { color: colors.textFaint, fontSize: 11.5, marginTop: 2 },
  rowKg: { color: colors.text, fontSize: 15, fontWeight: '700', minWidth: 68, textAlign: 'right' },
}));
