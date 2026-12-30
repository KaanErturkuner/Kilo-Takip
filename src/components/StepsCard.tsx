import React, { useEffect, useState } from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { Alert } from '../alert';
import { formatNumber, t } from '../i18n';
import { healthAvailable, healthStoreName, requestStepsPermission, stepsOn } from '../health';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { longDateLabel } from '../water';
import { todayKey } from '../utils';
import { Button, Muted } from './ui';

/**
 * Seçili günün adım sayısı. Kullanıcı bağlamadan veri çekilmez: "Adım takibini bağla"
 * düğmesi izin ister, izin verilirse ana ekranda o günün sayısı görünür.
 */
export default function StepsCard({ date, style }: { date: string; style?: StyleProp<ViewStyle> }) {
  const { settings, updateSettings } = useStore();
  /** Okunan sayı günüyle durur: gün değişince eski sayı bir an bile görünmez. */
  const [read, setRead] = useState<{ date: string; n: number | null } | null>(null);
  const loading = read?.date !== date;
  const steps = loading ? null : read.n;
  const isToday = date === todayKey();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const store = healthStoreName();

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = await healthAvailable();
      if (!alive) return;
      setAvailable(ok);
      if (ok && settings.stepsConnected) {
        const n = await stepsOn(date);
        if (alive) setRead({ date, n });
      }
    })();
    return () => {
      alive = false;
    };
  }, [settings.stepsConnected, date]);

  const connect = async () => {
    setBusy(true);
    const r = await requestStepsPermission();
    setBusy(false);
    if (r === 'ok') {
      // Sayıyı yukarıdaki etki okur
      updateSettings({ stepsConnected: true });
    } else if (r === 'denied') {
      Alert.alert(t('native.steps.title'), t('native.steps.denied', { store }));
    } else {
      Alert.alert(t('native.steps.title'), t('native.steps.unsupported'));
    }
  };

  if (available === false) return null;

  return (
    <View style={[s.box, style]} accessible accessibilityLabel={`${t('native.steps.title')}: ${steps ?? ''}`}>
      <Text style={s.kicker}>{t('native.steps.title')}</Text>
      {settings.stepsConnected && steps != null ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={s.value}>{formatNumber(steps, 0)}</Text>
          <Text style={s.unit}>{t('native.steps.unit')}</Text>
          <Text style={s.when}>· {isToday ? t('native.steps.connected') : longDateLabel(date)}</Text>
        </View>
      ) : settings.stepsConnected ? (
        <Muted>{loading ? '…' : isToday ? t('native.steps.none') : t('rev.steps.none', { date: longDateLabel(date) })}</Muted>
      ) : (
        <>
          <Muted style={{ lineHeight: 18 }}>{t('native.steps.desc', { store })}</Muted>
          <Button title={t('native.steps.connect')} variant="soft" onPress={connect} disabled={busy} style={{ marginTop: 10 }} />
        </>
      )}
    </View>
  );
}

const s = themedStyles((colors) => ({
  box: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: 14,
  },
  kicker: { color: colors.textDim, fontSize: 11, fontWeight: '800', letterSpacing: 0.6, marginBottom: 6 },
  value: { color: colors.text, fontSize: 28, fontWeight: '800' },
  unit: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  when: { color: colors.textFaint, fontSize: 12, flexShrink: 1 },
}));
