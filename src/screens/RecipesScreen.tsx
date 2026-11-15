import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import BackLink from '../components/BackLink';
import FoodPicker from '../components/FoodPicker';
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
import { dayMeals, mealLabel, sumItems } from '../dietLog';
import { foodLine } from '../foods';
import { getLocale, t } from '../i18n';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { radius } from '../theme';
import { Food, Recipe } from '../types';
import { todayKey } from '../utils';

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Tarifin bir porsiyonu: toplam, porsiyon sayısına bölünür. */
function perPortion(items: Food[], portions: number) {
  const t = sumItems(items);
  const n = Math.max(1, portions);
  return {
    kcal: Math.round(t.kcal / n),
    p: round1(t.p / n),
    c: round1(t.c / n),
    f: round1(t.f / n),
  };
}

/**
 * Öğüne eklenecek tek kalem. Ad "1 adet" ile biter: böylece öğün satırındaki
 * miktar düzenlenince (ör. 2 porsiyon) değerler aynı mantıkla ölçeklenir.
 * "adet" kayıttaki birim anahtarıdır (portion.ts); dilden bağımsız kalır.
 */
function portionFood(recipe: Recipe): Food {
  return { name: `${recipe.name} 1 adet`, ...perPortion(recipe.items, recipe.portions) };
}

export default function RecipesScreen({ back }: { back: () => void }) {
  const { recipes, addRecipe, removeRecipe, plan, dietLogs, setMealItems } = useStore();

  const [building, setBuilding] = useState(false);
  const [name, setName] = useState('');
  const [portionsText, setPortionsText] = useState('1');
  const [items, setItems] = useState<Food[]>([]);
  const [picking, setPicking] = useState(false);
  /** Öğün seçimi açık olan tarif (tek dokunuşla hangi öğüne ekleneceği sorulur). */
  const [addingId, setAddingId] = useState<string | null>(null);

  const portions = Math.max(1, Math.round(Number(portionsText.replace(',', '.'))) || 1);
  const draftTotal = sumItems(items);
  const canSave = name.trim().length > 0 && items.length > 0;

  const save = () => {
    if (!canSave) return;
    addRecipe({ name: name.trim().slice(0, 60), items, portions });
    setName('');
    setPortionsText('1');
    setItems([]);
    setBuilding(false);
  };

  const meals = dayMeals(plan, dietLogs, todayKey());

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
        right={<BackLink onPress={back} />}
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
              <Button title={t('dietData.my.create')} onPress={() => setBuilding(true)} />
            )}
          </MosaicTile>

          {building ? (
            <MosaicTile span="full">
              <TileLabel>{t('dietData.my.recipe')}</TileLabel>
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
                    onPress={() => setItems((prev) => prev.filter((_, k) => k !== i))}
                    accessibilityRole="button"
                    accessibilityLabel={t('dietData.my.removeA11y', { name: foodLine(it.name) })}
                    style={s.row}
                  >
                    <Text style={s.rowName} numberOfLines={1}>
                      {foodLine(it.name)}
                    </Text>
                    <Text style={s.rowMeta}>
                      {t('dietData.my.itemMeta', { kcal: Math.round(it.kcal) })}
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
                  onPress={() => {
                    setBuilding(false);
                    setItems([]);
                    setName('');
                  }}
                />
                <Button title={t('common.save')} onPress={save} disabled={!canSave} />
              </Row>
            </MosaicTile>
          ) : null}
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
                    <Pressable
                      onPress={() => removeRecipe(r.id)}
                      accessibilityRole="button"
                      accessibilityLabel={t('dietData.my.deleteA11y', { name: r.name })}
                      hitSlop={8}
                    >
                      <Text style={s.delete}>{t('dietData.my.delete')}</Text>
                    </Pressable>
                  </View>
                ) : null}
              </MosaicTile>
            );
          })}
        </Mosaic>
      </Screen>

      <FoodPicker
        visible={picking}
        onPick={(food) => {
          setItems((prev) => [...prev, food]);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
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
  delete: { color: colors.bad, fontSize: 13, fontWeight: '700', alignSelf: 'flex-start' },
}));
