import React, { useMemo, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardPad } from '../keyboard';
import { FOODS, foodLine, Slot } from '../foods';
import { t } from '../i18n';
import {
  idsFromItemNames,
  ingredientNames,
  listSep,
  Recipe,
  recipeExtras,
  recipeName,
  recipeSteps,
  recipeTagLabel,
  RecipeTag,
  recipeFoods,
  recipesFromIds,
  recipeTotals,
  searchRecipes,
} from '../recipes';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Food } from '../types';
import KeyboardScroll from './KeyboardScroll';
import { Button, Card, Chip, DismissBackdrop, Muted, Row } from './ui';

const TAGS: RecipeTag[] = ['practical', 'highProtein', 'lowCarb', 'vegetarian', 'sweet'];

/**
 * Tarif havuzu penceresi.
 *
 * İki şekilde açılır:
 *  - "Hazır tarifler": havuzun tamamı, öğüne göre süzülmüş.
 *  - Bir öğünün "i" düğmesi: o öğündeki malzemelerle yapılabilecek tarifler
 *    en çok örtüşenden başlayarak listelenir.
 *
 * `onPick` verilirse tarif öğüne eklenebilir; verilmezse yalnız okunur.
 */
export default function RecipeSheet({
  visible,
  slot,
  /** Öğündeki besin satırlarının adları — verilirse eşleşme kipi açılır. */
  itemNames,
  title,
  onPick,
  onClose,
}: {
  visible: boolean;
  slot?: Slot;
  itemNames?: string[];
  title?: string;
  onPick?: (foods: Food[], recipe: Recipe) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 12);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<RecipeTag | null>(null);
  const [open, setOpen] = useState<Recipe | null>(null);

  const matching = itemNames != null;

  /** Eşleşme kipinde öğündeki besinlerin kimlikleri. */
  const ownedIds = useMemo(
    () => (itemNames ? idsFromItemNames(itemNames, FOODS) : []),
    [itemNames]
  );

  const list = useMemo(() => {
    if (matching) {
      const found = recipesFromIds(ownedIds, slot, 1);
      const q = query.trim().toLocaleLowerCase('tr-TR');
      const ql = query.trim().toLocaleLowerCase();
      return found
        .filter((m) => !tag || m.recipe.tags?.includes(tag))
        .filter(
          (m) =>
            !q ||
            m.recipe.name.toLocaleLowerCase('tr-TR').includes(q) ||
            recipeName(m.recipe).toLocaleLowerCase().includes(ql)
        );
    }
    return searchRecipes(query, slot, tag ?? undefined).map((recipe) => ({
      recipe,
      have: 0,
      missing: [] as string[],
    }));
  }, [matching, ownedIds, slot, query, tag]);

  const close = () => {
    setOpen(null);
    setQuery('');
    setTag(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={close}>
      <View style={s.bg}>
        <DismissBackdrop />
        <View style={[s.sheet, { paddingBottom: pad }]}>
          <Row style={{ alignItems: 'center' }}>
            <Text style={s.title}>
              {open
                ? recipeName(open)
                : title ?? (matching ? t('dietData.sheet.withThese') : t('dietData.sheet.ready'))}
            </Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={open ? () => setOpen(null) : close} hitSlop={10}>
              <Text style={s.close}>{open ? t('common.back') : t('common.close')}</Text>
            </Pressable>
          </Row>

          {open ? (
            <ScrollView style={{ flex: 1, marginTop: 14 }}>
              <Card tone="accent">
                <Text style={s.totals}>
                  {t('dietData.sheet.totals', {
                    kcal: recipeTotals(open).kcal,
                    p: recipeTotals(open).p,
                    c: recipeTotals(open).c,
                    f: recipeTotals(open).f,
                  })}
                </Text>
                <Muted style={{ marginTop: 4 }}>
                  {t('dietData.sheet.minutesSlots', {
                    min: open.minutes,
                    slots: open.slots.map(slotLabel).join(listSep()),
                  })}
                </Muted>
              </Card>

              <Text style={s.section}>{t('dietData.sheet.ingredients')}</Text>
              <Card style={{ padding: 0 }}>
                {recipeFoods(open).map((f, i) => (
                  <View key={`${f.name}-${i}`} style={[s.row, i > 0 && s.sep]}>
                    <Text style={s.ing}>{foodLine(f.name)}</Text>
                    <Text style={s.ingKcal}>{f.kcal} kcal</Text>
                  </View>
                ))}
              </Card>
              {open.extras?.length ? (
                <Muted style={{ marginTop: 8, fontSize: 12 }}>
                  {t('dietData.sheet.also', { list: recipeExtras(open).join(listSep()) })}
                </Muted>
              ) : null}

              <Text style={s.section}>{t('dietData.sheet.method')}</Text>
              <Card>
                {recipeSteps(open).map((step, i) => (
                  <View key={i} style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
                    <Text style={s.stepNo}>{i + 1}</Text>
                    <Text style={s.step}>{step}</Text>
                  </View>
                ))}
              </Card>

              {onPick ? (
                <Button
                  title={t('dietData.sheet.addToMeal')}
                  onPress={() => {
                    onPick(recipeFoods(open), open);
                    close();
                  }}
                  style={{ marginTop: 18 }}
                />
              ) : null}
              <View style={{ height: 24 }} />
            </ScrollView>
          ) : (
            <>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('dietData.sheet.searchPh')}
                returnKeyType="search"
                onSubmitEditing={Keyboard.dismiss}
                placeholderTextColor={colors.textFaint}
                style={s.search}
              />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={s.filterBar}
                contentContainerStyle={s.filterContent}
              >
                <Chip label={t('dietData.sheet.all')} active={tag == null} onPress={() => setTag(null)} />
                {TAGS.map((tg) => (
                  <Chip
                    key={tg}
                    label={recipeTagLabel(tg)}
                    active={tag === tg}
                    onPress={() => setTag(tag === tg ? null : tg)}
                  />
                ))}
              </ScrollView>

              <KeyboardScroll style={{ flex: 1, marginTop: 12 }} padKeyboard={false}>
                {matching ? (
                  <Muted style={{ marginBottom: 10, lineHeight: 18 }}>
                    {ownedIds.length > 0 ? t('dietData.sheet.matchIntro') : t('dietData.sheet.matchNone')}
                  </Muted>
                ) : null}

                {list.map(({ recipe, have, missing }) => {
                  const tot = recipeTotals(recipe);
                  return (
                    <Pressable
                      key={recipe.id}
                      onPress={() => setOpen(recipe)}
                      style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={s.name}>{recipeName(recipe)}</Text>
                        <Text style={s.meta}>
                          {t('dietData.sheet.meta', { kcal: tot.kcal, p: tot.p, min: recipe.minutes })}
                        </Text>
                        {matching ? (
                          <Text style={s.match}>
                            {t('dietData.sheet.have', { have, total: recipe.items.length })}
                            {missing.length
                              ? t('dietData.sheet.missing', { list: missing.join(listSep()) })
                              : t('dietData.sheet.haveAll')}
                          </Text>
                        ) : (
                          <Text style={s.ingLine} numberOfLines={1}>
                            {ingredientNames(recipe).join(listSep())}
                          </Text>
                        )}
                      </View>
                      <Text style={s.chev}>›</Text>
                    </Pressable>
                  );
                })}

                {list.length === 0 && (
                  <Muted style={{ paddingVertical: 24, textAlign: 'center' }}>
                    {t('dietData.sheet.noMatch')}
                  </Muted>
                )}
                <View style={{ height: 24 }} />
              </KeyboardScroll>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

function slotLabel(slot: Slot): string {
  return t(`dietData.sheet.slot.${slot}`);
}

const s = themedStyles((colors) => ({
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    height: '88%',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: '800', flexShrink: 1 },
  close: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  search: {
    marginTop: 12,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 15,
  },
  filterBar: { flexGrow: 0, flexShrink: 0, marginTop: 10 },
  filterContent: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 13,
    marginBottom: 10,
  },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  meta: { color: colors.accent, fontSize: 12, fontWeight: '600', marginTop: 3 },
  ingLine: { color: colors.textFaint, fontSize: 11.5, marginTop: 3 },
  match: { color: colors.textDim, fontSize: 11.5, marginTop: 3, lineHeight: 16 },
  chev: { color: colors.textFaint, fontSize: 22 },
  totals: { color: colors.text, fontSize: 14.5, fontWeight: '800', lineHeight: 20 },
  section: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 18,
    marginBottom: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  ing: { color: colors.text, fontSize: 14, flex: 1 },
  ingKcal: { color: colors.textFaint, fontSize: 12 },
  stepNo: { color: colors.accent, fontSize: 13, fontWeight: '800', width: 16 },
  step: { color: colors.text, fontSize: 13.5, lineHeight: 19, flex: 1 },
}));
