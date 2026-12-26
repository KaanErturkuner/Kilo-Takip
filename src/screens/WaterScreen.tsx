import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Modal, Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import BackLink from '../components/BackLink';
import BottleGauge from '../components/BottleGauge';
import { IconFlame, IconPencil } from '../components/Icons';
import Screen from '../components/Screen';
import {
  Button,
  Chip,
  DismissBackdrop,
  Field,
  Mosaic,
  MosaicTile,
  Muted,
  Row,
  TileAction,
  TileHint,
  TileLabel,
  TileValue,
  useSmoothValue,
} from '../components/ui';
import { t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import { useStore } from '../store';
import { alpha, radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { monthMatrix, parseNum, shiftMonth, todayKey } from '../utils';
import {
  GOAL_PRESETS,
  goalStreak,
  lastEntryToday,
  longDateLabel as formatLong,
  mlLabel,
  monthStats,
  monthTitle as monthLabel,
  totalFor,
  WATER_GOAL_MAX,
  WATER_GOAL_MIN,
  WATER_PRESETS,
  weekdayShortLabels,
  weekStats,
} from '../water';

/* ------------------------------------------------------------------ */
/* Yerel çizimler                                                      */
/* ------------------------------------------------------------------ */

/**
 * Icons.tsx ile aynı çizgisel dil: yalnızca kontur, yuvarlak uç ve köşe,
 * renk dışarıdan gelir. Kaplar bilerek aynı 40×40 kadrajda çizildi —
 * bardak kadrajın alt yarısını, damacana neredeyse tamamını doldurur,
 * böylece ölçü farkı yazıyı okumadan görünür.
 */
const line = (color: string, w = 2) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

/** Bardak — en küçük kap (200 ml). */
function ArtGlass({ color, size = 36 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M10 9h20l-2.4 22.2a3 3 0 0 1-3 2.8h-9.2a3 3 0 0 1-3-2.8L10 9Z" {...line(color, 2.2)} />
      <Path d="M11.6 18h16.8" {...line(color, 2.2)} strokeOpacity={0.5} />
      <Path d="M14.5 23.5c1.2 1.2 2.5 1.2 3.7 0" {...line(color, 2.2)} strokeOpacity={0.6} />
    </Svg>
  );
}

/** Pet şişe — orta kap (500 ml). */
function ArtBottleSmall({ color, size = 36 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Rect x={16} y={4} width={8} height={4} rx={1.2} {...line(color, 2.2)} />
      <Path d="M16.5 8v2.5c0 1.2-.8 2.2-1.9 2.7l-1.2.6A4 4 0 0 0 11 17.4V31a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4V17.4a4 4 0 0 0-2.4-3.6l-1.2-.6a3 3 0 0 1-1.9-2.7V8" {...line(color, 2.2)} />
      <Path d="M11 21h18" {...line(color, 2.2)} strokeOpacity={0.45} />
      <Path d="M11 26h18" {...line(color, 2.2)} strokeOpacity={0.45} />
    </Svg>
  );
}

/** Damacana — en büyük kap (1 litre ve üstü), kulbundan tanınır. */
function ArtCarboy({ color, size = 36 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Rect x={16} y={4} width={8} height={3.5} rx={1.2} {...line(color, 2.2)} />
      <Path d="M16 7.5v3L12.5 13A5 5 0 0 0 10 17.3V31a4 4 0 0 0 4 4h12a4 4 0 0 0 4-4V17.3A5 5 0 0 0 27.5 13L24 10.5v-3" {...line(color, 2.2)} />
      <Path d="M30 19h2a2.5 2.5 0 0 1 2.5 2.5v4A2.5 2.5 0 0 1 32 28h-2" {...line(color, 2.2)} />
      <Path d="M10.5 20.5h19" {...line(color, 2.2)} strokeOpacity={0.4} />
      <Path d="M10.5 26.5h19" {...line(color, 2.2)} strokeOpacity={0.4} />
    </Svg>
  );
}

/** Miktara göre kap çizimi — bardak, pet şişe, damacana. */
function PresetArt({ ml, color, size = 36 }: { ml: number; color: string; size?: number }) {
  if (ml <= 200) return <ArtGlass color={color} size={size} />;
  if (ml <= 500) return <ArtBottleSmall color={color} size={size} />;
  return <ArtCarboy color={color} size={size} />;
}

/** Miktarın hangi kaba karşılık geldiğini yazıyla da söyler. */
function presetVessel(ml: number): string {
  if (ml <= 200) return t('water.vessel.glass');
  if (ml <= 500) return t('water.vessel.bottle');
  return t('water.vessel.carboy');
}

/**
 * Haftalık karşılaştırmanın gün işareti: hedef tuttu / altında kaldı /
 * giriş yok / henüz gelmedi. Renk tek başına bilgi taşımasın diye her
 * durumun ayrı şekli var.
 */
type WeekMarkKind = 'reached' | 'under' | 'none' | 'future';

function WeekMark({ kind, size = 17 }: { kind: WeekMarkKind; size?: number }) {
  const color =
    kind === 'reached' ? colors.good : kind === 'under' ? colors.warn : colors.textFaint;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'future' ? (
        <Circle cx="12" cy="12" r="2.2" fill={color} />
      ) : kind === 'none' ? (
        <Path d="M7.5 12h9" {...line(color, 2)} />
      ) : (
        <>
          <Circle cx="12" cy="12" r="8.6" {...line(color, 1.8)} />
          {kind === 'reached' ? (
            <Path d="M8 12.3l2.8 2.8 5.2-5.9" {...line(color, 2.2)} />
          ) : (
            /* Yarım dolu: hedefin altında kalınan gün */
            <Path d="M4.6 14.4a8.6 8.6 0 0 0 14.8 0z" fill={color} />
          )}
        </>
      )}
    </Svg>
  );
}

