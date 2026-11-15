import React, { useMemo, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayMeals, hhmm, mealLabel, overdueMeals } from '../dietLog';
import { t } from '../i18n';
import { useStore } from '../store';
import { radius } from '../theme';
import { themedStyles } from '../themeContext';
import { todayKey } from '../utils';
import { Button, Muted, Row } from './ui';

/**
 * Uygulama açıldığında saati geçmiş ama işaretlenmemiş öğünleri sorar.
 * Bir kez kapatılırsa o oturumda tekrar çıkmaz; ertesi gün yeniden sorar.
 */
export default function MealPrompt() {
  const { plan, dietLogs, settings, setMealState } = useStore();
  const insets = useSafeAreaInsets();
  const [dismissed, setDismissed] = useState(false);

  const today = todayKey();
  const pending = useMemo(() => {
    const meals = dayMeals(plan, dietLogs, today, settings.reminders);
    return overdueMeals(meals, new Date(), settings.reminders?.meals?.followUpMinutes ?? 60);
  }, [plan, dietLogs, settings.reminders, today]);

  if (dismissed || pending.length === 0) return null;

  const current = pending[0];

  return (
    <Modal visible animationType="fade" transparent onRequestClose={() => setDismissed(true)}>
      <View style={s.bg}>
        <View style={[s.card, { marginBottom: insets.bottom + 20 }]}>
          <Text style={s.title}>{t('diet.prompt.title', { meal: mealLabel(current.name) })}</Text>
          <Muted style={{ marginTop: 4 }}>{t('diet.prompt.sub', { time: hhmm(current.time) })}</Muted>

          <View style={s.box}>
            <Text style={s.kcal}>{current.kcal} kcal</Text>
            <Muted style={{ marginTop: 2 }}>
              {current.items
                .slice(0, 3)
                .map((x) => x.name)
                .join(' · ')}
              {current.items.length > 3 ? ' …' : ''}
            </Muted>
          </View>

          <Row style={{ marginTop: 16 }}>
            <Button
              title={t('diet.ate')}
              onPress={() => setMealState(today, current.name, 'eaten')}
              style={{ flex: 1 }}
            />
            <Button
              title={t('diet.skipped')}
              variant="soft"
              onPress={() => setMealState(today, current.name, 'skipped')}
              style={{ flex: 1 }}
            />
          </Row>
          <Button
            title={t('diet.prompt.later')}
            variant="ghost"
            onPress={() => setDismissed(true)}
            style={{ marginTop: 10 }}
          />

          {pending.length > 1 ? (
            <Muted style={{ marginTop: 10, textAlign: 'center' }}>
              {t('diet.prompt.more', { n: pending.length - 1 })}
            </Muted>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  bg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  title: { color: colors.text, fontSize: 19, fontWeight: '800' },
  box: {
    marginTop: 14,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  kcal: { color: colors.text, fontSize: 18, fontWeight: '800' },
}));
