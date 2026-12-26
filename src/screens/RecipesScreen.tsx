import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import BackLink from '../components/BackLink';
import FoodPicker from '../components/FoodPicker';
import PortionSheet from '../components/PortionSheet';
import Screen from '../components/Screen';
import {
  Button,
  Field,
  Mosaic,
  MosaicTile,
  Muted,
  Row,
  TileAction,
  TileHint,
  TileLabel,
  TileValue,
} from '../components/ui';
import { dayMealsWithSlots, mealLabel, sumItems } from '../dietLog';
import { foodLine } from '../foods';
import { getLocale, t } from '../i18n';
import { perPortion, portionFood } from '../recipeFood';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { radius } from '../theme';
import { Food, Recipe } from '../types';
import { todayKey } from '../utils';

export default function RecipesScreen({ back, backLabel }: { back: () => void; backLabel?: string }) {
  const { recipes, addRecipe, updateRecipe, removeRecipe, dietLogs, setMealItems, settings } = useStore();

  const [building, setBuilding] = useState(false);
  const [name, setName] = useState('');
  const [portionsText, setPortionsText] = useState('1');
  const [items, setItems] = useState<Food[]>([]);
  const [picking, setPicking] = useState(false);
  /** Düzenlenen tarif; boşsa yeni tarif yazılıyor. */
  const [editingId, setEditingId] = useState<string | null>(null);
  /** Miktarı düzeltilen malzemenin sırası. */
  const [itemIndex, setItemIndex] = useState<number | null>(null);
  /** Öğün seçimi açık olan tarif (tek dokunuşla hangi öğüne ekleneceği sorulur). */
  const [addingId, setAddingId] = useState<string | null>(null);

  /** Düzenlenen tarif bu arada başka cihazda silindiyse form yeni tarif olarak sürer. */
  const editingExists = recipes.some((r) => r.id === editingId);
  const portions = Math.max(1, Math.round(Number(portionsText.replace(',', '.'))) || 1);
  const draftTotal = sumItems(items);
  const canSave = name.trim().length > 0 && items.length > 0;

  const save = () => {
    if (!canSave) return;
    const draft = { name: name.trim().slice(0, 60), items, portions };
    if (editingId && editingExists) updateRecipe(editingId, draft);
    else addRecipe(draft);
    closeForm();
  };

  function closeForm() {
    setName('');
    setPortionsText('1');
    setItems([]);
    setEditingId(null);
    setBuilding(false);
  }

  const askEdit = (r: Recipe) => {
    const from = recipes.find((x) => x.id === editingId);
    const dirty = from ? from.name !== name || from.items !== items || from.portions !== portions : items.length > 0;
    if (!building || !dirty) {
      startEdit(r);
      return;
    }
    Alert.alert(t('rev.recipe.discardTitle'), t('rev.recipe.discardBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.continue'), style: 'destructive', onPress: () => startEdit(r) },
    ]);
  };

  const startEdit = (r: Recipe) => {
    setName(r.name);
    setPortionsText(String(r.portions));
    setItems(r.items);
    setEditingId(r.id);
    setAddingId(null);
    setBuilding(true);
  };

  const askDelete = (r: Recipe) =>
    Alert.alert(t('rev.recipe.deleteTitle'), t('rev.recipe.deleteBody', { name: r.name }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          removeRecipe(r.id);
          if (editingId === r.id) closeForm();
        },
      },
    ]);

  const meals = dayMealsWithSlots(dietLogs, todayKey(), settings.reminders);

  /** Yeni tarif en üstte, düzenleme tarifin kendi yerinde açılır. */
  const form = (
    <MosaicTile key="form" span="full">
      <TileLabel>{editingId ? t('rev.recipe.editing') : t('dietData.my.recipe')}</TileLabel>
      <Field
        label={t('dietData.my.nameLabel')}
        value={name}
        onChangeText={setName}
        placeholder={t('dietData.my.namePh')}
      />
      <Field
        label={t('dietData.my.portions')}
        value={portionsText}
        onChangeText={setPortionsText}
        keyboardType="numeric"
      />

      <TileLabel>{t('dietData.my.ingredients')}</TileLabel>
      {items.length === 0 ? (
        <Muted>{t('dietData.my.noItems')}</Muted>
      ) : (
        items.map((it, i) => (
          <Pressable
            key={`${it.name}-${i}`}
            onPress={() => setItemIndex(i)}
            accessibilityRole="button"
            accessibilityLabel={`${foodLine(it.name)}, ${t('diet.amountEdit')}`}
            style={s.row}
          >
            <Text style={s.rowName} numberOfLines={1}>
              {foodLine(it.name)}
            </Text>
            <Text style={s.rowMeta}>
              {`${Math.round(it.kcal)} kcal · ${t('diet.amountEdit')}`}
            </Text>
          </Pressable>
        ))
      )}

      <Button title={t('dietData.my.addFood')} variant="soft" onPress={() => setPicking(true)} />

      <TileHint>
        {t('dietData.my.total', {
          total: Math.round(draftTotal.kcal),
          per: Math.round(perPortion(items, portions).kcal),
        })}
      </TileHint>

      <Row style={{ gap: 10 }}>
        <Button
          title={t('common.cancel')}
          variant="soft"
          onPress={closeForm}
        />
        <Button title={t('common.save')} onPress={save} disabled={!canSave} />
      </Row>
    </MosaicTile>
  );

  const addToMeal = (recipe: Recipe, mealName: string) => {
    const target = meals.find((m) => m.name === mealName);
    if (!target) return;
    setMealItems(todayKey(), mealName, [...target.items, portionFood(recipe)]);
    setAddingId(null);
  };

  return (
    <>
      <Screen
        title={t('dietData.my.title')}
        subtitle={t('dietData.my.subtitle')}
        right={<BackLink onPress={back} label={backLabel} />}
        doneBar
      >
        <Mosaic style={{ marginTop: 12 }}>
          <MosaicTile span="full" tone="accent">
            <View style={s.head}>
              <View style={{ flex: 1 }}>
                <TileLabel>{t('dietData.my.newLabel')}</TileLabel>
                <TileHint>{t('dietData.my.newHint')}</TileHint>
              </View>
            </View>
            {building ? null : (
              <Button title={t('dietData.my.create')} onPress={() => {
                closeForm();
                setBuilding(true);
              }} />
            )}
          </MosaicTile>

          {building && !editingExists ? form : null}
        </Mosaic>

        <Mosaic style={{ marginTop: 14 }}>
          {recipes.length === 0 && !building ? (
            <MosaicTile span="full">
              <TileHint>{t('dietData.my.empty')}</TileHint>
            </MosaicTile>
          ) : null}

          {recipes.map((r) => {
            const pp = perPortion(r.items, r.portions);
            const open = addingId === r.id;
            if (building && editingId === r.id) return form;
            return (
              <MosaicTile
                key={r.id}
                span="full"
                action={
                  <TileAction
                    title={open ? t('common.close') : t('dietData.my.addToMeal')}
                    onPress={() => setAddingId(open ? null : r.id)}
                    accessibilityLabel={t('dietData.my.addA11y', { name: r.name })}
                  />
                }
              >
                {/* Tarif adı kullanıcının kendi yazdığı metin — çevrilmez */}
                <TileLabel>{r.name.toLocaleUpperCase(getLocale())}</TileLabel>
                <TileValue unit="kcal">{pp.kcal}</TileValue>
                <TileHint>
                  {t('dietData.my.perPortion', { p: pp.p, c: pp.c, f: pp.f, n: r.portions })}
                </TileHint>

                {open ? (
                  <View style={{ gap: 8 }}>
                    {meals.length === 0 ? (
                      <Muted>{t('dietData.my.noMenu')}</Muted>
                    ) : (
                      <View style={s.chips}>
                        {meals.map((m) => (
                          <Pressable
                            key={m.name}
                            onPress={() => addToMeal(r, m.name)}
                            accessibilityRole="button"
                            accessibilityLabel={t('dietData.my.addToMealA11y', {
                              name: r.name,
                              meal: mealLabel(m.name),
                            })}
                            style={({ pressed }) => [s.chip, pressed && { opacity: 0.7 }]}
                          >
                            <Text style={s.chipText}>{mealLabel(m.name)}</Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                ) : null}

                <Text style={s.rowMeta} numberOfLines={2}>
                  {r.items.map((x) => foodLine(x.name)).join(', ')}
                </Text>
                <View style={s.actions}>
                  <Pressable
                    onPress={() => askEdit(r)}
                    accessibilityRole="button"
                    accessibilityLabel={`${r.name}, ${t('common.edit')}`}
                    style={({ pressed }) => [s.action, pressed && { opacity: 0.6 }]}
                  >
                    <Text style={s.edit}>{t('common.edit')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => askDelete(r)}
                    accessibilityRole="button"
                    accessibilityLabel={t('dietData.my.deleteA11y', { name: r.name })}
                    style={({ pressed }) => [s.action, pressed && { opacity: 0.6 }]}
                  >
                    <Text style={s.delete}>{t('common.delete')}</Text>
                  </Pressable>
                </View>
              </MosaicTile>
            );
          })}
        </Mosaic>
      </Screen>

      <FoodPicker
        visible={picking}
        hideRecipes
        onPick={(food) => {
          setItems((prev) => [...prev, food]);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />

      <PortionSheet
        food={itemIndex != null ? items[itemIndex] ?? null : null}
        onSave={(next) => {
          setItems((prev) => prev.map((x, k) => (k === itemIndex ? next : x)));
          setItemIndex(null);
        }}
        onRemove={() => {
          setItems((prev) => prev.filter((_, k) => k !== itemIndex));
          setItemIndex(null);
        }}
        onClose={() => setItemIndex(null)}
      />
    </>
  );
}

const s = themedStyles((colors) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.cardAlt,
  },
  rowName: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
  rowMeta: { color: colors.textDim, fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  chipText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 22 },
  action: { minHeight: 36, justifyContent: 'center' },
  edit: { color: colors.accent, fontSize: 13.5, fontWeight: '700' },
  delete: { color: colors.bad, fontSize: 13.5, fontWeight: '700' },
}));
