import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, Text, View } from 'react-native';
import { Badge as BadgeT, tCount, tierLabel } from '../achievements';
import { t } from '../i18n';
import { KEYS, load, save } from '../storage';
import { radius } from '../theme';
import { themedStyles, usePalette } from '../themeContext';
import { useTour } from '../tour';
import { useAchievements } from '../useAchievements';
import Badge from './Badge';
import { Button } from './ui';

/**
 * Yeni rozet kutlaması. Kazanılan ama henüz gösterilmemiş rozet varsa
 * ortada bir pencere açılır; rozet büyüyerek gelir. Görülen rozetler
 * telefonda saklanır, aynı rozet ikinci kez kutlanmaz.
 *
 * İlk açılışta (hiç kayıt yokken) eldeki rozetler sessizce "görüldü"
 * sayılır: güncellemeyle gelen eski rozetler bir anda ekrana yağmasın.
 */
export default function BadgeToast({ onOpen }: { onOpen?: () => void }) {
  const { badges } = useAchievements();
  const { active: touring } = useTour();
  const colors = usePalette();
  const [seen, setSeen] = useState<string[] | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const stored = await load<string[] | null>(KEYS.badgesSeen, null);
      if (!alive) return;
      loaded.current = true;
      setSeen(stored);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // İlk kez: mevcut rozetleri sessizce kaydet.
  useEffect(() => {
    if (!loaded.current || seen !== null) return;
    const keys = badges.map((b) => b.key);
    save(KEYS.badgesSeen, keys);
    setSeen(keys);
  }, [seen, badges]);

  const fresh: BadgeT[] = useMemo(
    () => (seen ? badges.filter((b) => !seen.includes(b.key)) : []),
    [badges, seen]
  );
  const shown = fresh[0];

  const pop = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    if (!shown) return;
    pop.setValue(0);
    Animated.timing(pop, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.back(2)),
      useNativeDriver: true,
    }).start();
  }, [shown, pop]);

  const close = () => {
    // Aynı anda kazanılanların hepsi görüldü sayılır; tek tek pencere açılmaz.
    const keys = Array.from(new Set([...(seen ?? []), ...badges.map((b) => b.key)]));
    save(KEYS.badgesSeen, keys);
    setSeen(keys);
  };

  if (!shown || touring) return null;
  const more = fresh.length - 1;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={close}>
      <Pressable style={s.backdrop} onPress={close} accessibilityLabel={t('common.close')}>
        <Pressable style={s.card} onPress={() => {}} accessibilityRole="alert">
          <Text style={s.kicker}>{t('home.toast.kicker')}</Text>
          <Animated.View
            style={{
              transform: [
                { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
                { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '0deg'] }) },
              ],
              opacity: pop,
            }}
          >
            <Badge tier={shown.tier} icon={shown.icon} size={110} />
          </Animated.View>
          <Text style={[s.tier, { color: colors.medal[shown.tier] }]}>{tierLabel(shown.tier)}</Text>
          <Text style={s.title}>{shown.title}</Text>
          <Text style={s.hint}>{shown.hint}</Text>
          {more > 0 ? <Text style={s.more}>{tCount('home.toast.more', more)}</Text> : null}
          <View style={s.actions}>
            {onOpen ? (
              <Button
                title={t('home.toast.mine')}
                variant="soft"
                onPress={() => {
                  close();
                  onOpen();
                }}
                style={{ flex: 1 }}
              />
            ) : null}
            <Button title={t('home.toast.great')} onPress={close} style={{ flex: 1 }} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3,7,16,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    alignItems: 'center',
    gap: 6,
    ...colors.shadow,
  },
  kicker: { color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginBottom: 6 },
  tier: { fontSize: 15, fontWeight: '900', marginTop: 8 },
  title: { color: colors.text, fontSize: 21, fontWeight: '800' },
  hint: { color: colors.textDim, fontSize: 14, textAlign: 'center' },
  more: { color: colors.textFaint, fontSize: 12, fontWeight: '700', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14, alignSelf: 'stretch' },
}));
