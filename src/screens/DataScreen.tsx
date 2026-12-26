import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import ExerciseProgressCard from '../components/ExerciseProgressCard';
import ReportRange from '../components/ReportRange';
import Screen from '../components/Screen';
import {
  Empty,
  Mosaic,
  MosaicTile,
  Muted,
  Row,
  SectionTitle,
  TileAction,
  TileHint,
  TileLabel,
  TileValue,
} from '../components/ui';
import { exercisesOf, gymType, sessionMinutes, totalVolume } from '../gym';
import { t } from '../i18n';
import { buildAndShareReport } from '../report';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { GymSession } from '../types';
import { dayName, fmt } from '../utils';

function trDate(key: string): string {
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
}

/** 25/10/2026 - Pazar - Push - 16:00/17:15 */
function sessionTitle(s: GymSession): string {
  const parts = [trDate(s.date), dayName(s.date), gymType(s.type).label];
  parts.push(s.endedAt ? `${s.startedAt}/${s.endedAt}` : `${s.startedAt}/—`);
  return parts.join(' - ');
}

/**
 * Antrenman datası. Üstteki kutucuklar seans/set/hacim sayılarını
 * gösterirken Excel raporu düğmesini de kendi içinde taşıyor; seanslar
 * mozaikte akıyor, açılan seans tam genişliğe geçerek set tablosuna yer
 * açıyor. Seans silme davranışı aynı: dokun aç, uzun bas sil.
 */