/**
 * Haftalık karşılaştırmanın tek sütunu. Su eklenince sütunun boyu
 * zıplamak yerine yükseliyor; bu yüzden ayrı bir bileşen — yükseklik
 * animasyonu için her sütunun kendi değeri gerekiyor.
 *
 * Sütun sayısı sabit yedi: `Mosaic` içindeki uzun listelerde satır
 * başına animasyon kurulmuyor, burada yalnızca özet göstergesi var.
 *
 * Erişilebilirlik: etiket her zaman gerçek miktarı söylüyor, çizimin
 * ara değerini değil.
 */
function WeekColumn({
  label,
  amountText,
  accessibilityLabel,
  ratio,
  reached,
  isToday,
  kind,
}: {
  label: string;
  amountText: string;
  accessibilityLabel: string;
  ratio: number;
  reached: boolean;
  isToday: boolean;
  kind: WeekMarkKind;
}) {
  const anim = useSmoothValue(Math.max(0, Math.min(1, ratio)));
  const height = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={s.dayCol} accessible accessibilityLabel={accessibilityLabel}>
      <Text style={[s.dayAmount, isToday && { color: colors.accent }]}>{amountText}</Text>
      <View style={s.barTrack}>
        {/* Hedef çizgisi: sütunun tamamı günlük hedefe karşılık gelir */}
        <View style={s.goalLine} />
        <Animated.View
          style={[
            s.barFill,
            { height, backgroundColor: reached ? colors.good : colors.accent },
          ]}
        />
      </View>
      <Text style={[s.dayName, isToday && { color: colors.accent, fontWeight: '800' }]}>
        {label}
      </Text>
      <WeekMark kind={kind} />
    </View>
  );
}

