import React from 'react';
import { Text, View } from 'react-native';
import Badge from '../components/Badge';
import BackLink from '../components/BackLink';
import Screen from '../components/Screen';
import { AnimatedBar, Mosaic, MosaicTile, TileHint, TileLabel, TileValue } from '../components/ui';
import { tierLabel, TIERS } from '../achievements';
import { getLocale, t } from '../i18n';
import { useAchievements } from '../useAchievements';
import { themedStyles, usePalette } from '../themeContext';

export default function AchievementsScreen({ back }: { back: () => void }) {
  const { tracks, badges, total } = useAchievements();
  const colors = usePalette();

  return (
    <Screen
      title={t('home.ach.title')}
      subtitle={t('home.ach.subtitle', { n: badges.length, total })}
      right={<BackLink onPress={back} />}
    >
      <Mosaic style={{ marginTop: 12 }}>
        {/* Rozet vitrini: kazanılan her rozet burada durur, en değerlisi önde */}
        <MosaicTile span="full" tone="accent">
          <TileLabel>{t('home.ach.shelf')}</TileLabel>
          <TileValue unit={`/ ${total}`}>{badges.length}</TileValue>
          {badges.length === 0 ? (
            <TileHint>{t('home.ach.empty')}</TileHint>
          ) : (
            <View style={s.shelf}>
              {badges.map((b) => (
                <View
                  key={b.key}
                  style={s.shelfItem}
                  accessible
                  accessibilityLabel={t('home.ach.badgeA11y', {
                    title: b.title,
                    tier: tierLabel(b.tier),
                    hint: b.hint,
                  })}
                >
                  <Badge tier={b.tier} icon={b.icon} size={38} />
                </View>
              ))}
            </View>
          )}
          <TileHint>{t('home.ach.about')}</TileHint>
        </MosaicTile>

        {tracks.map((tr) => {
          const maxed = tr.level >= TIERS.length;
          const nextGoal = maxed ? tr.goals[tr.goals.length - 1] : tr.goals[tr.level];
          const prevGoal = tr.level > 0 ? tr.goals[tr.level - 1] : 0;
          const pct = maxed
            ? 100
            : Math.max(0, Math.min(100, ((tr.value - prevGoal) / (nextGoal - prevGoal)) * 100));
          const current = tr.level > 0 ? tierLabel(TIERS[tr.level - 1]) : t('home.ach.none');
          return (
            <MosaicTile
              key={tr.id}
              span="full"
              tone={tr.level > 0 ? 'default' : 'quiet'}
              accessibilityLabel={t('home.ach.trackA11y', {
                title: tr.title,
                current,
                rest: maxed
                  ? t('home.ach.allOpen')
                  : t('home.ach.nextA11y', { hint: tr.hint(nextGoal), value: tr.value, goal: nextGoal }),
              })}
            >
              <View style={s.head}>
                <View style={{ flex: 1, gap: 4 }}>
                  <TileLabel>{tr.title.toLocaleUpperCase(getLocale())}</TileLabel>
                  <Text
                    style={[
                      s.level,
                      tr.level > 0 && { color: colors.medal[TIERS[tr.level - 1]] },
                    ]}
                  >
                    {current}
                  </Text>
                </View>
              </View>

              {/* Beş seviye yan yana: kazanılan renkli, kalanlar kilitli */}
              <View style={s.tiers}>
                {TIERS.map((tier, k) => (
                  <View key={tier} style={s.tierCell}>
                    <Badge tier={tier} icon={tr.icon} locked={k >= tr.level} size={40} />
                    <Text style={[s.tierGoal, k < tr.level && { color: colors.text }]}>
                      {tr.goals[k]}
                    </Text>
                  </View>
                ))}
              </View>

              {maxed ? (
                <TileHint>{t('home.ach.maxed')}</TileHint>
              ) : (
                <>
                  <AnimatedBar
                    pct={pct}
                    height={6}
                    color={colors.medal[TIERS[tr.level]]}
                    track={colors.bgElevated}
                  />
                  <TileHint>
                    {t('home.ach.next', {
                      tier: tierLabel(TIERS[tr.level]),
                      hint: tr.hint(nextGoal),
                      value: Math.min(tr.value, nextGoal),
                      goal: nextGoal,
                    })}
                  </TileHint>
                </>
              )}
            </MosaicTile>
          );
        })}
      </Mosaic>
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  shelf: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  shelfItem: { alignItems: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  level: { color: colors.textFaint, fontSize: 15, fontWeight: '800' },
  tiers: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  tierCell: { alignItems: 'center', gap: 4, flex: 1 },
  tierGoal: { color: colors.textFaint, fontSize: 11, fontWeight: '700' },
}));