export default function DataScreen({ back }: { back?: () => void }) {
  const { gymSessions, removeGymSession } = useStore();

  const [open, setOpen] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  const sessions = useMemo(
    () =>
      [...gymSessions].sort(
        (a, b) => b.date.localeCompare(a.date) || b.startedAt.localeCompare(a.startedAt)
      ),
    [gymSessions]
  );

  /** Rapor aralığı yalnızca veri olan günlerden seçilir. */
  const dates = useMemo(() => [...new Set(gymSessions.map((s) => s.date))].sort(), [gymSessions]);

  const confirmDelete = (s: GymSession) => {
    Alert.alert(t('body.data.deleteTitle'), t('body.data.deleteMsg', { title: sessionTitle(s) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => removeGymSession(s.id) },
    ]);
  };

  const generate = async (from: string, to: string) => {
    try {
      const res = await buildAndShareReport(gymSessions, from, to);
      setReportOpen(false);
      Alert.alert(
        t('body.report.ready'),
        t('body.report.workoutDone', { n: res.sessions, name: res.name })
      );
    } catch (e: any) {
      Alert.alert(t('body.report.failed'), e?.message ?? t('body.report.unknownErr'));
    }
  };

  const totals = useMemo(() => {
    const sets = gymSessions.reduce((t, s) => t + s.sets.length, 0);
    const vol = gymSessions.reduce((t, s) => t + totalVolume(s), 0);
    return { sets, vol };
  }, [gymSessions]);

  const newest = sessions[0];

  return (
    <>
      <Screen
        title={t('body.data.title')}
        subtitle={t('body.data.subtitle', {
          n: sessions.length,
          sets: totals.sets,
          kg: Math.round(totals.vol),
        })}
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
            <TileLabel>{t('body.data.saved')}</TileLabel>
            <TileValue unit={t('body.data.unitSession')}>{sessions.length}</TileValue>
            {dates.length > 0 ? (
              <TileAction
                title={t('body.report.excel')}
                onPress={() => setReportOpen(true)}
                accessibilityLabel={t('body.report.excelA11y')}
                style={{ marginTop: 4 }}
              />
            ) : (
              <TileHint>{t('body.data.needOne')}</TileHint>
            )}
          </MosaicTile>
          <MosaicTile span="narrow" tone="quiet">
            <TileLabel>{t('body.data.sets')}</TileLabel>
            <TileValue unit={t('body.data.unitSet')}>{totals.sets}</TileValue>
          </MosaicTile>

          <MosaicTile span="narrow" tone="quiet">
            <TileLabel>{t('body.data.volume')}</TileLabel>
            <TileValue unit="kg">{Math.round(totals.vol)}</TileValue>
          </MosaicTile>
          <MosaicTile span="wide" tone="quiet">
            <TileLabel>{t('body.data.last')}</TileLabel>
            <TileHint>{newest ? sessionTitle(newest) : t('body.noRecordYet')}</TileHint>
          </MosaicTile>
        </Mosaic>

        {sessions.length === 0 ? (
          <View style={{ marginTop: 20 }}>
            <Empty text={t('body.data.empty')} />
          </View>
        ) : (
          <>
            <Mosaic style={{ marginTop: 10 }}>
              <ExerciseProgressCard sessions={gymSessions} />
            </Mosaic>
            <SectionTitle>{t('body.data.sessions')}</SectionTitle>
            <Mosaic>
              {sessions.map((sess, idx) => {
                const expanded = open === sess.id;
                const mins = sessionMinutes(sess);
                const exercises = exercisesOf(sess);
                return (
                  <MosaicTile
                    key={sess.id}
                    span={expanded || idx === 0 ? 'full' : 'half'}
                    tone={idx === 0 ? 'accent' : 'default'}
                    style={s.sessTile}
                  >
                    <Pressable
                      onPress={() => setOpen(expanded ? null : sess.id)}
                      onLongPress={() => confirmDelete(sess)}
                      accessibilityRole="button"
                      accessibilityLabel={t('body.data.a11y', {
                        title: sessionTitle(sess),
                        ex: exercises.length,
                        sets: sess.sets.length,
                      })}
                      accessibilityHint={
                        expanded ? t('body.collapseHint') : t('body.data.expandHint')
                      }
                      style={({ pressed }) => [s.sessHead, pressed && { opacity: 0.7 }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={s.sessTitle}>{sessionTitle(sess)}</Text>
                        <Text style={s.sessMeta}>
                          {t('body.data.meta', {
                            ex: exercises.length,
                            sets: sess.sets.length,
                            vol: Math.round(totalVolume(sess)),
                          })}
                          {mins != null ? ` · ${t('body.data.min', { n: mins })}` : ''}
                        </Text>
                      </View>
                      <Text style={s.chev}>{expanded ? '⌄' : '›'}</Text>
                    </Pressable>

                    {expanded && (
                      <View style={s.detail}>
                        {exercises.map((ex) => {
                          const sets = sess.sets.filter((x) => x.exercise === ex);
                          return (
                            <View key={ex} style={{ marginBottom: 14 }}>
                              <Text style={s.exName}>{ex}</Text>
                              {sets.map((set, i) => (
                                <Row key={set.id} style={s.setRow}>
                                  <Text style={s.setNo}>{i + 1}</Text>
                                  {/* Kardiyo satırları kilo/tekrar değil süre taşır. */}
                                  {set.minutes != null ? (
                                    <>
                                      <Text style={s.setVal}>
                                        {t('body.data.min', { n: set.minutes })}
                                      </Text>
                                      <Text style={[s.setVal, { flex: 2 }]}>
                                        {set.kcal != null ? `~${set.kcal} kcal` : '—'}
                                      </Text>
                                    </>
                                  ) : (
                                    <>
                                      <Text style={s.setVal}>
                                        {set.weight != null ? `${fmt(set.weight, 1)} kg` : '—'}
                                      </Text>
                                      <Text style={s.setVal}>
                                        {set.reps != null ? t('body.data.reps', { n: set.reps }) : '—'}
                                      </Text>
                                      <Text style={s.setVal}>
                                        {set.rpe != null ? t('body.data.rpe', { n: set.rpe }) : '—'}
                                      </Text>
                                    </>
                                  )}
                                </Row>
                              ))}
                            </View>
                          );
                        })}
                        {sess.note ? <Muted>{sess.note}</Muted> : null}
                        <TileAction
                          title={t('body.data.deleteThis')}
                          tone="quiet"
                          onPress={() => confirmDelete(sess)}
                          accessibilityLabel={t('body.data.deleteA11y', { title: sessionTitle(sess) })}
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
        title={t('body.data.reportTitle')}
        note={t('body.data.reportNote')}
        countLabel={(from, to) =>
          t('body.data.count', {
            n: gymSessions.filter((x) => x.date >= from && x.date <= to).length,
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
  sessTile: { padding: 0, justifyContent: 'flex-start' },
  sessHead: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  sessTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  sessMeta: { color: colors.textFaint, fontSize: 11.5, marginTop: 4 },
  chev: { color: colors.textFaint, fontSize: 20 },
  detail: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  exName: { color: colors.accent, fontSize: 13, fontWeight: '800', marginBottom: 6 },
  setRow: { alignItems: 'center', paddingVertical: 4 },
  setNo: { width: 22, color: colors.textFaint, fontSize: 12, fontWeight: '800' },
  setVal: { flex: 1, color: colors.text, fontSize: 13 },
}));
