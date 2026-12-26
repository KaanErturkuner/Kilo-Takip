import React, { useMemo, useState } from 'react';
import { Animated, Modal, Text, View } from 'react-native';
import { Alert } from '../alert';
import Svg, { Circle, Path } from 'react-native-svg';
import { ArtScale } from '../components/Art';
import { IconArrow } from '../components/Icons';
import Screen from '../components/Screen';
import {
  Badge,
  Chip,
  Empty,
  Mosaic,
  MosaicTile,
  Muted,
  Row,
  SectionTitle,
  TileAction,
  TileHint,
  TileLabel,
  TileSpan,
  TileValue,
  useSmoothValue,
} from '../components/ui';
import {
  compareAnalyses,
  compareSegments,
  groupLabel,
  highlights,
  MetricDiff,
  rangeLabel,
  summarize,
} from '../analysis';
import { t } from '../i18n';
import { useStore } from '../store';
import { alpha } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { BodyAnalysis } from '../types';
import { daysBetween, fmt, formatDate, signed } from '../utils';
import BodyEditor from './BodyEditor';

const GROUP_ORDER = ['Temel', 'Vücut Kompozisyonu', 'Metabolizma', 'Oranlar ve Ölçüler'] as const;

/** Metrik kutucuklarının genişlik sırası — satırdan satıra değişir. */
const SPANS: TileSpan[] = ['half', 'half', 'wide', 'narrow'];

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

/** "İyi giden" maddelerinin başındaki onay. */
function MarkGood({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="9" {...line(colors.good, 1.8)} />
      <Path d="M7.8 12.3l2.9 2.9 5.5-6.1" {...line(colors.good, 2.2)} />
    </Svg>
  );
}

/** "Dikkat" maddelerinin başındaki ünlem. */
function MarkBad({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4.4l8.2 14.2H3.8z" {...line(colors.bad, 1.8)} />
      <Path d="M12 9.6v4M12 16.2v.1" {...line(colors.bad, 1.9)} />
    </Svg>
  );
}

/** Grup başlıklarının işareti. */
function GroupGlyph({ group, size = 18 }: { group: string; size?: number }) {
  const c = colors.textDim;
  if (group === 'Temel') {
    // Tartı kadranı
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Circle cx="12" cy="12" r="8.4" {...line(c, 1.8)} />
        <Path d="M12 12l3.4-3.4" {...line(c, 1.8)} />
      </Svg>
    );
  }
  if (group === 'Vücut Kompozisyonu') {
    // İki katmanlı kütle
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M4.5 8.5h15M4.5 15.5h15" {...line(c, 1.8)} />
        <Path d="M4.5 5v14M19.5 5v14" {...line(c, 1.8)} />
      </Svg>
    );
  }
  if (group === 'Metabolizma') {
    // Alev
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M12 2.8c.6 3.1 2.3 4 3.5 5.6a6.8 6.8 0 0 1 1.5 4.6 5 5 0 0 1-10 0c0-1.7.6-2.9 1.4-3.8.3 1.1.9 1.7 1.8 1.9C9.5 8.4 10.5 5.5 12 2.8z"
          {...line(c, 1.8)}
        />
      </Svg>
    );
  }
  // Oranlar: mezura
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.5 9h17v6h-17z" {...line(c, 1.8)} />
      <Path d="M7.5 9v3M11 9v4M14.5 9v3M18 9v4" {...line(c, 1.6)} />
    </Svg>
  );
}

/**
 * Yön işareti: iyileşme aşağı ya da yukarı okla, değişmediyse yatay
 * çizgiyle verilir. Metriğin "hangi yön iyi" bilgisi rozetin rengine
 * bırakılmış durumdaydı; ok yönü artık değişimin kendisini söylüyor.
 */
function DeltaMark({ delta, size = 16 }: { delta: number; size?: number }) {
  const flat = delta === 0;
  if (flat) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M5 12h14" {...line(colors.textDim, 2.2)} />
      </Svg>
    );
  }
  return <IconArrow color={colors.textDim} size={size} dir={delta > 0 ? 'up' : 'down'} />;
}

