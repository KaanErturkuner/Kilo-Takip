import { useMemo } from 'react';
import { achievementsOf } from './achievements';
import { useStore } from './store';
import { todayKey } from './utils';

/** Başarımlar ve kazanılmış rozetler, mevcut kayıtlardan. */
export function useAchievements() {
  const { weights, workouts, water, settings, dietLogs, recipes, gymSessions } = useStore();
  const today = todayKey();
  return useMemo(
    () =>
      achievementsOf({
        weights,
        workouts,
        water,
        waterGoalMl: settings.waterGoalMl,
        dietLogs,
        recipes,
        gymSessions,
        targetWeight: settings.targetWeight,
        today,
      }),
    [weights, workouts, water, settings.waterGoalMl, settings.targetWeight, dietLogs, recipes, gymSessions, today]
  );
}
