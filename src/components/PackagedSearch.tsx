import React, { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, View } from 'react-native';
import { t } from '../i18n';
import { PackagedFood, searchPackaged, toUserFood } from '../openFoodFacts';
import { colors, themedStyles } from '../themeContext';
import { UserFood } from '../types';
import KeyboardScroll from './KeyboardScroll';
import { Button, Card, Field, Muted, Row } from './ui';

/**
 * Paketli ürün araması (Open Food Facts). Barkod numarası ya da ürün adı
 * yazılır, "Ara"ya basınca sorgu gider. Seçilen ürün çağırana `UserFood`
 * taslağı olarak verilir; kaydetme ve miktar adımı besin seçicinin işi.
 */
export default function PackagedSearch({
  onBack,
  onChoose,
}: {
  onBack: () => void;
  onChoose: (food: Omit<UserFood, 'id' | 'createdAt'>) => void;
}) {
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<PackagedFood[] | null>(null);
  const [error, setError] = useState(false);

  const run = async () => {
    const q = query.trim();
    if (!q || busy) return;
    Keyboard.dismiss();
    setBusy(true);
    setError(false);
    try {
      setResults(await searchPackaged(q));
    } catch {
      setError(true);
      setResults(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardScroll style={{ marginTop: 14 }} padKeyboard={false}>
      <Text style={s.title}>{t('rev.off.title')}</Text>
      <Muted style={{ marginTop: 6, lineHeight: 19 }}>{t('rev.off.hint')}</Muted>

      <View style={{ marginTop: 12 }}>
        <Field
          label={t('rev.off.placeholder')}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          onSubmitEditing={run}
          autoFocus
        />
      </View>
      <Row style={{ marginTop: 12 }}>
        <Button title={t('common.back')} variant="ghost" onPress={onBack} style={{ flex: 1 }} />
        <Button title={busy ? t('rev.off.searching') : t('rev.off.search')} onPress={run} style={{ flex: 1.3 }} />
      </Row>

      {busy ? <ActivityIndicator style={{ marginTop: 20 }} color={colors.accent} /> : null}
      {error ? <Muted style={s.note}>{t('rev.off.error')}</Muted> : null}
      {results && results.length === 0 ? <Muted style={s.note}>{t('rev.off.none')}</Muted> : null}

      {results && results.length > 0 ? (
        <Card style={{ padding: 0, marginTop: 16 }}>
          {results.map((p, i) => {
            const usable = p.kcal != null;
            return (
              <Pressable
                key={`${p.code}-${i}`}
                disabled={!usable}
                onPress={() => onChoose(toUserFood(p))}
                accessibilityRole="button"
                style={({ pressed }) => [s.row, i > 0 && s.sep, (pressed || !usable) && { opacity: 0.55 }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{p.brand ? `${p.name} · ${p.brand}` : p.name}</Text>
                  <Text style={s.meta}>
                    {usable
                      ? `${t('rev.off.per100', { unit: p.unit, kcal: p.kcal ?? 0 })} · ${p.p} g P · ${p.c} g K · ${p.f} g Y`
                      : t('rev.off.noNutrition')}
                  </Text>
                </View>
                {usable ? <Text style={s.plus}>+</Text> : null}
              </Pressable>
            );
          })}
        </Card>
      ) : null}

      <Muted style={[s.note, { fontSize: 11 }]}>{t('rev.off.attribution')}</Muted>
      <View style={{ height: 24 }} />
    </KeyboardScroll>
  );
}

const s = themedStyles((colors) => ({
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
  note: { marginTop: 14, lineHeight: 19 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { color: colors.text, fontSize: 14.5, fontWeight: '600' },
  meta: { color: colors.textFaint, fontSize: 11.5, marginTop: 2 },
  plus: { color: colors.accent, fontSize: 22, fontWeight: '800' },
}));