export default function WaterScreen({ back }: { back: () => void }) {
  const { water, settings, addWater, addWaterOn, removeWater, updateSettings } = useStore();
  const today = todayKey();

  /** "Kendin gir" pencereleri: miktar ve gecmis gun. */
  const [customAmount, setCustomAmount] = useState(false);
  const [customText, setCustomText] = useState("");
  const [pastEntry, setPastEntry] = useState<string | null>(null);
  const [pastText, setPastText] = useState("");
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalText, setGoalText] = useState('');
  /** Geçmiş bloğu açık mı — ekranın başını kaplamasın diye kapalı başlar. */
  const [historyOpen, setHistoryOpen] = useState(false);
  /** Haftalık özet yerine aylık takvim gösterilsin mi. */
  const [detailed, setDetailed] = useState(false);
  /** Bugünün giriş listesi açık mı. */
  const [entriesOpen, setEntriesOpen] = useState(false);
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  /** Aylık görünümde dokunulan gün — o günün miktarı altta gösterilir. */
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  const flash = useRef(new Animated.Value(0)).current;
  const [flashText, setFlashText] = useState('');

  const goal = settings.waterGoalMl;
  const total = useMemo(() => totalFor(water, today), [water, today]);
  const week = useMemo(() => weekStats(water, today, goal), [water, today, goal]);
  const streak = useMemo(() => goalStreak(water, today, goal), [water, today, goal]);
  const last = lastEntryToday(water, today);
  const weekReached = week.filter((d) => d.reached).length;

  const todayEntries = useMemo(
    () =>
      water
        .filter((e) => e.date === today)
        .sort((a, b) => b.at.localeCompare(a.at)),
    [water, today]
  );

  useEffect(() => {
    if (!flashText) return;
    flash.setValue(0);
    Animated.sequence([
      Animated.timing(flash, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(1200),
      Animated.timing(flash, {
        toValue: 0,
        duration: 400,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => setFlashText(''));
  }, [flashText, flash]);

  /** Hazır miktar kutucuğu: seçme + onaylama yok, tek dokunuşta eklenir. */
  const drink = (ml: number) => {
    addWater(ml);
    setFlashText(t('water.flash.drank', { amount: mlLabel(ml) }));
  };

  /** Son girişi tek dokunuşla geri alır — yanlış kutucuğa basıldığında. */
  const undoLast = () => {
    if (!last) return;
    removeWater(last.id);
    setFlashText(t('water.flash.undone', { amount: mlLabel(last.ml) }));
  };

  const saveCustomGoal = () => {
    const n = parseNum(goalText);
    if (n == null || n < WATER_GOAL_MIN || n > WATER_GOAL_MAX) {
      Alert.alert(
        t('water.goal.outOfRangeTitle'),
        t('water.goal.outOfRangeBody', { min: WATER_GOAL_MIN, max: WATER_GOAL_MAX })
      );
      return;
    }
    updateSettings({ waterGoalMl: Math.round(n) });
    setGoalText('');
    Keyboard.dismiss();
  };

  const month = useMemo(
    () => monthStats(water, cursor.year, cursor.month, goal),
    [water, cursor, goal]
  );
  const monthGrid = useMemo(
    () => monthMatrix(cursor.year, cursor.month),
    [cursor]
  );

  const confirmRemove = (id: string, ml: number) => {
    Alert.alert(t('water.remove.title'), t('water.remove.body', { amount: mlLabel(ml) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => removeWater(id) },
    ]);
  };

  const remaining = Math.max(0, goal - total);
  /** Kısa gün adları — geçerli dille, her render'da. */
  const weekdays = weekdayShortLabels();

  return (
    <Screen
      title={t('water.title')}
      subtitle={formatLong(today)}
      right={<BackLink onPress={back} label={t('water.back')} />}
    >
      <Mosaic style={{ marginTop: 8 }}>
        {/* Günün durumu: şişe görseli, içilen miktar ve hedefe kalan */}
        <MosaicTile span="full">
          <View style={{ alignItems: 'center' }}>
            <BottleGauge value={total} goal={goal} height={248} />

            <Animated.View
              style={[
                s.flash,
                {
                  opacity: flash,
                  transform: [
                    { translateY: flash.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
                  ],
                },
              ]}
              pointerEvents="none"
            >
              <Text style={s.flashText}>{flashText}</Text>
            </Animated.View>
          </View>

          <TileLabel>{t('water.todayDrank')}</TileLabel>
          <TileValue>{mlLabel(total)}</TileValue>
          <TileHint>
            {remaining > 0
              ? t('water.leftToGoal', { left: mlLabel(remaining), goal: mlLabel(goal) })
              : t('water.goalDone', { goal: mlLabel(goal) })}
            {last ? ` · ${t('water.lastAt', { time: last.at })}` : ''}
          </TileHint>
        </MosaicTile>

        {/* Sık kullanılan miktarlar — her biri tek dokunuşta kaydeder.
            Kabın çizimi ölçeği anlatıyor: bardak küçük, damacana büyük. */}
        {WATER_PRESETS.map((p, i) => (
          <MosaicTile
            key={p.ml}
            span="third"
            tone="accent"
            tourId={i === 0 ? 'water.add' : undefined}
            onPress={() => drink(p.ml)}
            accessibilityLabel={t('water.preset.a11y', {
              amount: t(p.labelKey),
              vessel: presetVessel(p.ml),
            })}
            accessibilityHint={t('water.preset.a11yHint')}
          >
            <View style={s.presetArt}>
              <PresetArt ml={p.ml} color={colors.accent} size={40} />
            </View>
            <TileLabel>{t(p.labelKey)}</TileLabel>
            <TileHint>{t('water.preset.add', { vessel: presetVessel(p.ml) })}</TileHint>
          </MosaicTile>
        ))}

        {/* Son girişi geri alma — yanlış kutucuğa basıldığında tek dokunuş */}
        {last ? (
          <MosaicTile
            span="wide"
            tourId="water.undo"
            onPress={undoLast}
            accessibilityLabel={t('water.undo.a11y', { amount: mlLabel(last.ml), time: last.at })}
            accessibilityHint={t('water.undo.a11yHint')}
          >
            <TileLabel>{t('water.undo.label')}</TileLabel>
            <TileValue>{mlLabel(last.ml)}</TileValue>
            <TileHint>{t('water.undo.hint', { time: last.at })}</TileHint>
          </MosaicTile>
        ) : (
          <MosaicTile span="wide" tone="quiet">
            <TileLabel>{t('water.last.label')}</TileLabel>
            <TileHint>{t('water.last.empty')}</TileHint>
          </MosaicTile>
        )}

        {/* Hazır miktarların dışında bir değer girmek için */}
        <MosaicTile
          span="narrow"
          onPress={() => {
            setCustomText('');
            setCustomAmount(true);
          }}
          accessibilityLabel={t('water.custom.title')}
          accessibilityHint={t('water.custom.a11yHint')}
        >
          <View style={s.presetArt}>
            <IconPencil color={colors.textDim} size={30} />
          </View>
          <TileLabel>{t('water.custom.label')}</TileLabel>
          <TileHint>{t('water.custom.hint')}</TileHint>
        </MosaicTile>

        {/* İkincil bloklar: geçmiş ve hedef — dar kutucuklarda, kapalı başlar */}
        <MosaicTile
          span="wide"
          onPress={() => setHistoryOpen((v) => !v)}
          accessibilityLabel={t(historyOpen ? 'water.week.a11yClose' : 'water.week.a11yOpen', {
            n: weekReached,
          })}
          accessibilityHint={t('water.week.a11yHint')}
        >
          <TileLabel>{t('water.week.label')}</TileLabel>
          <TileValue unit={t('water.week.unit')}>{weekReached}</TileValue>
          <TileHint>{historyOpen ? t('water.history.close') : t('water.history.open')}</TileHint>
        </MosaicTile>

        <MosaicTile
          span="narrow"
          onPress={() => setEditingGoal((v) => !v)}
          accessibilityLabel={t(editingGoal ? 'water.goal.a11yClose' : 'water.goal.a11yEdit', {
            goal: mlLabel(goal),
          })}
          accessibilityHint={t('water.goal.a11yHint')}
        >
          <TileLabel>{t('water.goal.label')}</TileLabel>
          <TileValue>{mlLabel(goal)}</TileValue>
          <View style={s.streakRow}>
            {streak > 0 ? <IconFlame color={colors.warn} size={14} /> : null}
            <TileHint style={{ flex: 1 }}>
              {streak > 0 ? t('water.goal.streak', { n: streak }) : t('water.goal.catch')}
            </TileHint>
          </View>
        </MosaicTile>

        {/* Hedef düzenleyici — yalnızca açıldığında yer kaplar */}
        {editingGoal ? (
          <MosaicTile span="full">
            <TileLabel>{t('water.goal.change')}</TileLabel>
            <View style={s.goalChips}>
              {GOAL_PRESETS.map((g) => (
                <Chip
                  key={g}
                  label={mlLabel(g)}
                  active={goal === g}
                  onPress={() => {
                    Keyboard.dismiss();
                    setGoalText('');
                    updateSettings({ waterGoalMl: g });
                  }}
                />
              ))}
            </View>
            <Row style={{ marginTop: 10, alignItems: 'flex-end' }}>
              <Field
                label={t('water.goal.fieldLabel')}
                value={goalText}
                onChangeText={setGoalText}
                placeholder={String(goal)}
                keyboardType="number-pad"
                returnKeyType="done"
                onSubmitEditing={saveCustomGoal}
                suffix="ml"
              />
              <Button title={t('common.save')} onPress={saveCustomGoal} />
            </Row>
            <Muted style={{ marginTop: 4 }}>
              {t('water.goal.rangeHint', { min: WATER_GOAL_MIN, max: WATER_GOAL_MAX })}
            </Muted>
            <TileAction
              title={t('common.done')}
              tone="quiet"
              onPress={() => setEditingGoal(false)}
              accessibilityLabel={t('water.goal.closeA11y')}
              style={{ marginTop: 6 }}
            />
          </MosaicTile>
        ) : null}

        {/* Geçmiş: hafta özeti ↔ aylık takvim */}
        {historyOpen ? (
          <MosaicTile span="full">
            <View style={s.panelHead}>
              <TileLabel>
                {detailed ? t('water.history.monthly') : t('water.week.label')}
              </TileLabel>
              <TileAction
                title={detailed ? t('water.history.simple') : t('water.history.detailed')}
                tone="quiet"
                onPress={() => setDetailed((v) => !v)}
                accessibilityLabel={
                  detailed ? t('water.history.toWeekly') : t('water.history.toMonthly')
                }
              />
            </View>

            {detailed ? (
              <>
                <View style={s.monthHead}>
                  <Pressable
                    onPress={() => setCursor((c) => shiftMonth(c.year, c.month, -1))}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={t('water.month.prev')}
                    style={s.navBtn}
                  >
                    <Text style={s.navText}>‹</Text>
                  </Pressable>
                  <Text style={s.monthLabel}>{monthLabel(cursor.year, cursor.month)}</Text>
                  <Pressable
                    onPress={() => setCursor((c) => shiftMonth(c.year, c.month, 1))}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={t('water.month.next')}
                    style={s.navBtn}
                  >
                    <Text style={s.navText}>›</Text>
                  </Pressable>
                </View>

                <View style={s.gridRow}>
                  {weekdays.map((wd) => (
                    <Text key={wd} style={s.gridWeekday}>
                      {wd}
                    </Text>
                  ))}
                </View>

                {monthGrid.map((wk, wi) => (
                  <View key={wi} style={s.gridRow}>
                    {wk.map((key, di) => {
                      if (!key) return <View key={di} style={s.cellBox} />;
                      const stat = month.byDate[key];
                      const ratio = stat ? Math.min(1, stat.total / goal) : 0;
                      const isToday = key === today;
                      const picked = key === pickedDay;
                      return (
                        <Pressable
                          key={key}
                          onPress={() => setPickedDay(picked ? null : key)}
                          accessibilityRole="button"
                          accessibilityLabel={[
                            formatLong(key),
                            mlLabel(stat?.total ?? 0),
                            stat?.reached ? t('water.status.reached') : null,
                            isToday ? t('water.status.today') : null,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                          accessibilityState={{ selected: picked }}
                          style={s.cellBox}
                        >
                          <View
                            style={[
                              s.cell,
                              isToday && { borderColor: colors.accent, borderWidth: 1.8 },
                              picked && { borderColor: colors.text, borderWidth: 2 },
                            ]}
                          >
                            {/* Günün doluluğu karenin içinde yükselen su
                                seviyesi gibi çiziliyor: oran renk yoğunluğuna
                                değil yüksekliğe bakılarak da okunabilsin. */}
                            {ratio > 0 ? (
                              <View
                                style={[
                                  s.cellFill,
                                  {
                                    height: `${Math.max(14, ratio * 100)}%`,
                                    backgroundColor: stat?.reached
                                      ? alpha(colors.good, 0.9)
                                      : alpha(colors.accent, 0.55),
                                  },
                                ]}
                              />
                            ) : null}
                            <Text style={[s.cellDay, stat?.reached && { color: colors.onAccent }]}>
                              {Number(key.slice(8, 10))}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}

                {pickedDay && (
                  <View style={s.dayDetail}>
                    <Text style={s.dayDetailDate}>{formatLong(pickedDay)}</Text>
                    <Text style={s.dayDetailValue}>
                      {mlLabel(month.byDate[pickedDay]?.total ?? 0)}
                      <Text style={s.dayDetailGoal}> / {mlLabel(goal)}</Text>
                    </Text>
                    <Text
                      style={[
                        s.dayDetailNote,
                        { color: month.byDate[pickedDay]?.reached ? colors.good : colors.textDim },
                      ]}
                    >
                      {month.byDate[pickedDay]
                        ? month.byDate[pickedDay].reached
                          ? t('water.day.reached')
                          : t('water.day.short', {
                              amount: mlLabel(Math.max(0, goal - month.byDate[pickedDay].total)),
                            })
                        : t('water.day.none')}
                    </Text>
                    {/* Geçmiş günü sonradan doldurmak için */}
                    <Button
                      title={t('water.day.enterPast')}
                      variant="soft"
                      onPress={() => {
                        setPastText(String(month.byDate[pickedDay]?.total ?? ''));
                        setPastEntry(pickedDay);
                      }}
                      style={{ marginTop: 10 }}
                    />
                  </View>
                )}

                <View style={s.monthSummary}>
                  <View style={s.sumItem}>
                    <Text style={s.sumValue}>{month.reached}</Text>
                    <Text style={s.sumLabel}>{t('water.month.reachedDays')}</Text>
                  </View>
                  <View style={s.sumItem}>
                    <Text style={s.sumValue}>{month.days}</Text>
                    <Text style={s.sumLabel}>{t('water.month.loggedDays')}</Text>
                  </View>
                  <View style={s.sumItem}>
                    <Text style={s.sumValue}>
                      {month.days ? mlLabel(Math.round(month.average)) : '—'}
                    </Text>
                    <Text style={s.sumLabel}>{t('water.month.average')}</Text>
                  </View>
                </View>
                <Muted style={{ marginTop: 10 }}>{t('water.month.legend')}</Muted>
              </>
            ) : (
              <>
                {/*
                  Haftanın karşılaştırması: her gün bir sütun, sütunun boyu
                  o günün hedefe oranı. Kesik hedef çizgisi sütunların
                  nereye varması gerektiğini gösterir; alttaki işaret durumu
                  şekille tekrar eder.
                */}
                <View style={s.week}>
                  {week.map((wd, i) => {
                    const ratio = goal > 0 ? Math.min(1, wd.total / goal) : 0;
                    const isToday = wd.date === today;
                    const future = wd.date > today;
                    const kind: WeekMarkKind = future
                      ? 'future'
                      : wd.reached
                      ? 'reached'
                      : wd.total > 0
                      ? 'under'
                      : 'none';
                    return (
                      <WeekColumn
                        key={wd.date}
                        label={weekdays[i]}
                        amountText={wd.total > 0 ? mlLabel(wd.total) : '—'}
                        accessibilityLabel={`${formatLong(wd.date)}, ${mlLabel(wd.total)}, ${t(
                          future
                            ? 'water.status.future'
                            : wd.reached
                            ? 'water.status.reached'
                            : wd.total > 0
                            ? 'water.status.under'
                            : 'water.status.none'
                        )}`}
                        ratio={ratio}
                        reached={wd.reached}
                        isToday={isToday}
                        kind={kind}
                      />
                    );
                  })}
                </View>
                {/* İşaretlerin sözlüğü — çizimi okuyamayan için yazılı karşılığı */}
                <View style={s.legend}>
                  <View style={s.legendItem}>
                    <WeekMark kind="reached" size={15} />
                    <Text style={s.legendText}>{t('water.status.reached')}</Text>
                  </View>
                  <View style={s.legendItem}>
                    <WeekMark kind="under" size={15} />
                    <Text style={s.legendText}>{t('water.status.under')}</Text>
                  </View>
                  <View style={s.legendItem}>
                    <WeekMark kind="none" size={15} />
                    <Text style={s.legendText}>{t('water.status.none')}</Text>
                  </View>
                </View>
              </>
            )}
          </MosaicTile>
        ) : null}

        {/* Bugünün girişleri — sayı dışarıda, liste dokununca açılıyor */}
        <MosaicTile span="full" tone="quiet">
          <Pressable
            onPress={() => setEntriesOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={t(
              entriesOpen ? 'water.entries.a11yClose' : 'water.entries.a11yOpen',
              { n: todayEntries.length, total: mlLabel(total) }
            )}
            style={({ pressed }) => [s.entriesHead, pressed && { opacity: 0.7 }]}
          >
            <View style={{ flex: 1 }}>
              <TileLabel>{t('water.entries.label')}</TileLabel>
              <TileHint>
                {todayEntries.length === 0
                  ? t('water.entries.empty')
                  : t('water.entries.summary', { n: todayEntries.length, total: mlLabel(total) })}
              </TileHint>
            </View>
            <Text style={s.entriesMark}>{entriesOpen ? '⌄' : '›'}</Text>
          </Pressable>

          {entriesOpen && todayEntries.length > 0 ? (
            <View style={{ marginTop: 4 }}>
              {todayEntries.map((e) => (
                <Pressable
                  key={e.id}
                  onLongPress={() => confirmRemove(e.id, e.ml)}
                  accessibilityRole="button"
                  accessibilityLabel={t('water.entries.itemA11y', {
                    time: e.at,
                    amount: mlLabel(e.ml),
                  })}
                  accessibilityHint={t('water.entries.itemHint')}
                  style={s.entry}
                >
                  <Text style={s.entryTime}>{e.at}</Text>
                  <Text style={s.entryMl}>{mlLabel(e.ml)}</Text>
                </Pressable>
              ))}
              <Muted style={{ marginTop: 6 }}>{t('water.entries.longPressHint')}</Muted>
            </View>
          ) : null}
        </MosaicTile>
      </Mosaic>

      {/* Kendi miktarını gir — kaydedildiğinde doğrudan eklenir */}
      <AmountDialog
        visible={customAmount}
        title={t('water.custom.title')}
        hint={t('water.custom.dialogHint')}
        value={customText}
        onChangeText={setCustomText}
        onCancel={() => setCustomAmount(false)}
        onSave={() => {
          const n = parseNum(customText);
          if (n == null || n <= 0 || n > 3000) {
            Alert.alert(
              t('water.invalid.title'),
              t('water.invalid.range', { min: 1, max: 3000 })
            );
            return;
          }
          setCustomAmount(false);
          drink(Math.round(n));
        }}
      />

      {/* Geçmiş güne giriş */}
      <AmountDialog
        visible={pastEntry != null}
        title={pastEntry ? formatLong(pastEntry) : ''}
        hint={t('water.past.hint')}
        value={pastText}
        onChangeText={setPastText}
        onCancel={() => setPastEntry(null)}
        onSave={() => {
          const n = parseNum(pastText);
          if (n == null || n < 0 || n > WATER_GOAL_MAX * 2) {
            Alert.alert(
              t('water.invalid.title'),
              t('water.invalid.range', { min: 0, max: WATER_GOAL_MAX * 2 })
            );
            return;
          }
          if (pastEntry) addWaterOn(pastEntry, Math.round(n));
          setPastEntry(null);
        }}
      />
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  flash: {
    position: 'absolute',
    top: 10,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  flashText: { color: colors.accent, fontSize: 14, fontWeight: '800' },
  // Kap çizimleri kutucuğun üstünde nefes payı bırakan bir alanda durur
  presetArt: { height: 42, alignItems: 'flex-start', justifyContent: 'center', marginBottom: 2 },
  streakRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  goalChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 6,
  },
  monthHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: {
    width: 36,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: { color: colors.text, fontSize: 20, fontWeight: '700', lineHeight: 24 },
  monthLabel: { color: colors.text, fontSize: 15.5, fontWeight: '800' },
  gridRow: { flexDirection: 'row' },
  gridWeekday: {
    flex: 1,
    textAlign: 'center',
    color: colors.textFaint,
    fontSize: 10,
    fontWeight: '700',
    paddingBottom: 6,
  },
  cellBox: { flex: 1, alignItems: 'center', paddingVertical: 3.5 },
  cell: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    overflow: 'hidden',
  },
  cellFill: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  cellDay: { color: colors.text, fontSize: 12.5, fontWeight: '700' },
  dayDetail: {
    marginTop: 14,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
  },
  dayDetailDate: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  dayDetailValue: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 4 },
  dayDetailGoal: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  dayDetailNote: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  monthSummary: { flexDirection: 'row', marginTop: 14 },
  sumItem: { flex: 1, alignItems: 'center' },
  sumValue: { color: colors.text, fontSize: 17, fontWeight: '800' },
  sumLabel: { color: colors.textFaint, fontSize: 10.5, marginTop: 3, textAlign: 'center' },
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 4 },
  dayCol: { flex: 1, alignItems: 'center', gap: 7 },
  dayAmount: { color: colors.textFaint, fontSize: 9.5, fontWeight: '700' },
  barTrack: {
    width: '100%',
    height: 92,
    borderRadius: 7,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  // Sütunun tepesi günlük hedef: çizgi nereye varılması gerektiğini söyler
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 1.5,
    backgroundColor: alpha(colors.accent, 0.6),
  },
  barFill: { width: '100%', borderRadius: 6 },
  dayName: { color: colors.textDim, fontSize: 10.5, fontWeight: '700' },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: alpha(colors.border, colors.scheme === 'dark' ? 0.35 : 0.5),
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { color: colors.textDim, fontSize: 11.5, fontWeight: '600' },
  entriesHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  entriesMark: { color: colors.textFaint, fontSize: 20, fontWeight: '700' },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  entryTime: { color: colors.textDim, fontSize: 13.5, fontWeight: '600' },
  entryMl: { color: colors.text, fontSize: 15, fontWeight: '700' },
}));

/**
 * Tek alanlı küçük soru penceresi — "kendin gir" ve geçmiş gün girişi
 * aynı kalıbı kullanıyor.
 */
function AmountDialog({
  visible,
  title,
  hint,
  value,
  onChangeText,
  onSave,
  onCancel,
}: {
  visible: boolean;
  title: string;
  hint: string;
  value: string;
  onChangeText: (t: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 16);
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onCancel}>
      <View style={d.bg}>
        <DismissBackdrop />
        <View style={[d.card, { paddingBottom: pad }]}>
          <Text style={d.title}>{title}</Text>
          <Muted style={{ marginTop: 6, lineHeight: 18 }}>{hint}</Muted>
          <Row style={{ marginTop: 14 }}>
            <Field
              value={value}
              onChangeText={onChangeText}
              keyboardType="number-pad"
              placeholder="0"
              suffix="ml"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={onSave}
            />
          </Row>
          <Row style={{ marginTop: 16 }}>
            <Button title={t('common.cancel')} variant="ghost" onPress={onCancel} style={{ flex: 1 }} />
            <Button title={t('common.save')} onPress={onSave} style={{ flex: 1.2 }} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}

const d = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  card: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
}));
