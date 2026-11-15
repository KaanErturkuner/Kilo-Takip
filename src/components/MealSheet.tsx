import React, { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mealLabel, MealView, sumItems } from '../dietLog';
import { foodLine, Slot } from '../foods';
import { t } from '../i18n';
import { useStore } from '../store';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Food } from '../types';
import { formatLong } from '../utils';
import FoodPicker from './FoodPicker';
import PortionSheet from './PortionSheet';
import { Badge, Button, Muted, Row } from './ui';

/**
 * Bir öğüne dokunulduğunda açılan pencere: o gün için "yedim / atladım"
 * işareti ve yalnızca o güne özel besin değişikliği. Haftalık program
 * hiçbir zaman bozulmaz — değişiklik sadece seçili günün kaydına yazılır.
 */
export default function MealSheet({
  date,
  meal,
  onClose,
}: {
  date: string;
  meal: MealView | null;
  onClose: () => void;
}) {
  const { setMealState, setMealItems } = useStore();
  const insets = useSafeAreaInsets();

  const [editing, setEditing] = useState(false);
  const [items, setItems] = useState<Food[]>([]);
  const [picker, setPicker] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!meal) return;
    setEditing(false);
    setItems(meal.items);
    setPicker(false);
  }, [meal?.name, date, meal?.items]);

  if (!meal) return null;

  const totals = sumItems(editing ? items : meal.items);

  const mark = (state: 'eaten' | 'skipped' | 'pending') => {
    setMealState(date, meal.name, state);
    onClose();
  };

  const addItem = (food: Food) => {
    setItems((prev) => [...prev, food]);
    setPicker(false);
  };

  const saveItems = () => {
    if (items.length === 0) {
      Alert.alert(
        t('diet.sheet.emptyMeal'),
        t('diet.sheet.emptyMealMsg', { skipped: t('diet.skipped') })
      );
      return;
    }
    setMealItems(date, meal.name, items);
    setEditing(false);
  };

  const backToPlan = () => {
    setMealItems(date, meal.name, null);
    setItems(meal.base);
    setEditing(false);
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <View style={[s.card, { paddingBottom: insets.bottom + 16 }]}>
          <View style={s.head}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{mealLabel(meal.name)}</Text>
              <Muted>{formatLong(date)}</Muted>
            </View>
            {meal.state === 'eaten' ? <Badge text={t('diet.sheet.eatenBadge')} tone="good" /> : null}
            {meal.state === 'skipped' ? (
              <Badge text={t('diet.sheet.skippedBadge')} tone="warn" />
            ) : null}
          </View>

          <View style={s.totals}>
            <Text style={s.kcal}>{Math.round(totals.kcal)} kcal</Text>
            <Muted>
              {t('diet.macrosLine', {
                p: Math.round(totals.p),
                c: Math.round(totals.c),
                f: Math.round(totals.f),
              })}
            </Muted>
          </View>

          <ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled">
            {(editing ? items : meal.items).map((it, i) => (
              <Pressable
                key={`${it.name}-${i}`}
                disabled={!editing}
                onPress={() => setEditIndex(i)}
                style={({ pressed }) => [s.item, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.itemName}>{foodLine(it.name)}</Text>
                  <Text style={s.itemMeta}>
                    {t('diet.itemMeta', { kcal: Math.round(it.kcal), p: Math.round(it.p) })}
                  </Text>
                </View>
                {editing ? <Text style={s.edit}>{t('diet.amountEdit')}</Text> : null}
              </Pressable>
            ))}

            {editing && (
              <View style={s.adder}>
                <Button
                  title={t('diet.addFood')}
                  variant="soft"
                  onPress={() => setPicker(true)}
                />
                <Muted style={{ marginTop: 8, fontSize: 11.5, lineHeight: 17 }}>
                  {t('diet.sheet.addHint')}
                </Muted>
              </View>
            )}
          </ScrollView>

          {meal.changed && !editing ? (
            <Muted style={{ marginTop: 10, color: colors.warn }}>
              {t('diet.sheet.changedNote')}
            </Muted>
          ) : null}

          {!editing ? (
            <>
              <Row style={{ marginTop: 16 }}>
                <Button title={t('diet.ate')} onPress={() => mark('eaten')} style={{ flex: 1 }} />
                <Button
                  title={t('diet.skipped')}
                  variant="soft"
                  onPress={() => mark('skipped')}
                  style={{ flex: 1 }}
                />
              </Row>
              <Button
                title={t('diet.sheet.changeToday')}
                variant="ghost"
                onPress={() => setEditing(true)}
                style={{ marginTop: 10 }}
              />
              {meal.state !== 'pending' ? (
                <Button
                  title={t('diet.sheet.unmark')}
                  variant="ghost"
                  onPress={() => mark('pending')}
                  style={{ marginTop: 8 }}
                />
              ) : null}
              <Button
                title={t('common.close')}
                variant="ghost"
                onPress={onClose}
                style={{ marginTop: 8 }}
              />
            </>
          ) : (
            <>
              <Row style={{ marginTop: 16 }}>
                <Button
                  title={t('common.cancel')}
                  variant="ghost"
                  onPress={() => {
                    setItems(meal.items);
                    setEditing(false);
                  }}
                  style={{ flex: 1 }}
                />
                <Button title={t('common.save')} onPress={saveItems} style={{ flex: 1.2 }} />
              </Row>
              {meal.changed ? (
                <Button
                  title={t('diet.sheet.backToPlan')}
                  variant="danger"
                  onPress={backToPlan}
                  style={{ marginTop: 10 }}
                />
              ) : null}
            </>
          )}
        </View>
      </View>
      <PortionSheet
        food={editIndex != null ? items[editIndex] ?? null : null}
        onSave={(next) => {
          setItems((prev) => prev.map((x, k) => (k === editIndex ? next : x)));
          setEditIndex(null);
        }}
        onRemove={() => {
          setItems((prev) => prev.filter((_, k) => k !== editIndex));
          setEditIndex(null);
        }}
        onClose={() => setEditIndex(null)}
      />

      <FoodPicker
        visible={picker}
        slot={slotOf(meal.name)}
        onPick={addItem}
        onClose={() => setPicker(false)}
      />
    </Modal>
  );
}

/** Öğün adından havuz filtresini çıkarır. */
function slotOf(mealName: string): Slot {
  const n = mealName.toLocaleLowerCase('tr-TR');
  if (n.includes('kahvalt')) return 'breakfast';
  if (n.includes('öğle') || n.includes('akşam')) return 'main';
  return 'snack';
}

const s = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  card: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    maxHeight: '92%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  title: { color: colors.text, fontSize: 19, fontWeight: '800' },
  totals: {
    marginTop: 14,
    marginBottom: 6,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  kcal: { color: colors.text, fontSize: 22, fontWeight: '800' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  itemName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  itemMeta: { color: colors.textFaint, fontSize: 11.5, marginTop: 2 },
  edit: { color: colors.accent, fontSize: 12.5, fontWeight: '700' },
  adder: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
}));
