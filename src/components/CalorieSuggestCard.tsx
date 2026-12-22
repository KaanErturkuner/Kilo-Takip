import React, { useMemo } from 'react';
import { Alert } from 'react-native';
import { calorieSuggestion } from '../calorieSuggest';
import { t } from '../i18n';
import { trendSeries } from '../trend';
import { useStore } from '../store';
import { todayKey } from '../utils';
import { Button, Card, Muted, TileLabel } from './ui';

/**
 * Kalori önerisi kartı. Öneri yalnızca gösterilir; hedef kalori kullanıcı
 * "uygula" dedikten sonra değişir.
 */
export default function CalorieSuggestCard() {
  const { weights, dietLogs, plan, setPlan, settings } = useStore();
  const today = todayKey();

  const suggestion = useMemo(() => {
    const series = trendSeries(weights);
    const last = series[series.length - 1];
    return calorieSuggestion(series, dietLogs, today, last?.trend ?? null, settings.targetWeight ?? null);
  }, [weights, dietLogs, settings.targetWeight, today]);

  const currentTarget = plan?.targets?.kcal ?? null;

  const apply = () => {
    if (!suggestion || !plan) return;
    Alert.alert(t('rev.calorie.applyTitle'), t('rev.calorie.applyBody', { kcal: suggestion.suggestedTarget }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('rev.calorie.apply'),
        onPress: () =>
          setPlan({ ...plan, targets: { ...plan.targets, kcal: suggestion.suggestedTarget } }),
      },
    ]);
  };

  return (
    <Card>
      <TileLabel>{t('rev.calorie.title')}</TileLabel>
      {suggestion ? (
        <>
          <Muted style={{ marginTop: 6 }}>
            {t('rev.calorie.summary', {
              days: suggestion.loggedDays,
              intake: suggestion.avgIntake,
              spend: suggestion.expenditure,
              current: currentTarget ?? '–',
              suggested: suggestion.suggestedTarget,
            })}
          </Muted>
          <Button
            title={t('rev.calorie.apply')}
            variant="soft"
            onPress={apply}
            disabled={!plan || suggestion.suggestedTarget === currentTarget}
            style={{ marginTop: 10 }}
          />
        </>
      ) : (
        <Muted style={{ marginTop: 6 }}>{t('rev.calorie.needData', { n: 10 })}</Muted>
      )}
    </Card>
  );
}
