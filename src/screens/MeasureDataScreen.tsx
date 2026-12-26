import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import ReportRange from '../components/ReportRange';
import Screen from '../components/Screen';
import {
  Empty,
  Mosaic,
  MosaicTile,
  Muted,
  SectionTitle,
  TileAction,
  TileHint,
  TileLabel,
  TileValue,
} from '../components/ui';
import { t } from '../i18n';
import { MEASURE_SITES } from '../plan';
import { buildAndShareMeasureReport } from '../report';
import { siteLabel } from '../reportBuild';
import { useStore } from '../store';
import { colors, themedStyles } from '../themeContext';
import { MeasureEntry } from '../types';
import { dayName, fmt, formatLong, signed } from '../utils';

function trDate(key: string): string {
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Vücut ölçü datası. Üstteki kutucuklar sayıyı ve o sayıyla yapılacak işi
 * (Excel raporu) bir arada tutuyor; kayıtlar ise açılmadan önce bile en
 * çok değişen iki bölgeyi gösteriyor, böylece "ne değişti" sorusu için
 * her kaydı açmak gerekmiyor.
 */
export default function MeasureDataScreen({ back }: { back?: () => void }) {
  const { measures, removeMeasure } = useStore();

  const [open, setOpen] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  /** Yeniden eskiye — son ölçüm en üstte. */
  const entries = useMemo(
    () => [...measures].sort((a, b) => b.date.localeCompare(a.date)),
    [measures]
  );
  const dates = useMemo(() => [...new Set(measures.map((m) => m.date))].sort(), [measures]);

  /** Bir ölçümün kendinden önceki ölçüme göre farkı. */
  const previousOf = (entry: MeasureEntry): MeasureEntry | undefined => {
    const earlier = measures.filter((m) => m.date < entry.date);
    return earlier[earlier.length - 1];
  };

  const confirmDelete = (entry: MeasureEntry) => {
    Alert.alert(
      t('body.deleteMeasureTitle'),
      t('body.deleteMeasureMsg', { date: formatLong(entry.date) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: () => removeMeasure(entry.date) },
      ]
    );
  };

  const generate = async (from: string, to: string) => {
    try {
      const res = await buildAndShareMeasureReport(measures, from, to);
      setReportOpen(false);
      Alert.alert(
        t('body.report.ready'),
        t('body.report.measureDone', { n: res.entries, name: res.name })
      );
    } catch (e: any) {
      Alert.alert(t('body.report.failed'), e?.message ?? t('body.report.unknownErr'));
    }
  };

  const filled = useMemo(() => {
    const keys = new Set<string>();
    for (const m of measures) for (const k of Object.keys(m.values)) keys.add(k);
    return keys.size;
  }, [measures]);

  return (
    <>
      <Screen
        title={t('body.mdata.title')}
        subtitle={t('body.mdata.subtitle', { n: entries.length, k: filled })}
        right={
          back ? (
            <Pressable
              onPress={back}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('body.backHubA11y')}
            >
              <Text style={s.link}>{t('body.backHub')}</Text>
            </Pressable>
          ) : undefined
        }
      >
        <Mosaic style={{ marginTop: 10 }}>
          <MosaicTile span="wide" tone="accent">
            <TileLabel>{t('body.savedMeasures')}</TileLabel>
            <TileValue unit={t('body.mdata.unitMeasure')}>{entries.length}</TileValue>
            {dates.length > 0 ? (
              <TileAction
                title={t('body.report.excel')}
                onPress={() => setReportOpen(true)}
                accessibilityLabel={t('body.report.excelA11y')}
                style={{ marginTop: 4 }}
              />
            ) : (
              <TileHint>{t('body.mdata.needOne')}</TileHint>
            )}
          </MosaicTile>
          <MosaicTile span="narrow" tone="quiet">
            <TileLabel>{t('body.mdata.tracked')}</TileLabel>
            <TileValue unit={t('body.mdata.unitRegion')}>{filled}</TileValue>
            <TileHint>
              {entries[0] ? t('body.mdata.last', { date: trDate(entries[0].date) }) : t('body.notYet')}
            </TileHint>
          </MosaicTile>
        </Mosaic>

        {entries.length === 0 ? (
          <View style={{ marginTop: 20 }}>
            <Empty text={t('body.mdata.empty')} />
          </View>
        ) : (
          <>
            <SectionTitle>{t('body.analysis.measurements')}</SectionTitle>
            <Mosaic>
              {entries.map((entry, idx) => {
                const expanded = open === entry.date;
                const prev = previousOf(entry);
                const sites = MEASURE_SITES.filter((x) => entry.values[x.key] != null);

                /** Açmadan görünsün diye: önceki ölçüme göre en çok oynayan iki bölge. */
                const movers = prev
                  ? sites
                      .map((x) => ({ label: siteLabel(x), d: entry.values[x.key] - (prev.values[x.key] ?? NaN) }))
                      .filter((x) => Number.isFinite(x.d) && Math.abs(x.d) >= 0.05)
                      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
                      .slice(0, 2)
                  : [];

                return (
                  <MosaicTile
                    key={entry.date}
                    span={expanded || idx === 0 ? 'full' : 'half'}
                    tone={idx === 0 ? 'accent' : 'default'}
                    style={s.entryTile}
                  >
                    <Pressable
                      onPress={() => setOpen(expanded ? null : entry.date)}
                      onLongPress={() => confirmDelete(entry)}
                      accessibilityRole="button"
                      accessibilityLabel={t('body.mdata.entryA11y', {
                        date: trDate(entry.date),
                        day: dayName(entry.date),
                        n: sites.length,
                      })}
                      accessibilityHint={
                        expanded ? t('body.collapseHint') : t('body.mdata.expandHint')
                      }
                      style={({ pressed }) => [s.head, pressed && { opacity: 0.7 }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={s.title}>
                          {trDate(entry.date)} - {dayName(entry.date)}
                        </Text>
                        <Text style={s.meta}>
                          {t('body.mdata.regions', { n: sites.length })}
                          {entry.values['belgobekhizasi'] != null
                            ? ` · ${t('body.mdata.waist', { v: fmt(entry.values['belgobekhizasi']) })}`
                            : ''}
                          {entry.values['kilokg'] != null
                            ? ` · ${fmt(entry.values['kilokg'])} kg`
                            : ''}
                        </Text>
                        {movers.length > 0 ? (
                          <Text style={s.movers}>
                            {movers.map((x) => `${x.label} ${signed(x.d)}`).join(' · ')}
                          </Text>
                        ) : null}
                      </View>
                      <Text style={s.chev}>{expanded ? '⌄' : '›'}</Text>
                    </Pressable>

                    {expanded && (
                      <View style={s.detail}>
                        {sites.map((site) => {
                          const v = entry.values[site.key];
                          const p = prev?.values[site.key];
                          const diff = p != null ? v - p : undefined;
                          return (
                            <View key={site.key} style={s.row}>
                              <Text style={s.rowLabel}>{siteLabel(site)}</Text>
                              <Text style={s.rowVal}>{fmt(v)}</Text>
                              <Text
                                style={[
                                  s.rowDiff,
                                  {
                                    color:
                                      diff == null
                                        ? colors.textFaint
                                        : diff <= 0
                                        ? colors.good
                                        : colors.warn,
                                  },
                                ]}
                              >
                                {diff == null ? '—' : signed(diff)}
                              </Text>
                            </View>
                          );
                        })}
                        <Muted style={{ marginTop: 10 }}>
                          {prev
                            ? t('body.mdata.diffNoteDate', { date: trDate(prev.date) })
                            : t('body.mdata.diffNote')}
                        </Muted>
                        <TileAction
                          title={t('body.mdata.deleteThis')}
                          tone="quiet"
                          onPress={() => confirmDelete(entry)}
                          accessibilityLabel={t('body.deleteMeasureA11y', { date: formatLong(entry.date) })}
                          style={{ alignSelf: 'flex-start', marginTop: 10 }}
                        />
                      </View>
                    )}
                  </MosaicTile>
                );
              })}
            </Mosaic>
            <Muted style={{ textAlign: 'center', marginTop: 10 }}>{t('body.tapHint')}</Muted>
          </>
        )}
      </Screen>

      <ReportRange
        visible={reportOpen}
        dates={dates}
        title={t('body.mdata.reportTitle')}
        note={t('body.mdata.reportNote')}
        countLabel={(from, to) =>
          t('body.mdata.count', {
            n: measures.filter((x) => x.date >= from && x.date <= to).length,
          })
        }
        onClose={() => setReportOpen(false)}
        onGenerate={generate}
      />
    </>
  );
}

const s = themedStyles((colors) => ({
  link: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  entryTile: { padding: 0, justifyContent: 'flex-start' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  title: { color: colors.text, fontSize: 14, fontWeight: '800' },
  meta: { color: colors.textFaint, fontSize: 11.5, marginTop: 4 },
  movers: { color: colors.textDim, fontSize: 11.5, fontWeight: '700', marginTop: 4 },
  chev: { color: colors.textFaint, fontSize: 20 },
  detail: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, gap: 10 },
  rowLabel: { flex: 1, color: colors.text, fontSize: 13.5 },
  rowVal: { width: 58, textAlign: 'right', color: colors.text, fontSize: 14, fontWeight: '700' },
  rowDiff: { width: 52, textAlign: 'right', fontSize: 12.5, fontWeight: '700' },
}));
