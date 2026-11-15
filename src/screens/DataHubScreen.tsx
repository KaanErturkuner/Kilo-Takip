import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import BackLink from '../components/BackLink';
import { IconBook, IconFolder, IconLab, IconSport, IconTape } from '../components/Icons';
import Screen from '../components/Screen';
import {
  Mosaic,
  MosaicTile,
  TileHint,
  TileLabel,
  TileValue,
  TileSpan,
} from '../components/ui';
import { totalVolume } from '../gym';
import { t } from '../i18n';
import { useStore } from '../store';
import { alpha } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { formatShort } from '../utils';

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

/** "Dokununca açılır" işareti — sayısı olmayan kutucuklarda yönü gösterir. */
function GlyphOpen({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 12h12" {...line(color)} />
      <Path d="M12.5 7.5L17 12l-4.5 4.5" {...line(color)} />
    </Svg>
  );
}

/**
 * Kayıt sayısının görsel karşılığı: arşivler arasında en kalabalık olana
 * göre dolan çubuk. Çıplak sayı hangi arşivin daha dolu olduğunu
 * söylemiyordu; çubuk tek bakışta söylüyor. Sayı yazısı yerinde kalıyor,
 * çubuk onu tekrar ediyor.
 */
function CountBar({ count, max, color }: { count: number; max: number; color: string }) {
  const ratio = max > 0 ? Math.min(1, count / max) : 0;
  if (count === 0) {
    // Boş arşiv: kesik çizgili boş yol — "henüz bir şey yok" demek
    return <View style={s.countEmpty} />;
  }
  return (
    <View style={s.countTrack}>
      <View style={[s.countFill, { width: `${Math.max(8, ratio * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

/**
 * Kayıtlar. Antrenman, ölçü ve tahlil arşivleri aynı mantıkla çalıştığı
 * için menüde tek başlık altında toplandı — menü yedi satırdan dörde indi.
 *
 * Girişler artık alt alta eşit satırlar değil, mozaik kutucuklar: arşivin
 * kendi sayısı (seans, ölçüm, not) kutucuğun içinde büyük puntoyla durur,
 * altındaki çubuk aynı sayıyı arşivler arasında karşılaştırır, kutucuğa
 * dokunmak o arşivi açar. Böylece "kaç kaydım var" sorusu için ekrana
 * girip çıkmak gerekmiyor.
 */
export default function DataHubScreen({
  goTo,
  back,
}: {
  goTo: (key: string) => void;
  back: () => void;
}) {
  const { gymSessions, measures, labNotes } = useStore();

  const sets = gymSessions.reduce((t, s) => t + s.sets.length, 0);
  const vol = Math.round(gymSessions.reduce((t, s) => t + totalVolume(s), 0));
  const lastSession = gymSessions[gymSessions.length - 1];
  const lastMeasure = measures[measures.length - 1];

  /** Çubukların ortak ölçeği: en kalabalık arşiv tam dolu görünür. */
  const maxCount = Math.max(gymSessions.length, labNotes.length, measures.length, 1);

  type Entry = {
    key: string;
    Icon: typeof IconSport;
    label: string;
    /** Kutucuğun büyük sayısı; yoksa kutucuk yalnızca başlık ve açıklama taşır. */
    value?: string;
    unit?: string;
    /** Çubuğun dolacağı kayıt sayısı — `value` ile aynı bilgi, şekil hâli. */
    count?: number;
    /** Sayının anlatmadığı ek bilgi; sayıyı tekrar edecekse yazılmıyor. */
    summary?: string;
    hint: string;
    span: TileSpan;
    tone?: 'default' | 'accent' | 'quiet';
    /** Çubuğun rengi — arşivler birbirinden ayrışsın. */
    color?: string;
  };

  // Genişlikler satırdan satıra değişiyor: geniş olan o satırın asıl işi.
  // 1. satır  antrenman (geniş) + tahlil (dar)
  // 2. satır  ölçü datası (dar) + mezura ölçüsü al (geniş, vurgulu)
  // 3. satır  kurallar (tam)
  const rows: Entry[] = [
    {
      key: 'data',
      Icon: IconSport,
      label: t('body.data.title'),
      value: String(gymSessions.length),
      unit: t('body.data.unitSession'),
      count: gymSessions.length,
      color: colors.accent,
      summary:
        gymSessions.length === 0
          ? t('body.noRecordYet')
          : t('body.hub.workoutSummary', { n: gymSessions.length, sets, vol }),
      hint: lastSession
        ? t('body.hub.lastSession', { date: formatShort(lastSession.date) })
        : t('body.hub.workoutHint'),
      span: 'wide',
    },
    {
      key: 'labs',
      Icon: IconLab,
      label: t('body.hub.labs'),
      value: String(labNotes.length),
      unit: t('body.hub.unitNote'),
      count: labNotes.length,
      color: colors.violet,
      summary: labNotes.length === 0 ? t('body.hub.noNotes') : undefined,
      hint: t('body.hub.labsHint'),
      span: 'narrow',
    },
    {
      key: 'measureData',
      Icon: IconFolder,
      label: t('body.mdata.title'),
      value: String(measures.length),
      unit: t('body.mdata.unitMeasure'),
      count: measures.length,
      color: colors.good,
      summary: measures.length === 0 ? t('body.noRecordYet') : undefined,
      hint: lastMeasure
        ? t('body.hub.lastMeasure', { date: formatShort(lastMeasure.date) })
        : t('body.hub.measureDataHint'),
      span: 'narrow',
    },
    {
      key: 'measures',
      Icon: IconTape,
      label: t('body.hub.measures'),
      summary: t('body.hub.measuresSummary'),
      hint: t('body.hub.measuresHint'),
      span: 'wide',
      tone: 'accent',
    },
    {
      key: 'rules',
      Icon: IconBook,
      label: t('body.hub.rules'),
      summary: t('body.hub.rulesSummary'),
      hint: t('body.hub.rulesHint'),
      span: 'full',
      tone: 'quiet',
    },
  ];

  return (
    <Screen
      title={t('body.hub.title')}
      subtitle={t('body.hub.subtitle')}
      right={<BackLink onPress={back} />}
    >
      <Mosaic style={{ marginTop: 14 }}>
        {rows.map((r) => (
          <MosaicTile
            key={r.key}
            span={r.span}
            tone={r.tone}
            onPress={() => goTo(r.key)}
            accessibilityLabel={[r.label, r.value ? `${r.value} ${r.unit ?? ''}`.trim() : null, r.summary]
              .filter(Boolean)
              .join('. ')}
            accessibilityHint={r.hint}
            style={s.tile}
          >
            <View style={s.top}>
              {/* Simge kabı büyüdü: arşivin ne olduğu yazıdan önce görünür */}
              <View style={[s.iconWrap, r.tone === 'accent' && { backgroundColor: colors.card }]}>
                <r.Icon color={colors.accent} size={24} />
              </View>
              <TileLabel style={{ flex: 1 }}>{r.label}</TileLabel>
              {r.count == null ? <GlyphOpen color={colors.textFaint} size={17} /> : null}
            </View>
            {r.value ? <TileValue unit={r.unit}>{r.value}</TileValue> : null}
            {r.count != null ? (
              <CountBar count={r.count} max={maxCount} color={r.color ?? colors.accent} />
            ) : null}
            {r.summary ? (
              <Text style={s.summary} numberOfLines={2}>
                {r.summary}
              </Text>
            ) : null}
            <TileHint>{r.hint}</TileHint>
          </MosaicTile>
        ))}
      </Mosaic>
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  // Kutucuk içi nefes payı: simge büyüdüğü için alt sınır da yükseldi
  tile: { minHeight: 138, paddingVertical: 18, gap: 9 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: { color: colors.text, fontSize: 13, fontWeight: '600', lineHeight: 18 },
  countTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.scheme === 'dark' ? colors.bgElevated : colors.cardAlt,
    overflow: 'hidden',
  },
  countFill: { height: 7, borderRadius: 4 },
  countEmpty: {
    height: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: alpha(colors.textFaint, 0.6),
  },
}));
