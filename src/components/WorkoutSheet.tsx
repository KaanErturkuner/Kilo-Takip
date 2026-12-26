import React, { useMemo, useState } from 'react';
import { Keyboard, Modal, Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayTitle, typeFromDayName } from '../gym';
import { t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import { useStore } from '../store';
import { colors, themedStyles } from '../themeContext';
import { Workout } from '../types';
import { addDays, formatLong, parseNum, uid } from '../utils';
import { typeOf, WORKOUT_TYPES } from '../workouts';
import { WorkoutIcon } from './Icons';
import KeyboardScroll from './KeyboardScroll';
import {
  Button,
  Field,
  Mosaic,
  MosaicTile,
  Row,
  TileHint,
  TileLabel,
  TileValue,
  TileSpan,
} from './ui';

/** "Kaç hafta tekrarlansın" — 0 yalnızca seçili günü ekler. */
const REPEATS = [0, 4, 8];

/** Tekrar seçeneğinin metinleri — render sırasında çevrilir. */
function repeatText(key: number): { label: string; hint: string } {
  return key === 0
    ? { label: t('sport.sheet.repeatOnce'), hint: t('sport.sheet.repeatOnceHint') }
    : { label: t('sport.sheet.repeatWeeks', { n: key }), hint: t('sport.sheet.repeatWeeksHint') };
}

/** Klavye açmadan seçilebilen süreler — kullanıcı çoğu kez buradan seçer. */
const DURATIONS = [30, 45, 60, 75];

/**
 * Mozaikte sıra değiştikçe genişlik de değişsin: ilk kutucuk geniş,
 * ikincisi dar, gerisi yarım. Sıraya bağlı olduğu için seçim değişince
 * yerleşim zıplamaz.
 */
const spanAt = (i: number): TileSpan => (i === 0 ? 'wide' : i === 1 ? 'narrow' : 'half');

/**
 * Antrenman planı ekleme/düzenleme sayfası. Gerekli her şeyi kendisi
 * depodan alır; çağıran taraf yalnızca hangi gün için açıldığını ve
 * düzenleme kipinde hangi planı düzenlediğini söyler.
 *
 * Tür seçimi küçük çiplerle değil, dokunması kolay büyük kutucuklarla
 * yapılır; süre için hazır kısayollar var ki klavye hiç açılmasın.
 */
export default function WorkoutSheet({
  visible,
  date,
  editing,
  onClose,
}: {
  /** Sayfa açık mı. */
  visible: boolean;
  /** Planın ekleneceği gün, 'YYYY-MM-DD'. */
  date: string;
  /** Verilirse düzenleme kipi; verilmezse yeni plan. */
  editing?: Workout;
  /** Kaydedildiğinde de, vazgeçildiğinde de çağrılır. */
  onClose: () => void;
}) {
  // Sayfa kapalıyken hiç kurulmaz. Açıldığında Sheet yeniden doğduğu için
  // form değerleri baştan okunur; tazelemek için ayrı bir etkiye gerek yok.
  if (!visible) return null;
  return (
    <Sheet key={`${date}|${editing?.id ?? 'new'}`} date={date} editing={editing} onClose={onClose} />
  );
}

function Sheet({
  date,
  editing,
  onClose,
}: {
  date: string;
  editing?: Workout;
  onClose: () => void;
}) {
  const { plan, upsertWorkouts, removeWorkout } = useStore();
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 18);
  const programDays = useMemo(() => plan?.program ?? [], [plan]);

  // Başlangıç değerleri: düzenleme kipinde planın kendisi, yeni planda
  // program varsa ilk günü (türü de gün adından tahmin edilir).
  const firstDay = programDays[0];
  const [type, setType] = useState(
    editing ? editing.type : firstDay ? typeFromDayName(firstDay.day) : 'push',
  );
  /** Seçili program günü — yeni planda kullanıcı seçene kadar boş kalır. */
  const [programDay, setProgramDay] = useState<string | undefined>(
    editing ? editing.programDay : undefined,
  );
  /** Yeni planda tür/program ve süre kullanıcıdan açıkça istenir (varsayılan atanmaz). */
  const [picked, setPicked] = useState(Boolean(editing));
  const [duration, setDuration] = useState(
    editing?.duration != null ? String(editing.duration) : '',
  );
  const [note, setNote] = useState(editing?.note ?? '');
  const [repeat, setRepeat] = useState(0);

  /** Yeni planda süre yalnızca kullanıcı seçtiyse var; düzenlemede eski değer ya da türün varsayılanı. */
  const enteredDuration = parseNum(duration);
  const effectiveDuration: number | undefined = editing
    ? enteredDuration ?? typeOf(type).duration
    : enteredDuration;
  /** Kaydetmek için yeni planda tür/program ve süre seçilmiş olmalı. */
  const ready = Boolean(editing) || (picked && effectiveDuration != null);

  const close = () => {
    Keyboard.dismiss();
    onClose();
  };

  /** Klavye açıksa yalnızca onu kapat, değilse sayfayı kapat. */
  const dismissOrClose = () => {
    if (Keyboard.isVisible()) Keyboard.dismiss();
    else onClose();
  };

  const pickProgramDay = (day: string) => {
    Keyboard.dismiss();
    setProgramDay(day);
    setType(typeFromDayName(day));
    setPicked(true);
  };

  const pickType = (key: string) => {
    Keyboard.dismiss();
    setProgramDay(undefined);
    setType(key);
    setPicked(true);
  };

  const save = () => {
    if (!ready) return;
    Keyboard.dismiss();
    const base: Omit<Workout, 'id' | 'date'> = {
      type,
      programDay,
      duration: effectiveDuration,
      note: note.trim() || undefined,
      done: editing?.done ?? false,
      // Serbest spor alanları düzenlemede korunur
      distanceKm: editing?.distanceKm,
      variant: editing?.variant,
    };

    if (editing) {
      upsertWorkouts([{ ...base, id: editing.id, date: editing.date }]);
    } else {
      const list: Workout[] = [{ ...base, id: uid(), date }];
      for (let i = 1; i <= repeat; i++) {
        list.push({ ...base, id: uid(), date: addDays(date, i * 7) });
      }
      upsertWorkouts(list);
    }
    onClose();
  };

  const confirmDelete = () => {
    if (!editing) return;
    const name = editing.programDay ? dayTitle(editing.programDay) : typeOf(editing.type).label;
    Alert.alert(t('sport.deletePlanTitle'), t('sport.deletePlanMsg', { name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          removeWorkout(editing.id);
          onClose();
        },
      },
    ]);
  };

  /** Program günleri ve genel türler aynı mozaikte akar. */
  const dayTiles = programDays.map((d, i) => {
    const active = programDay === d.day;
    const kind = typeFromDayName(d.day);
    return (
      <MosaicTile
        key={d.day}
        span={spanAt(i)}
        tone={active ? 'accent' : 'quiet'}
        onPress={() => pickProgramDay(d.day)}
        accessibilityLabel={
          t('sport.sheet.dayA11y', { day: dayTitle(d.day) }) + (active ? t('sport.selectedSuffix') : '')
        }
        accessibilityHint={t('sport.sheet.dayHint')}
      >
        <WorkoutIcon kind={kind} color={active ? colors.accent : colors.textDim} size={18} />
        <Text style={[s.pickTitle, active && { color: colors.text }]} numberOfLines={2}>
          {dayTitle(d.day)}
        </Text>
        <TileHint>{t('sport.exerciseCount', { n: d.exercises.length })}</TileHint>
      </MosaicTile>
    );
  });

  // Program varsa yalnızca kardiyo/diğer eklenir; yoksa bütün türler listelenir.
  const extraKeys = programDays.length > 0 ? ['cardio', 'other'] : WORKOUT_TYPES.map((w) => w.key);
  const typeTiles = extraKeys.map((k, i) => {
    const wt = typeOf(k);
    const active = picked && !programDay && type === k;
    return (
      <MosaicTile
        key={k}
        span={spanAt(programDays.length + i)}
        tone={active ? 'accent' : 'quiet'}
        onPress={() => pickType(k)}
        accessibilityLabel={
          t('sport.sheet.typeA11y', { type: wt.label }) + (active ? t('sport.selectedSuffix') : '')
        }
        accessibilityHint={t('sport.sheet.typeHint')}
      >
        <WorkoutIcon kind={wt.key} color={active ? colors.accent : colors.textDim} size={18} />
        <Text style={[s.pickTitle, active && { color: colors.text }]} numberOfLines={2}>
          {wt.label}
        </Text>
        {wt.duration > 0 ? <TileHint>{t('sport.sheet.defaultMin', { n: wt.duration })}</TileHint> : null}
      </MosaicTile>
    );
  });

  return (
    <Modal visible animationType="slide" transparent onRequestClose={close}>
      {/* Boşluğa dokunmak önce klavyeyi, klavye kapalıysa sayfayı kapatır */}
      <Pressable style={s.bg} onPress={dismissOrClose}>
        <Pressable style={[s.sheet, { paddingBottom: pad }]} onPress={Keyboard.dismiss}>
          <Row style={{ alignItems: 'center' }}>
            <Text style={s.title}>{editing ? t('sport.sheet.editTitle') : formatLong(date)}</Text>
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={close}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('sport.sheet.closeA11y')}
            >
              <Text style={s.close}>{t('common.close')}</Text>
            </Pressable>
          </Row>

          <KeyboardScroll showsVerticalScrollIndicator={false} bounces={false}>
            <TileLabel style={s.groupLabel}>
              {programDays.length > 0 ? t('sport.sheet.pickDay') : t('sport.sheet.type')}
            </TileLabel>
            <Mosaic>
              {dayTiles}
              {typeTiles}
            </Mosaic>

            <TileLabel style={s.groupLabel}>{t('sport.duration')}</TileLabel>
            <Mosaic>
              <MosaicTile span="full">
                <TileValue unit={effectiveDuration != null ? t('sport.unitMin') : undefined}>
                  {effectiveDuration != null ? effectiveDuration : '—'}
                </TileValue>
                <View style={s.pills}>
                  {DURATIONS.map((n) => {
                    const on = effectiveDuration === n;
                    return (
                      <Pressable
                        key={n}
                        onPress={() => {
                          Keyboard.dismiss();
                          setDuration(String(n));
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={
                          t('sport.sheet.durationA11y', { n }) + (on ? t('sport.selectedSuffix') : '')
                        }
                        style={({ pressed }) => [
                          s.pill,
                          on && { backgroundColor: colors.accent, borderColor: colors.accent },
                          pressed && { opacity: 0.75 },
                        ]}
                      >
                        <Text style={[s.pillText, on && { color: colors.onAccent }]}>{n}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Field
                  value={duration}
                  onChangeText={setDuration}
                  placeholder={t('sport.sheet.defaultPlaceholder', { n: typeOf(type).duration })}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                  suffix={t('sport.unitMin')}
                />
              </MosaicTile>
            </Mosaic>

            <TileLabel style={s.groupLabel}>{t('sport.sheet.note')}</TileLabel>
            <Mosaic>
              <MosaicTile span="full">
                <Field
                  value={note}
                  onChangeText={setNote}
                  placeholder={t('sport.sheet.notePlaceholder')}
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                />
              </MosaicTile>
            </Mosaic>

            {!editing && (
              <>
                <TileLabel style={s.groupLabel}>{t('sport.sheet.repeat')}</TileLabel>
                <Mosaic>
                  {REPEATS.map((key) => {
                    const r = repeatText(key);
                    const on = repeat === key;
                    return (
                      <MosaicTile
                        key={key}
                        span="third"
                        tone={on ? 'accent' : 'quiet'}
                        onPress={() => {
                          Keyboard.dismiss();
                          setRepeat(key);
                        }}
                        accessibilityLabel={
                          t('sport.sheet.repeatA11y', { label: r.label }) +
                          (on ? t('sport.selectedSuffix') : '')
                        }
                        accessibilityHint={t('sport.sheet.repeatHint')}
                      >
                        <Text style={[s.pickTitle, on && { color: colors.text }]} numberOfLines={1}>
                          {r.label}
                        </Text>
                        <TileHint>{r.hint}</TileHint>
                      </MosaicTile>
                    );
                  })}
                </Mosaic>
                {repeat > 0 && (
                  <TileHint style={{ marginTop: 8 }}>
                    {t('sport.sheet.repeatInfo', { n: repeat })}
                  </TileHint>
                )}
              </>
            )}

            <Row style={{ marginTop: 18 }}>
              <Button title={t('common.cancel')} variant="ghost" onPress={close} style={{ flex: 1 }} />
              <Button title={t('common.save')} onPress={save} disabled={!ready} style={{ flex: 1.3 }} />
            </Row>

            {editing && (
              <Button
                title={t('sport.deletePlanTitle')}
                variant="danger"
                onPress={confirmDelete}
                style={{ marginTop: 10 }}
              />
            )}
            <View style={{ height: 24 }} />
          </KeyboardScroll>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    maxHeight: '90%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  close: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  groupLabel: { marginTop: 16, marginBottom: 8 },
  pickTitle: { color: colors.textDim, fontSize: 14.5, fontWeight: '800' },
  // Süre kısayolları: klavye açmadan tek dokunuşla seçilir
  pills: { flexDirection: 'row', gap: 8, marginTop: 2 },
  pill: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
  },
  pillText: { color: colors.text, fontSize: 14.5, fontWeight: '800' },
}));
