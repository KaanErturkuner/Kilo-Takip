import React, { useEffect, useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import Screen from '../components/Screen';
import {
  Button,
  Chip,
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
import { formatNumber, t } from '../i18n';
import {
  DEFAULT_REMINDERS,
  reminderMealLabel,
  scheduledCount,
  syncReminders,
} from '../notifications';
import { useStore } from '../store';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Reminders, TimeOfDay } from '../types';
import { todayKey } from '../utils';
import { lastEntryToday, weekdayShortLabels } from '../water';

const INTERVALS = [1, 1.5, 2, 2.5, 3, 4];
const LEADS = [30, 45, 60, 90];
const FOLLOW_UPS = [30, 60, 90, 120];

function hhmm(t: TimeOfDay) {
  return `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}`;
}

/** Saat/dakika girişi — iki küçük kutu, klavye dışında bağımlılık yok. */
function TimeField({
  value,
  onChange,
  label,
  name,
}: {
  value: TimeOfDay;
  onChange: (t: TimeOfDay) => void;
  label?: string;
  /** Ekran okuyucunun hangi saatten bahsedildiğini söylemesi için. */
  name?: string;
}) {
  const [h, setH] = useState(String(value.hour).padStart(2, '0'));
  const [m, setM] = useState(String(value.minute).padStart(2, '0'));

  useEffect(() => {
    setH(String(value.hour).padStart(2, '0'));
    setM(String(value.minute).padStart(2, '0'));
  }, [value.hour, value.minute]);

  const commit = (hh: string, mm: string) => {
    const hn = Math.min(23, Math.max(0, parseInt(hh, 10) || 0));
    const mn = Math.min(59, Math.max(0, parseInt(mm, 10) || 0));
    onChange({ hour: hn, minute: mn });
  };

  return (
    <View style={{ alignItems: 'flex-end' }}>
      {label ? <Text style={s.tinyLabel}>{label}</Text> : null}
      <View style={s.timeBox}>
        <TextInput
          value={h}
          onChangeText={setH}
          onEndEditing={() => commit(h, m)}
          onBlur={() => commit(h, m)}
          keyboardType="number-pad"
          maxLength={2}
          selectTextOnFocus
          accessibilityLabel={name ? t('water.ns.hourOf', { name }) : t('water.ns.hour')}
          style={s.timeInput}
        />
        <Text style={s.colon}>:</Text>
        <TextInput
          value={m}
          onChangeText={setM}
          onEndEditing={() => commit(h, m)}
          onBlur={() => commit(h, m)}
          keyboardType="number-pad"
          maxLength={2}
          selectTextOnFocus
          accessibilityLabel={name ? t('water.ns.minuteOf', { name }) : t('water.ns.minute')}
          style={s.timeInput}
        />
      </View>
    </View>
  );
}

function Head({
  title,
  hint,
  value,
  onToggle,
}: {
  title: string;
  hint: string;
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <View style={s.head}>
      <View style={{ flex: 1 }}>
        <Text style={s.title}>{title}</Text>
        <Muted>{hint}</Muted>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        accessibilityRole="switch"
        accessibilityLabel={title}
        accessibilityHint={hint}
        accessibilityState={{ checked: value }}
        trackColor={{ true: colors.accentDeep, false: colors.border }}
        thumbColor="#fff"
      />
    </View>
  );
}

/**
 * Bildirimler. Dört uzun bölüm aynı kaldı (izin, saat ve zamanlama
 * mantığına dokunulmadı) ama "kaç bildirim kurulu" sayısı ile onu
 * yenileyen düğme artık en üstte, aynı kutucukta: uygulamak için dört
 * bölümü geçip en alta inmek gerekmiyor.
 */
export default function NotificationsScreen({ back }: { back?: () => void }) {
  const { settings, updateSettings, water } = useStore();
  const r: Reminders = settings.reminders ?? DEFAULT_REMINDERS;
  const [count, setCount] = useState<number | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const setR = (patch: Partial<Reminders>) =>
    updateSettings({ reminders: { ...r, ...patch } });

  const refreshCount = async () => setCount(await scheduledCount());

  useEffect(() => {
    refreshCount();
  }, [settings.reminders]);

  const applyNow = async () => {
    const last = lastEntryToday(water, todayKey());
    let lastDate: Date | null = null;
    if (last) {
      const [hh, mm] = last.at.split(':').map(Number);
      const d = new Date();
      d.setHours(hh, mm, 0, 0);
      lastDate = d;
    }
    const ok = await syncReminders(settings, lastDate);
    setStatus(ok ? t('water.ns.applied') : t('water.ns.denied'));
    refreshCount();
  };

  /** Açık olan hatırlatıcı sayısı — kutucukta özet olarak duruyor. */
  const onCount =
    (r.weight.enabled ? 1 : 0) +
    (r.water.enabled ? 1 : 0) +
    (r.measure.enabled ? 1 : 0) +
    (r.meals.enabled ? 1 : 0);

  return (
    <Screen
      doneBar
      title={t('water.ns.title')}
      subtitle={count != null ? t('water.ns.subtitle', { n: count }) : undefined}
      right={
        back ? (
          <Pressable
            onPress={back}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('water.ns.backA11y')}
          >
            <Text style={s.link}>{t('water.ns.back')}</Text>
          </Pressable>
        ) : undefined
      }
    >
      {/* Sayı ve o sayıyla ilgili iş (kurulumu yenilemek) aynı kutucukta */}
      <Mosaic style={{ marginTop: 10 }}>
        <MosaicTile span="wide" tone="accent">
          <TileLabel>{t('water.ns.installed')}</TileLabel>
          <TileValue unit={t('water.ns.unit')}>{count != null ? count : '—'}</TileValue>
          <TileAction
            title={t('water.ns.apply')}
            onPress={applyNow}
            accessibilityLabel={t('water.ns.applyA11y')}
            style={{ marginTop: 4 }}
          />
        </MosaicTile>
        <MosaicTile span="narrow" tone="quiet">
          <TileLabel>{t('water.ns.active')}</TileLabel>
          <TileValue unit="/ 4">{onCount}</TileValue>
          <TileHint>{t('water.ns.autoRefresh')}</TileHint>
        </MosaicTile>
      </Mosaic>

      {/* 1 — Sabah tartısı */}
      <SectionTitle>{t('water.ns.weightSection')}</SectionTitle>
      <Mosaic>
        <MosaicTile span="full">
          <Head
            title={t('water.ns.weightTitle')}
            hint={t('water.ns.weightHint')}
            value={r.weight.enabled}
            onToggle={(v) => setR({ weight: { ...r.weight, enabled: v } })}
          />
          {r.weight.enabled && (
            <Row style={{ marginTop: 14, alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={s.rowLabel}>{t('water.ns.hour')}</Text>
              <TimeField
                name={t('water.ns.weightSection')}
                value={r.weight}
                onChange={(t) => setR({ weight: { ...r.weight, ...t } })}
              />
            </Row>
          )}
        </MosaicTile>
      </Mosaic>

      {/* 2 — Su */}
      <SectionTitle>{t('water.ns.waterSection')}</SectionTitle>
      <Mosaic>
        <MosaicTile span="full">
          <Head
            title={t('water.ns.waterTitle')}
            hint={t('water.ns.waterHint')}
            value={r.water.enabled}
            onToggle={(v) => setR({ water: { ...r.water, enabled: v } })}
          />
          {r.water.enabled && (
            <>
              <Row style={{ marginTop: 14, alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={s.rowLabel}>{t('water.ns.window')}</Text>
                <Row style={{ alignItems: 'center', gap: 8 }}>
                  <TimeField
                    name={t('water.ns.windowStart')}
                    value={r.water.start}
                    onChange={(t) => setR({ water: { ...r.water, start: t } })}
                  />
                  <Text style={s.dash}>–</Text>
                  <TimeField
                    name={t('water.ns.windowEnd')}
                    value={r.water.end}
                    onChange={(t) => setR({ water: { ...r.water, end: t } })}
                  />
                </Row>
              </Row>

              <Text style={[s.rowLabel, { marginTop: 16, marginBottom: 8 }]}>
                {t('water.ns.every')}
              </Text>
              <View style={s.chips}>
                {INTERVALS.map((n) => (
                  <Chip
                    key={n}
                    label={t('water.ns.hours', { n: formatNumber(n, 1) })}
                    active={r.water.intervalHours === n}
                    onPress={() => setR({ water: { ...r.water, intervalHours: n } })}
                  />
                ))}
              </View>

              <View style={s.explain}>
                <Text style={s.explainText}>
                  {t('water.ns.waterExplain', {
                    start: hhmm(r.water.start),
                    end: hhmm(r.water.end),
                    h: formatNumber(r.water.intervalHours, 1),
                  })}
                </Text>
              </View>
            </>
          )}
        </MosaicTile>
      </Mosaic>

      {/* 3 — Mezura */}
      <SectionTitle>{t('water.ns.measureSection')}</SectionTitle>
      <Mosaic>
        <MosaicTile span="full">
          <Head
            title={t('water.ns.measureTitle')}
            hint={t('water.ns.measureHint')}
            value={r.measure.enabled}
            onToggle={(v) => setR({ measure: { ...r.measure, enabled: v } })}
          />
          {r.measure.enabled && (
            <>
              <Text style={[s.rowLabel, { marginTop: 16, marginBottom: 8 }]}>
                {t('water.ns.days')}
              </Text>
              <View style={s.chips}>
                {weekdayShortLabels().map((d, i) => {
                  const on = r.measure.days.includes(i);
                  return (
                    <Chip
                      key={d}
                      label={d}
                      active={on}
                      onPress={() =>
                        setR({
                          measure: {
                            ...r.measure,
                            days: on
                              ? r.measure.days.filter((x) => x !== i)
                              : [...r.measure.days, i].sort((a, b) => a - b),
                          },
                        })
                      }
                    />
                  );
                })}
              </View>
              <Row style={{ marginTop: 16, alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={s.rowLabel}>{t('water.ns.hour')}</Text>
                <TimeField
                  name={t('water.ns.measureName')}
                  value={r.measure}
                  onChange={(t) => setR({ measure: { ...r.measure, ...t } })}
                />
              </Row>
              {r.measure.days.length === 0 && (
                <Muted style={{ marginTop: 10 }}>{t('water.ns.pickDay')}</Muted>
              )}
            </>
          )}
        </MosaicTile>
      </Mosaic>

      {/* 4 — Öğünler */}
      <SectionTitle>{t('water.ns.mealsSection')}</SectionTitle>
      <Mosaic>
        <MosaicTile span="full">
          <Head
            title={t('water.ns.mealsTitle')}
            hint={t('water.ns.mealsHint')}
            value={r.meals.enabled}
            onToggle={(v) => setR({ meals: { ...r.meals, enabled: v } })}
          />
          {r.meals.enabled && (
            <>
              <Text style={[s.rowLabel, { marginTop: 16, marginBottom: 8 }]}>
                {t('water.ns.leadLabel')}
              </Text>
              <View style={s.chips}>
                {LEADS.map((n) => (
                  <Chip
                    key={n}
                    label={
                      n === 60 ? t('water.ns.hours', { n: 1 }) : t('water.ns.minutes', { n })
                    }
                    active={r.meals.leadMinutes === n}
                    onPress={() => setR({ meals: { ...r.meals, leadMinutes: n } })}
                  />
                ))}
              </View>

              <View style={{ marginTop: 6 }}>
                {r.meals.items.map((meal) => (
                  <View key={meal.key} style={s.mealRow}>
                    <Switch
                      value={meal.enabled}
                      onValueChange={(v) =>
                        setR({
                          meals: {
                            ...r.meals,
                            items: r.meals.items.map((x) =>
                              x.key === meal.key ? { ...x, enabled: v } : x
                            ),
                          },
                        })
                      }
                      accessibilityRole="switch"
                      accessibilityLabel={t('water.ns.mealReminder', {
                        meal: reminderMealLabel(meal),
                      })}
                      accessibilityState={{ checked: meal.enabled }}
                      trackColor={{ true: colors.accentDeep, false: colors.border }}
                      thumbColor="#fff"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[s.mealName, !meal.enabled && { color: colors.textFaint }]}>
                        {reminderMealLabel(meal)}
                      </Text>
                      {meal.enabled && (
                        <Text style={s.mealHint}>
                          {t('water.ns.mealNotifAt', {
                            time: hhmm({
                              hour: Math.floor(
                                ((meal.hour * 60 + meal.minute - r.meals.leadMinutes + 1440) % 1440) /
                                  60
                              ),
                              minute:
                                ((meal.hour * 60 + meal.minute - r.meals.leadMinutes + 1440) % 1440) %
                                60,
                            }),
                          })}
                        </Text>
                      )}
                    </View>
                    <TimeField
                      name={t('water.ns.mealTime', { meal: reminderMealLabel(meal) })}
                      value={meal}
                      onChange={(t) =>
                        setR({
                          meals: {
                            ...r.meals,
                            items: r.meals.items.map((x) =>
                              x.key === meal.key ? { ...x, ...t } : x
                            ),
                          },
                        })
                      }
                    />
                  </View>
                ))}
              </View>

              <View style={[s.sep, { marginTop: 10, paddingTop: 14 }]}>
                <Head
                  title={t('water.ns.followTitle')}
                  hint={t('water.ns.followHint')}
                  value={r.meals.followUp !== false}
                  onToggle={(v) => setR({ meals: { ...r.meals, followUp: v } })}
                />
                {r.meals.followUp !== false && (
                  <>
                    <Text style={[s.rowLabel, { marginTop: 14, marginBottom: 8 }]}>
                      {t('water.ns.followLabel')}
                    </Text>
                    <View style={s.chips}>
                      {FOLLOW_UPS.map((n) => (
                        <Chip
                          key={n}
                          label={
                            n === 60 || n === 120
                              ? t('water.ns.hours', { n: n / 60 })
                              : t('water.ns.minutes', { n })
                          }
                          active={(r.meals.followUpMinutes ?? 60) === n}
                          onPress={() => setR({ meals: { ...r.meals, followUpMinutes: n } })}
                        />
                      ))}
                    </View>
                  </>
                )}
              </View>
            </>
          )}
        </MosaicTile>
      </Mosaic>

      <Button title={t('water.ns.apply')} onPress={applyNow} style={{ marginTop: 18 }} />
      {status ? <Muted style={{ marginTop: 10 }}>{status}</Muted> : null}
      <Muted style={{ marginTop: 10 }}>{t('water.ns.footer')}</Muted>
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.text, fontSize: 15, fontWeight: '700', marginBottom: 2 },
  rowLabel: { color: colors.textDim, fontSize: 13, fontWeight: '700' },
  tinyLabel: { color: colors.textFaint, fontSize: 10, fontWeight: '700', marginBottom: 3 },
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
  },
  timeInput: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: 9,
    width: 30,
    textAlign: 'center',
  },
  colon: { color: colors.textDim, fontSize: 15, fontWeight: '800' },
  dash: { color: colors.textDim, fontSize: 15, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  explain: {
    marginTop: 14,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  explainText: { color: colors.textDim, fontSize: 12.5, lineHeight: 19 },
  // Öğün satırları arasında çizgi yok; nefes payı ayırıyor
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  mealName: { color: colors.text, fontSize: 14.5, fontWeight: '600' },
  mealHint: { color: colors.textFaint, fontSize: 11, marginTop: 2 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '700' },
}));