/**
 * Normal aralık cetveli. Metrik kutucuklarında yalnızca "normal 19–24 ·
 * içinde" yazıyordu; şimdi değerin aralığın neresine düştüğü çizimle de
 * görünüyor: ortadaki açık bant normal aralık, iğne ölçülen değer.
 *
 * Cetvelin uçları normal aralığın dışına taşar (aralık genişliğinin %60'ı
 * kadar), böylece aralığın altında ya da üstünde kalan değerler de bir
 * yere oturur.
 *
 * Başka bir ölçüm seçildiğinde iğne yeni yerine zıplamak yerine kayar:
 * iki ölçüm arasındaki farkın yönü böylece gözle de izlenebiliyor. Bandın
 * kendisi metriğin tanımından geldiği için sabit.
 */
function RangeScale({ value, range }: { value: number; range: [number, number] }) {
  const [lo, hi] = range;
  const width = hi - lo;
  const pad = width > 0 ? width * 0.6 : 1;
  const dMin = lo - pad;
  const dMax = hi + pad;
  const at = (v: number) => Math.max(0, Math.min(1, (v - dMin) / (dMax - dMin)));

  const bandLeft = at(lo);
  const bandWidth = at(hi) - bandLeft;
  const anim = useSmoothValue(at(value));
  const left = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={s.scaleTrack}>
      {/* Normal aralık bandı */}
      <View style={[s.scaleBand, { left: `${bandLeft * 100}%`, width: `${bandWidth * 100}%` }]} />
      {/* Ölçülen değerin iğnesi */}
      <Animated.View style={[s.scalePin, { left }]}>
        <View style={s.scalePinHead} />
        <View style={s.scalePinStem} />
      </Animated.View>
    </View>
  );
}

/**
 * Vücut analizi. Her metrik kendi kutucuğunda: değer büyük puntoyla,
 * farkı yön oku ve rozetle, normal aralığa göre yeri cetvelle. Seçili
 * ölçümün "düzenle" ve "sil" işleri de sayfanın en altından ölçüm
 * seçicinin yanına taşındı — ölçümü seçip işlem yapmak için uzun listeyi
 * geçmek gerekmiyor.
 */
