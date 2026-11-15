import React from 'react';
import { Pressable, Text, View } from 'react-native';
import BackLink from '../components/BackLink';
import Screen from '../components/Screen';
import { Card, Muted, SectionTitle } from '../components/ui';
import { hasKey, t } from '../i18n';
import { RULES } from '../plan';
import { colors } from '../themeContext';

/**
 * Kurallar `plan.ts` içinde Türkçe duruyor. Gösterirken başlıktan çeviri
 * anahtarına eşlenir; listede olmayan (sonradan eklenmiş) bir kural olduğu
 * gibi Türkçe gösterilir.
 */
const RULE_IDS: Record<string, string> = {
  'İlerleme (double progression)': 'progression',
  'Artış miktarı': 'increment',
  'İlk seans': 'firstSession',
  'RPE sınırı': 'rpe',
  'Dinlenme / süre': 'rest',
  'Durak (stall)': 'stall',
  Deload: 'deload',
  'Ağrı trafik ışığı (sol arka bacak)': 'painLight',
  'Kesin dur': 'stop',
  'Kaçırılan seanslar': 'missed',
  'Kilo takibi': 'weighIn',
  Deadlift: 'deadlift',
  'Genel kontrol': 'checkup',
};

function ruleText(r: { title: string; text: string }): { title: string; text: string } {
  const id = RULE_IDS[r.title];
  if (!id || !hasKey(`app.rules.${id}`)) return r;
  return { title: t(`app.rules.${id}`), text: t(`app.rules.${id}Text`) };
}

function List({ items }: { items: { title: string; text: string }[] }) {
  return (
    <Card>
      {items.map(ruleText).map((r, k) => (
        <View key={k} style={[{ paddingVertical: 8 }, k > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
          <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: 3 }}>{r.title}</Text>
          <Muted>{r.text}</Muted>
        </View>
      ))}
    </Card>
  );
}

export default function RulesScreen({ back, goTo }: { back: () => void; goTo?: (k: string) => void }) {
  return (
    <Screen title={t('app.rules.title')} right={<BackLink onPress={back} label={t('app.menu.dataHub')} />}>
      <SectionTitle>{t('app.rules.training')}</SectionTitle>
      <List items={RULES} />

      {/* Tahlil notları artık kendi ekranında; buradan oraya yönlendiriyoruz. */}
      {goTo ? (
        <Pressable onPress={() => goTo('labs')} style={({ pressed }) => [{ marginTop: 18 }, pressed && { opacity: 0.6 }]}>
          <Card>
            <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>
              {t('app.rules.labsMoved')}
            </Text>
            <Muted style={{ marginTop: 4 }}>
              {t('app.rules.labsMovedBody')}
            </Muted>
          </Card>
        </Pressable>
      ) : null}
    </Screen>
  );
}
