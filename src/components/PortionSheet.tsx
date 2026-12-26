import React, { useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { unitLabel } from '../dietLog';
import { foodLine, foodName } from '../foods';
import { t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import { parsePortion, scaleFood, setPortion } from '../portion';
import { extraNutrients, householdPortions } from '../nutrientDetail';
import { themedStyles } from '../themeContext';
import { Food } from '../types';
import { parseNum } from '../utils';
import { Button, Card, DismissBackdrop, Field, Muted, Row } from './ui';

/**
 * Menüdeki bir besinin miktarını değiştirir. Adında gramaj/adet varsa
 * doğrudan miktar girilir; elle yazılmış satırlarda porsiyon çarpanı
 * kullanılır. Kalori ve makrolar yeni miktara göre ölçeklenir.
 */
export default function PortionSheet({
  food,
  onSave,
  onClose,
  onRemove,
}: {
  food: Food | null;
  onSave: (next: Food) => void;
  onClose: () => void;
  onRemove?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 16);
  const portion = food ? parsePortion(food.name) : null;
  const [text, setText] = useState('');

  useEffect(() => {
    if (!food) return;
    setText(portion ? String(portion.amount) : '1');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [food?.name]);

  if (!food) return null;

  const extra = extraNutrients(food.name);
  const value = parseNum(text);
  const preview =
    value && value > 0
      ? portion
        ? setPortion(food, value)
        : scaleFood(food, value)
      : null;

  const save = () => {
    if (!preview) {
      Alert.alert(
        t('diet.amountRequired'),
        portion ? t('diet.portion.msgUnit') : t('diet.portion.msgPortion')
      );
      return;
    }
    onSave(preview);
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <DismissBackdrop />
        <View style={[s.card, { paddingBottom: pad }]}>
          <Text style={s.title}>{portion ? foodName(portion.base) : foodLine(food.name)}</Text>
          <Muted style={{ marginTop: 4 }}>
            {t('diet.portion.now', {
              line: t('diet.kcalMacros', {
                kcal: Math.round(food.kcal),
                p: food.p,
                c: food.c,
                f: food.f,
              }),
            })}
          </Muted>
          {extra && (extra.fiber != null || extra.sugar != null || extra.sodiumMg != null) ? (
            <Muted style={{ marginTop: 6 }}>
              {t(extra.scaledToGrams != null ? 'rev.extra.scaled' : 'rev.extra.per100', {
                fiber: extra.fiber ?? '–',
                sugar: extra.sugar ?? '–',
                sodium: extra.sodiumMg ?? '–',
              })}
            </Muted>
          ) : null}

          <View style={{ marginTop: 16, gap: 12 }}>
            <Field
              label={
                portion
                  ? t('diet.amountLabel', { unit: unitLabel(portion.unit) })
                  : t('diet.portion.multiplier')
              }
              value={text}
              onChangeText={setText}
              keyboardType="decimal-pad"
              autoFocus
              placeholder={portion ? String(portion.amount) : '1'}
            />
          </View>

          {/* Ölçüler gramdır; yalnız gramla tutulan satırda miktar alanına yazılabilir. */}
          {portion?.unit === 'g' && householdPortions(food.name).length > 0 && (
            <View style={{ marginTop: 10, gap: 6 }}>
              <Muted style={{ fontSize: 11.5 }}>{t('rev.household.title')}</Muted>
              {householdPortions(food.name).map((h) => (
                <Button
                  key={h.unit}
                  variant="ghost"
                  title={t('rev.household.chip', { amount: h.amount, unit: h.unit, grams: Math.round(h.grams * h.amount) })}
                  onPress={() => setText(String(Math.round(h.grams * h.amount)))}
                />
              ))}
            </View>
          )}

          {!portion && (
            <Muted style={{ marginTop: 8, fontSize: 11.5 }}>
              {t('diet.portion.hint')}
            </Muted>
          )}

          {preview && (
            <Card tone="accent">
              <Text style={s.previewName}>{foodLine(preview.name)}</Text>
              <Muted style={{ marginTop: 4 }}>
                {t('diet.kcalMacros', {
                  kcal: preview.kcal,
                  p: preview.p,
                  c: preview.c,
                  f: preview.f,
                })}
              </Muted>
            </Card>
          )}

          <Row style={{ marginTop: 18 }}>
            <Button
              title={t('common.cancel')}
              variant="ghost"
              onPress={onClose}
              style={{ flex: 1 }}
            />
            <Button title={t('common.save')} onPress={save} style={{ flex: 1.3 }} />
          </Row>
          {onRemove ? (
            <Button
              title={t('diet.portion.remove')}
              variant="danger"
              onPress={onRemove}
              style={{ marginTop: 10 }}
            />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  card: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  previewName: { color: colors.text, fontSize: 15, fontWeight: '700' },
}));