export default function BodyScreen() {
  const { analyses, upsertAnalysis, removeAnalysis } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [baseMode, setBaseMode] = useState<'prev' | 'first'>('prev');
  const [editor, setEditor] = useState<{ open: boolean; initial?: BodyAnalysis }>({ open: false });

  const ordered = analyses; // tarihe göre artan
  const current = useMemo(() => {
    if (selectedId) return ordered.find((a) => a.id === selectedId) ?? ordered[ordered.length - 1];
    return ordered[ordered.length - 1];
  }, [ordered, selectedId]);

  const base = useMemo(() => {
    if (!current) return undefined;
    const idx = ordered.findIndex((a) => a.id === current.id);
    if (baseMode === 'first') return idx > 0 ? ordered[0] : undefined;
    return idx > 0 ? ordered[idx - 1] : undefined;
  }, [ordered, current, baseMode]);

  const diffs = useMemo(() => (current ? compareAnalyses(current, base) : []), [current, base]);
  const segDiffs = useMemo(() => (current ? compareSegments(current, base) : []), [current, base]);
  const hl = useMemo(() => highlights(diffs), [diffs]);
  const spanDays = base && current ? daysBetween(base.date, current.date) : 0;

  const confirmDelete = (a: BodyAnalysis) => {
    Alert.alert(t('body.analysis.deleteTitle'), t('body.deleteMeasureMsg', { date: formatDate(a.date) }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          removeAnalysis(a.id);
          setSelectedId(null);
        },
      },
    ]);
  };

  return (
    <>
      <Screen
        title={t('body.analysis.title')}
        subtitle={t('body.analysis.subtitle', { n: analyses.length })}
      >
        {/* Sayı ve o sayıyla ilgili iş aynı kutucukta */}
        <Mosaic style={{ marginTop: 10 }}>
          <MosaicTile
            span="wide"
            tone="accent"
            action={
              <TileAction
                title={t('body.analysis.add')}
                onPress={() => setEditor({ open: true })}
                accessibilityLabel={t('body.analysis.addA11y')}
                style={{ marginTop: 6 }}
              />
            }
          >
            {/* Banyo tartısı: ekranın ne hakkında olduğunu yazıdan önce söyler */}
            <View style={s.heroRow}>
              <ArtScale size={58} />
              <View style={{ flex: 1, gap: 5 }}>
                <TileLabel>{t('body.savedMeasures')}</TileLabel>
                <TileValue unit={t('body.analysis.unit')}>{analyses.length}</TileValue>
              </View>
            </View>
          </MosaicTile>
          <MosaicTile span="narrow" tone="quiet">
            <TileLabel>{t('body.analysis.selected')}</TileLabel>
            <TileHint>{current ? formatDate(current.date) : t('body.analysis.noRecord')}</TileHint>
            {base ? <TileHint>{t('body.analysis.spanCompare', { n: spanDays })}</TileHint> : null}
          </MosaicTile>
        </Mosaic>

        {ordered.length === 0 ? (
          <View style={{ marginTop: 24 }}>
            <Empty text={t('body.analysis.empty')} />
          </View>
        ) : (
          <>
            <SectionTitle>{t('body.analysis.measurements')}</SectionTitle>
            <View style={s.chips}>
              {[...ordered].reverse().map((a) => (
                <Chip
                  key={a.id}
                  label={formatDate(a.date).replace(/ \d{4}$/, '')}
                  active={current?.id === a.id}
                  onPress={() => setSelectedId(a.id)}
                />
              ))}
            </View>

            {/* Seçili ölçümün işleri — listenin altında değil, seçicinin yanında */}
            <Mosaic style={{ marginTop: 14 }}>
              <MosaicTile span="full" tone="quiet" style={s.actionTile}>
                <View style={{ flex: 1 }}>
                  <TileLabel>{t('body.analysis.selectedMeasure')}</TileLabel>
                  <TileHint>{formatDate(current.date)}</TileHint>
                </View>
                <TileAction
                  title={t('common.edit')}
                  tone="quiet"
                  onPress={() => setEditor({ open: true, initial: current })}
                  accessibilityLabel={t('body.analysis.editA11y', { date: formatDate(current.date) })}
                />
                <TileAction
                  title={t('common.delete')}
                  tone="quiet"
                  onPress={() => confirmDelete(current)}
                  accessibilityLabel={t('body.deleteMeasureA11y', { date: formatDate(current.date) })}
                  style={{ borderColor: colors.bad }}
                />
              </MosaicTile>
            </Mosaic>

            {/* Kıyaslama özeti */}
            {base ? (
              <>
                <SectionTitle>{t('body.analysis.compare')}</SectionTitle>
                <View style={[s.chips, { marginBottom: 14 }]}>
                  <Chip
                    label={t('body.analysis.vsPrev')}
                    active={baseMode === 'prev'}
                    onPress={() => setBaseMode('prev')}
                  />
                  <Chip
                    label={t('body.analysis.vsFirst')}
                    active={baseMode === 'first'}
                    onPress={() => setBaseMode('first')}
                  />
                </View>

                <Mosaic>
                  <MosaicTile span="full" tone="accent">
                    <Muted>
                      {t('body.analysis.range', {
                        from: formatDate(base.date),
                        to: formatDate(current.date),
                        n: spanDays,
                      })}
                    </Muted>
                    <Text style={s.summary}>{summarize(diffs, spanDays)}</Text>

                    {hl.good.length > 0 && (
                      <View style={s.hlBlock}>
                        <Text style={[s.hlTitle, { color: colors.good }]}>{t('body.analysis.good')}</Text>
                        {hl.good.map((item) => (
                          <View key={item} style={s.hlRow}>
                            <MarkGood />
                            <Text style={s.hlItem}>{item}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    {hl.bad.length > 0 && (
                      <View style={s.hlBlock}>
                        <Text style={[s.hlTitle, { color: colors.bad }]}>{t('body.analysis.bad')}</Text>
                        {hl.bad.map((item) => (
                          <View key={item} style={s.hlRow}>
                            <MarkBad />
                            <Text style={s.hlItem}>{item}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                    {hl.good.length === 0 && hl.bad.length === 0 && (
                      <Muted style={{ marginTop: 10 }}>
                        {t('body.analysis.noDiff')}
                      </Muted>
                    )}
                  </MosaicTile>
                </Mosaic>
              </>
            ) : (
              <View style={{ marginTop: 18 }}>
                <Muted>{t('body.analysis.noPrev')}</Muted>
              </View>
            )}

            {/* Metrikler */}
            {GROUP_ORDER.map((g) => {
              const list = diffs.filter((d) => d.def.group === g);
              if (list.length === 0) return null;
              return (
                <View key={g}>
                  <SectionTitle right={<GroupGlyph group={g} />}>{groupLabel(g)}</SectionTitle>
                  <Mosaic>
                    {list.map((d, i) => (
                      <MetricTile key={String(d.def.key)} d={d} span={SPANS[i % SPANS.length]} />
                    ))}
                  </Mosaic>
                </View>
              );
            })}

            {/* Segmental */}
            {segDiffs.length > 0 && (
              <>
                <SectionTitle>{t('body.analysis.segmental')}</SectionTitle>
                <Mosaic>
                  <MosaicTile span="full" style={{ paddingVertical: 18 }}>
                    <Row style={{ paddingBottom: 12 }}>
                      <Text style={[s.segHead, { flex: 1.25, textAlign: 'left' }]}>{t('body.segHead.region')}</Text>
                      <Text style={s.segHead}>{t('body.segHead.fatPct')}</Text>
                      <Text style={s.segHead}>{t('body.segHead.fatKg')}</Text>
                      <Text style={s.segHead}>{t('body.segHead.muscleKg')}</Text>
                    </Row>
                    {segDiffs.map((sg) => (
                      <Row key={String(sg.key)} style={s.segRow}>
                        <Text style={[s.segLabel, { flex: 1.25 }]}>{sg.label}</Text>
                        <SegCell value={sg.fatPct} delta={sg.fatPctDelta} better="down" digits={1} />
                        <SegCell value={sg.fat} delta={sg.fatDelta} better="down" digits={2} />
                        <SegCell value={sg.muscle} delta={sg.muscleDelta} better="up" digits={2} />
                      </Row>
                    ))}
                  </MosaicTile>
                </Mosaic>
              </>
            )}
          </>
        )}
      </Screen>

      <Modal visible={editor.open} animationType="slide">
        <BodyEditor
          initial={editor.initial}
          lastHeight={ordered[ordered.length - 1]?.height}
          onCancel={() => setEditor({ open: false })}
          onSave={(a) => {
            upsertAnalysis(a);
            setSelectedId(a.id);
            setEditor({ open: false });
          }}
        />
      </Modal>
    </>
  );
}

/**
 * Tek metrik: değer büyük, fark yön oku ve rozetle, normal aralık varsa
 * değerin aralıktaki yeri cetvelle. Aralığı tanımlı olmayan metriklerde
 * cetvel yerine önceki ölçümle kıyas satırı durur.
 */
function MetricTile({ d, span }: { d: MetricDiff; span: TileSpan }) {
  const tone =
    d.verdict === 'iyi' ? 'good' : d.verdict === 'kötü' ? 'bad' : d.verdict === 'sabit' ? 'neutral' : 'neutral';
  const hasScale = d.value != null && d.def.range != null && d.inRange != null;
  return (
    <MosaicTile span={span} style={s.metricTile}>
      <TileLabel>{d.def.label}</TileLabel>
      <View style={s.metricRow}>
        <TileValue unit={d.def.unit || undefined}>{fmt(d.value, d.def.digits)}</TileValue>
        {d.delta != null ? (
          <>
            {/* Değişim yönü şekille; rozet sayıyı yazıyla verir */}
            <DeltaMark delta={d.verdict === 'sabit' ? 0 : d.delta} />
            <Badge
              text={d.verdict === 'sabit' ? t('body.stable') : signed(d.delta, d.def.digits)}
              tone={tone as any}
            />
          </>
        ) : null}
      </View>
      {d.prev != null ? <TileHint>{t('body.analysis.prev', { value: fmt(d.prev, d.def.digits) })}</TileHint> : null}
      {/* Cetvel yazının yerine geçmiyor, üstüne biniyor: ekran okuyucu
          için aralık ve durum yazısı aynen duruyor. */}
      {hasScale ? <RangeScale value={d.value!} range={d.def.range!} /> : null}
      {d.inRange ? (
        <Text
          style={[
            s.rangeTag,
            {
              color:
                d.inRange === 'içinde' ? colors.good : d.def.dir === 'down' ? colors.bad : colors.warn,
            },
          ]}
        >
          {t('body.analysis.normal', {
            lo: d.def.range![0],
            hi: d.def.range![1],
            state: rangeLabel(d.inRange),
          })}
        </Text>
      ) : null}
    </MosaicTile>
  );
}

function SegCell({
  value,
  delta,
  better,
  digits,
}: {
  value?: number;
  delta?: number;
  better: 'up' | 'down';
  digits: number;
}) {
  const good = delta == null ? null : better === 'down' ? delta < 0 : delta > 0;
  const moved = delta != null && Math.abs(delta) > 0.004;
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={s.segValue}>{fmt(value, digits)}</Text>
      {moved ? (
        <View style={s.segDeltaRow}>
          {/* Yön oku: artış mı azalış mı, renge bakmadan okunur */}
          <IconArrow color={good ? colors.good : colors.bad} size={12} dir={delta! > 0 ? 'up' : 'down'} />
          <Text style={[s.segDelta, { color: good ? colors.good : colors.bad }]}>
            {signed(delta!, digits)}
          </Text>
        </View>
      ) : (
        <Text style={[s.segDelta, { color: colors.textFaint }]}>—</Text>
      )}
    </View>
  );
}

const s = themedStyles((colors) => ({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionTile: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  summary: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 23,
    marginTop: 10,
  },
  hlBlock: { marginTop: 16, gap: 8 },
  hlTitle: { fontSize: 10.5, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  hlRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  hlItem: { color: colors.text, fontSize: 13.5, lineHeight: 20, flex: 1 },
  // Kutucuk içi pay arttı: cetvel sayının altına rahat sığsın
  metricTile: { justifyContent: 'flex-start', paddingVertical: 18, gap: 9 },
  metricRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  rangeTag: { fontSize: 10.5, fontWeight: '600' },

  /* --- Normal aralık cetveli --- */
  scaleTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.scheme === 'dark' ? colors.bgElevated : colors.cardAlt,
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 2,
  },
  scaleBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 4,
    backgroundColor: alpha(colors.good, colors.scheme === 'dark' ? 0.4 : 0.3),
  },
  // İğne: cetvelin üstünde duran ince çubuk ve başındaki nokta
  scalePin: { position: 'absolute', alignItems: 'center', marginLeft: -5, top: -5 },
  scalePinHead: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.text,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
  scalePinStem: { width: 2.5, height: 9, borderRadius: 2, backgroundColor: colors.text, marginTop: -1 },

  segHead: { flex: 1, color: colors.textFaint, fontSize: 10, fontWeight: '700', textAlign: 'center' },
  segRow: { paddingVertical: 13, alignItems: 'flex-start' },
  segLabel: { color: colors.text, fontSize: 13.5, fontWeight: '600' },
  segValue: { color: colors.text, fontSize: 14, fontWeight: '700' },
  segDeltaRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  segDelta: { fontSize: 11, fontWeight: '700', marginTop: 2 },
}));
