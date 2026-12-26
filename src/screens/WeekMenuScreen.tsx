import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import BackLink from '../components/BackLink';
import MealSheet from '../components/MealSheet';
import Screen from '../components/Screen';
import { Button, Chip, Muted, Row, TileLabel } from '../components/ui';
import { DEFAULT_MEAL_SLOTS, mealLabel, mealTimeOf, sumItems } from '../dietLog';
import { foodLine } from '../foods';
import { t } from '../i18n';
import { useStore } from '../store';
import { colors, themedStyles } from '../themeContext';
import { todayKey, WEEKDAYS_SHORT } from '../utils';
import { clearDay, copyDay, plannedDay, plannedItems, setPlanned, weekdayIndex } from '../weekMenu';

const DAYS = [0, 1, 2, 3, 4, 5, 6];

/**
 * Haftalık beslenme programı: gün seç, öğünleri tariflerinle ya da tek tek
 * besinle doldur, günü öbür günlere kopyala. Diyet ekranı o günün öğününde
 * programdakini tek dokunuşla ekler.
 */
export default function WeekMenuScreen({ back, openRecipes }: { back: () => void; openRecipes: () => void }) {
  const { settings, updateSettings, plan } = useStore();
  const menu = settings.weekMenu;
  const [day, setDay] = useState(() => weekdayIndex(todayKey()));
  const [meal, setMeal] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const [targets, setTargets] = useState<number[]>([]);

  const totals = sumItems(plannedDay(menu, day));
  const filled = totals.kcal > 0 || plannedDay(menu, day).length > 0;

  const applyCopy = () => {
    updateSettings({ weekMenu: copyDay(menu, day, targets) });
    setCopying(false);
    setTargets([]);
  };

  const askCopy = () => {
    // Dolu bir günün üzerine yazılacaksa önce sor
    if (targets.some((d) => plannedDay(menu, d).length > 0)) {
      Alert.alert(t('rev.wm.overwriteTitle'), t('rev.wm.overwriteBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('rev.wm.copy'), onPress: applyCopy },
      ]);
      return;
    }
    applyCopy();
  };

  const askClear = () =>
    Alert.alert(t('rev.wm.clearTitle', { day: WEEKDAYS_SHORT[day] }), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => updateSettings({ weekMenu: clearDay(menu, day) }),
      },
    ]);

  return (
    <>
      {meal ? (
        <MealSheet
          key={`${day}-${meal}`}
          date={todayKey()}
          subtitle={t('rev.wm.sheet', { day: WEEKDAYS_SHORT[day] })}
          meal={{
            name: meal,
            items: plannedItems(menu, day, meal),
            state: 'pending',
            time: mealTimeOf(meal, settings.reminders),
            kcal: 0,
            protein: 0,
          }}
          onSaveItems={(items) => updateSettings({ weekMenu: setPlanned(menu, day, meal, items) })}
          onClose={() => setMeal(null)}
        />
      ) : null}

      <Screen title={t('rev.wm.title')} subtitle={t('rev.wm.subtitle')} right={<BackLink onPress={back} label={t('app.tab.diet')} />}>
        <View style={s.week}>
          {DAYS.map((d) => {
            const active = d === day;
            const has = plannedDay(menu, d).length > 0;
            return (
              <Pressable
                key={d}
                onPress={() => {
                  setDay(d);
                  setCopying(false);
                  setTargets([]);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${WEEKDAYS_SHORT[d]}, ${has ? t('rev.wm.filled') : t('rev.wm.empty')}`}
                style={({ pressed }) => [s.day, active && s.dayOn, pressed && { opacity: 0.7 }]}
              >
                <Text style={[s.dayText, active && { color: colors.onAccent }]}>{WEEKDAYS_SHORT[d]}</Text>
                <View style={[s.dot, has && { backgroundColor: active ? colors.onAccent : colors.good }]} />
              </Pressable>
            );
          })}
        </View>

        <View style={s.card}>
          <TileLabel>{t('rev.wm.dayTotal')}</TileLabel>
          <Text style={s.total}>
            {Math.round(totals.kcal)}
            {plan?.targets?.kcal ? ` / ${plan.targets.kcal}` : ''} kcal
          </Text>
          <Muted>
            {t('diet.macrosLine', { p: Math.round(totals.p), c: Math.round(totals.c), f: Math.round(totals.f) })}
          </Muted>
        </View>

        <View style={s.card}>
          {DEFAULT_MEAL_SLOTS.map((m, i) => {
            const items = plannedItems(menu, day, m);
            const kcal = Math.round(sumItems(items).kcal);
            return (
              <Pressable
                key={m}
                onPress={() => setMeal(m)}
                accessibilityRole="button"
                accessibilityLabel={`${mealLabel(m)}, ${kcal} kcal`}
                style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { opacity: 0.7 }]}
              >
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={s.name}>{mealLabel(m)}</Text>
                  {items.length ? (
                    <Text style={s.sub} numberOfLines={2}>
                      {`${kcal} kcal · ${items.map((x) => foodLine(x.name)).join(', ')}`}
                    </Text>
                  ) : null}
                </View>
                <Text style={s.link}>{items.length ? t('common.edit') : t('rev.wm.fill')}</Text>
              </Pressable>
            );
          })}
        </View>

        {copying ? (
          <View style={s.card}>
            <TileLabel>{t('rev.wm.copyTo')}</TileLabel>
            <Row style={{ flexWrap: 'wrap', marginTop: 8 }}>
              {DAYS.filter((d) => d !== day).map((d) => (
                <Chip
                  key={d}
                  label={WEEKDAYS_SHORT[d]}
                  active={targets.includes(d)}
                  onPress={() => setTargets((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))}
                />
              ))}
              <Chip
                label={t('rev.wm.allDays')}
                active={targets.length === 6}
                onPress={() => setTargets((p) => (p.length === 6 ? [] : DAYS.filter((d) => d !== day)))}
              />
            </Row>
            <Row style={{ marginTop: 12 }}>
              <Button title={t('common.cancel')} variant="ghost" onPress={() => setCopying(false)} style={{ flex: 1 }} />
              <Button title={t('rev.wm.copy')} onPress={askCopy} disabled={!targets.length} style={{ flex: 1 }} />
            </Row>
          </View>
        ) : filled ? (
          <Row style={{ marginTop: 12 }}>
            <Button title={t('rev.wm.copyDay')} variant="soft" onPress={() => setCopying(true)} style={{ flex: 1.4 }} />
            <Button title={t('rev.wm.clear')} variant="ghost" onPress={askClear} style={{ flex: 1 }} />
          </Row>
        ) : null}

        <Button title={t('dietData.my.title')} variant="ghost" onPress={openRecipes} style={{ marginTop: 10 }} />
        <Muted style={{ marginTop: 10, textAlign: 'center' }}>{t('rev.wm.help')}</Muted>
      </Screen>
    </>
  );
}

const s = themedStyles((colors) => ({
  week: { flexDirection: 'row', gap: 6, marginTop: 12 },
  day: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    gap: 6,
  },
  dayOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  card: {
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 14,
    marginTop: 12,
  },
  total: { color: colors.text, fontSize: 24, fontWeight: '800', marginVertical: 4, fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, minHeight: 52 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  sub: { color: colors.textDim, fontSize: 12, lineHeight: 17 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '700' },
}));
