import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mealLabel, MealView, sumItems } from '../dietLog';
import { foodLine, Slot } from '../foods';
import { t } from '../i18n';
import { previousMeal } from '../quickLog';
import { useStore } from '../store';
import { radius } from '../theme';
import { themedStyles } from '../themeContext';
import { Food } from '../types';
import { addDays, formatLong } from '../utils';
import FoodPicker from './FoodPicker';
import PortionSheet from './PortionSheet';
import { Button, Muted, Row } from './ui';

/**
 * Bir öğünü açan pencere: besin ekle, miktarı düzelt, kaydet. Öğün
 * listesinin tamamı kişinin kendi kaydıdır; hazır bir öneriye bağlı değil.
 */
export default function MealSheet({
  date,
  meal,
  subtitle,
  planned,
  onSaveItems,
  onClose,
}: {
  date: string;
  meal: MealView | null;
  /** Verilirse tarih yerine yazılır (haftalık programda gün adı). */
  subtitle?: string;
  /** Haftalık programda bu öğün için yazılı besinler; boş öğüne tek dokunuşla gelir. */
  planned?: Food[];
  /** Verilirse günlük kayda değil buraya kaydedilir. */
  onSaveItems?: (items: Food[]) => void;
  onClose: () => void;
}) {
  const { setMealItems, dietLogs } = useStore();
  const insets = useSafeAreaInsets();

  // Sayfa öğün değişince `key` ile yeniden kurulur; durum buradan okunur.
  const [items, setItems] = useState<Food[]>(meal?.items ?? []);
  const [picker, setPicker] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);

  if (!meal) return null;

  const totals = sumItems(items);
  /** Öğün boşken: aynı öğünün en son dolu kaydı tek dokunuşla kopyalanır. */
  const prev = items.length === 0 ? previousMeal(dietLogs, date, meal.name) : null;
  const prevKcal = prev ? Math.round(sumItems(prev.items).kcal) : 0;

  const addItem = (food: Food) => {
    setItems((prev) => [...prev, food]);
    setPicker(false);
  };

  /** Boş liste öğünü kayıttan siler. */
  const save = () => {
    if (onSaveItems) onSaveItems(items);
    else setMealItems(date, meal.name, items.length > 0 ? items : null);
    onClose();
  };

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <View style={[s.card, { paddingBottom: insets.bottom + 16 }]}>
          <View style={s.head}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{mealLabel(meal.name)}</Text>
              <Muted>{subtitle ?? formatLong(date)}</Muted>
            </View>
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
            {items.map((it, i) => (
              <Pressable
                key={`${it.name}-${i}`}
                onPress={() => setEditIndex(i)}
                accessibilityRole="button"
                style={({ pressed }) => [s.item, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.itemName}>{foodLine(it.name)}</Text>
                  <Text style={s.itemMeta}>
                    {t('diet.itemMeta', { kcal: Math.round(it.kcal), p: Math.round(it.p) })}
                  </Text>
                </View>
                <Text style={s.edit}>{t('diet.amountEdit')}</Text>
              </Pressable>
            ))}

            <View style={s.adder}>
              {items.length === 0 && planned?.length ? (
                <Button
                  title={t('rev.wm.fromPlan', { kcal: Math.round(sumItems(planned).kcal) })}
                  onPress={() => setItems(planned.map((x) => ({ ...x })))}
                  style={{ marginBottom: 8 }}
                />
              ) : null}
              {prev ? (
                <Button
                  title={
                    prev.date === addDays(date, -1)
                      ? t('rev.meal.copyYesterday', { kcal: prevKcal })
                      : t('rev.meal.copy', { date: formatLong(prev.date), kcal: prevKcal })
                  }
                  variant="ghost"
                  onPress={() => setItems(prev.items.map((x) => ({ ...x })))}
                  style={{ marginBottom: 8 }}
                />
              ) : null}
              <Button title={t('diet.addFood')} variant="soft" onPress={() => setPicker(true)} />
              <Muted style={{ marginTop: 8, fontSize: 11.5, lineHeight: 17 }}>{t('diet.sheet.addHint')}</Muted>
            </View>
          </ScrollView>

          <Row style={{ marginTop: 16 }}>
            <Button title={t('common.cancel')} variant="ghost" onPress={onClose} style={{ flex: 1 }} />
            <Button title={t('common.save')} onPress={save} style={{ flex: 1.2 }} />
          </Row>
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

      <FoodPicker visible={picker} slot={slotOf(meal.name)} onPick={addItem} onClose={() => setPicker(false)} />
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
