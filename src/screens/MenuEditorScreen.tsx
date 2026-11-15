import React, { useState } from 'react';
import { Alert, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../components/KeyboardScroll';
import FoodPicker from '../components/FoodPicker';
import PortionSheet from '../components/PortionSheet';
import RecipeSheet from '../components/RecipeSheet';
import { useKeyboardPad } from '../keyboard';
import { slotFromMealName } from '../recipes';
import { Button, Card, Chip, DismissBackdrop, Field, Muted, Row } from '../components/ui';
import { mealLabel, menuDayLabel, sumItems } from '../dietLog';
import { t } from '../i18n';
import { foodLine, Slot } from '../foods';
import { colors, themedStyles } from '../themeContext';
import { Food, MenuDay, Targets } from '../types';
import { shortDayName } from '../utils';

/** Öğün adına bakarak havuzdan hangi öğün için besin süzüleceğini bulur. */
function slotOf(mealName: string): Slot {
  const n = mealName.toLocaleLowerCase('tr-TR');
  if (n.includes('kahvalt')) return 'breakfast';
  if (n.includes('öğle') || n.includes('akşam')) return 'main';
  return 'snack';
}

/**
 * Yeni öğün. Ad, gün adı ve `kind` kayda girer — Türkçe kalır (bildirim saati
 * ve besin süzgeci Türkçe ada bakar); ekranda `mealLabel` / `menuDayLabel` çevirir.
 */
const blankMeal = (n: number) => ({ name: `Öğün ${n}`, items: [] as Food[] });

const WEEK_DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

/** Tüm menü silindikten sonra yeniden kurma yolu: tek boş öğünlü yedi gün. */
const freshWeek = (): MenuDay[] =>
  WEEK_DAYS.map((d) => ({ day: d, kind: 'Kendi menün', meals: [blankMeal(1)] }));

/**
 * Haftalık menü düzenleyici. Gün gün, öğün öğün besin ekleyip çıkarır;
 * öğün adını değiştirir, yeni öğün açar. Eklenen her besin havuzdan ya da
 * kullanıcının kendi oluşturduğu besinlerden gelir.
 */
export default function MenuEditorScreen({
  initial,
  targets,
  onSave,
  onClose,
}: {
  initial: MenuDay[];
  targets?: Targets;
  onSave: (menu: MenuDay[]) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 16);
  const [menu, setMenu] = useState<MenuDay[]>(() => JSON.parse(JSON.stringify(initial)));
  const [index, setIndex] = useState(0);
  const [picker, setPicker] = useState<number | null>(null);
  const [editing, setEditing] = useState<{ meal: number; item: number } | null>(null);
  /** Tarif penceresi: match=true ise o öğünün malzemeleriyle eşleşenler. */
  const [recipes, setRecipes] = useState<{ meal: number; match: boolean } | null>(null);
  const [rename, setRename] = useState<number | null>(null);
  const [nameText, setNameText] = useState('');

  /** Hafta tamamen silinmiş olabilir; o zaman gösterilecek gün yok. */
  const day: MenuDay | null = menu.length ? menu[Math.min(index, menu.length - 1)] : null;
  const totals = sumItems(day ? day.meals.flatMap((m) => m.items) : []);

  const patchDay = (patch: Partial<MenuDay>) =>
    setMenu((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));

  const patchMeal = (mi: number, items: Food[]) => {
    if (!day) return;
    patchDay({ meals: day.meals.map((m, i) => (i === mi ? { ...m, items } : m)) });
  };

  const addFood = (food: Food) => {
    if (picker == null || !day) return;
    patchMeal(picker, [...day.meals[picker].items, food]);
    setPicker(null);
  };

  const removeFood = (mi: number, k: number) => {
    if (!day) return;
    patchMeal(mi, day.meals[mi].items.filter((_, i) => i !== k));
  };

  const addMeal = () => {
    if (!day) return;
    patchDay({ meals: [...day.meals, blankMeal(day.meals.length + 1)] });
  };

  const removeMeal = (mi: number) => {
    if (!day) return;
    if (day.meals.length === 1) {
      Alert.alert(
        t('diet.menu.lastMeal'),
        t('diet.menu.lastMealMsg', { clearDay: t('diet.menu.clearDay') })
      );
      return;
    }
    Alert.alert(t('diet.deleteMeal'), t('diet.menu.deleteMealMsg', { meal: mealLabel(day.meals[mi].name) }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => patchDay({ meals: day.meals.filter((_, i) => i !== mi) }),
      },
    ]);
  };

  /** Tek bir günün menüsünü siler: gün listede kalır, öğünleri boşalır. */
  const clearDay = () => {
    if (!day) return;
    Alert.alert(t('diet.menu.clearDay'), t('diet.menu.clearDayMsg', { day: menuDayLabel(day.day) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => patchDay({ meals: [] }) },
    ]);
  };

  /** Haftanın tamamını siler. Kaydedilirse plandaki menü boş diziye döner. */
  const clearWeek = () =>
    Alert.alert(
      t('diet.menu.clearWeek'),
      t('diet.menu.clearWeekMsg'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('diet.menu.deleteAll'),
          style: 'destructive',
          onPress: () => {
            setMenu([]);
            setIndex(0);
          },
        },
      ]
    );

  /** Bir günün öğünlerini haftanın kalan günlerine kopyalar. */
  const copyToAll = () => {
    if (!day) return;
    Alert.alert(
      t('diet.menu.copy'),
      t('diet.menu.copyMsg', { day: menuDayLabel(day.day) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('diet.menu.copyBtn'),
          onPress: () =>
            setMenu((prev) =>
              prev.map((d) =>
                d.day === day.day
                  ? d
                  : { ...d, kind: day.kind, meals: JSON.parse(JSON.stringify(day.meals)) }
              )
            ),
        },
      ]
    );
  };

  const save = () => {
    const clean = menu.map((d) => ({ ...d, meals: d.meals.filter((m) => m.items.length > 0) }));
    // Boş menü de kaydedilebilir: "tüm menüyü sil" yolunun sonu burası
    if (clean.every((d) => d.meals.length === 0)) {
      Alert.alert(
        t('diet.menu.empty'),
        t('diet.menu.emptyMsg'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('diet.menu.saveEmpty'), style: 'destructive', onPress: () => onSave([]) },
        ]
      );
      return;
    }
    onSave(clean);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.top, { paddingTop: insets.top + 10 }]}>
        <Pressable onPress={onClose} hitSlop={10}>
          <Text style={s.topAction}>{t('common.close')}</Text>
        </Pressable>
        <Text style={s.topTitle}>{t('diet.editMenu')}</Text>
        <Pressable onPress={save} hitSlop={10}>
          <Text style={[s.topAction, { textAlign: 'right' }]}>{t('common.save')}</Text>
        </Pressable>
      </View>

      <KeyboardScroll
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 30 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hafta tamamen silindiyse: ne olduğunu anlatan boş durum ve çıkış yolları */}
        {!day ? (
          <Card style={{ marginTop: 4 }}>
            <Text style={s.dayName}>{t('diet.menu.empty')}</Text>
            <Muted style={{ marginTop: 8, lineHeight: 19 }}>{t('diet.menu.weekDeleted')}</Muted>
            <Button
              title={t('diet.menu.buildEmpty')}
              onPress={() => {
                setMenu(freshWeek());
                setIndex(0);
              }}
              style={{ marginTop: 14 }}
            />
            <Button
              title={t('diet.menu.saveEmptyMenu')}
              variant="danger"
              onPress={save}
              style={{ marginTop: 10 }}
            />
          </Card>
        ) : (
          <>
        <Row style={{ flexWrap: 'wrap' }}>
          {menu.map((d, i) => (
            <Chip
              key={d.day}
              label={shortDayName(d.day)}
              active={i === index}
              onPress={() => setIndex(i)}
            />
          ))}
        </Row>

        <Card tone="accent" style={{ marginTop: 14 }}>
          <Text style={s.dayName}>{menuDayLabel(day.day)}</Text>
          <Row style={{ marginTop: 10 }}>
            <Tot label="kcal" value={Math.round(totals.kcal)} target={targets?.kcal} />
            <Tot
              label={t('diet.menu.tot.protein')}
              value={Math.round(totals.p)}
              target={targets?.protein}
              unit="g"
            />
            <Tot
              label={t('diet.menu.tot.carbs')}
              value={Math.round(totals.c)}
              target={targets?.carbs}
              unit="g"
            />
            <Tot
              label={t('diet.menu.tot.fat')}
              value={Math.round(totals.f)}
              target={targets?.fat}
              unit="g"
            />
          </Row>
        </Card>

        {day.meals.length === 0 ? (
          <Card style={{ marginTop: 12 }}>
            <Muted style={{ lineHeight: 19 }}>
              {t('diet.menu.dayEmpty', { addMeal: t('diet.menu.addMeal') })}
            </Muted>
          </Card>
        ) : null}

        {day.meals.map((meal, mi) => {
          const mt = sumItems(meal.items);
          return (
            <Card key={`${meal.name}-${mi}`} style={{ marginTop: 12 }}>
              <Row style={{ alignItems: 'center' }}>
                <Pressable
                  onPress={() => {
                    // Alan görünen adla açılır; değişmeden kaydedilirse kayıttaki ad korunur
                    setNameText(mealLabel(meal.name));
                    setRename(mi);
                  }}
                  hitSlop={6}
                  style={{ flex: 1 }}
                >
                  <Text style={s.mealName}>{mealLabel(meal.name)}</Text>
                </Pressable>
                <Text style={s.mealKcal}>{Math.round(mt.kcal)} kcal</Text>
                {/* Bu öğündeki malzemelerle yapılabilecek tarifler */}
                <Pressable
                  onPress={() => setRecipes({ meal: mi, match: true })}
                  hitSlop={8}
                  style={({ pressed }) => [s.info, pressed && { opacity: 0.6 }]}
                >
                  <Text style={s.infoText}>i</Text>
                </Pressable>
              </Row>

              {meal.items.length === 0 ? (
                <Muted style={{ marginTop: 8 }}>{t('diet.menu.mealEmpty')}</Muted>
              ) : (
                meal.items.map((it, k) => (
                  <Pressable
                    key={`${it.name}-${k}`}
                    onPress={() => setEditing({ meal: mi, item: k })}
                    style={({ pressed }) => [s.itemRow, pressed && { opacity: 0.6 }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={s.itemName}>{foodLine(it.name)}</Text>
                      <Text style={s.itemMeta}>
                        {t('diet.itemMetaFull', {
                          kcal: Math.round(it.kcal),
                          p: it.p,
                          c: it.c,
                          f: it.f,
                        })}
                      </Text>
                    </View>
                    <Text style={s.edit}>{t('diet.amountEdit')}</Text>
                  </Pressable>
                ))
              )}

              <Row style={{ marginTop: 10 }}>
                <Button
                  title={t('diet.menu.recipe')}
                  variant="soft"
                  onPress={() => setRecipes({ meal: mi, match: false })}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('diet.addFood')}
                  variant="soft"
                  onPress={() => setPicker(mi)}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('diet.deleteMeal')}
                  variant="ghost"
                  onPress={() => removeMeal(mi)}
                  style={{ flex: 0.8 }}
                />
              </Row>
            </Card>
          );
        })}

        <Button
          title={t('diet.menu.addMeal')}
          variant="soft"
          onPress={addMeal}
          style={{ marginTop: 14 }}
        />
        <Button
          title={t('diet.menu.copyAll')}
          variant="ghost"
          onPress={copyToAll}
          style={{ marginTop: 10 }}
        />

        <Text style={s.section}>{t('diet.menu.deleteSection')}</Text>
        <Button
          title={t('diet.menu.clearDay')}
          variant="danger"
          onPress={clearDay}
          style={{ marginTop: 2 }}
        />
        <Button
          title={t('diet.menu.clearWeekBtn')}
          variant="danger"
          onPress={clearWeek}
          style={{ marginTop: 10 }}
        />
        <Muted style={{ marginTop: 8, lineHeight: 18 }}>
          {t('diet.menu.deleteNote', { save: t('common.save') })}
        </Muted>

        <Muted style={{ marginTop: 16, lineHeight: 19 }}>
          {t('diet.menu.help', { addFood: t('diet.addFood') })}
        </Muted>
          </>
        )}
      </KeyboardScroll>

      <RecipeSheet
        visible={recipes != null}
        slot={recipes ? slotFromMealName(day?.meals[recipes.meal]?.name ?? '') : undefined}
        itemNames={
          recipes?.match ? (day?.meals[recipes.meal]?.items ?? []).map((x) => x.name) : undefined
        }
        onPick={(foods) => {
          if (!recipes) return;
          patchMeal(recipes.meal, [...(day?.meals[recipes.meal]?.items ?? []), ...foods]);
        }}
        onClose={() => setRecipes(null)}
      />

      <PortionSheet
        food={editing ? day?.meals[editing.meal]?.items[editing.item] ?? null : null}
        onSave={(next) => {
          if (!editing || !day) return;
          patchMeal(
            editing.meal,
            day.meals[editing.meal].items.map((x, k) => (k === editing.item ? next : x))
          );
          setEditing(null);
        }}
        onRemove={() => {
          if (!editing) return;
          removeFood(editing.meal, editing.item);
          setEditing(null);
        }}
        onClose={() => setEditing(null)}
      />

      <FoodPicker
        visible={picker != null}
        slot={picker != null && day ? slotOf(day.meals[picker]?.name ?? '') : undefined}
        onPick={addFood}
        onClose={() => setPicker(null)}
      />

      <Modal visible={rename != null} animationType="fade" transparent onRequestClose={() => setRename(null)}>
        <View style={s.modalBg}>
          <DismissBackdrop />
          <View style={[s.modalCard, { paddingBottom: pad }]}>
            <Text style={s.modalTitle}>{t('diet.menu.mealName')}</Text>
            <View style={{ marginTop: 14 }}>
              <Field
                value={nameText}
                onChangeText={setNameText}
                placeholder={t('diet.menu.namePlaceholder')}
                autoFocus
              />
            </View>
            <Row style={{ marginTop: 16 }}>
              <Button
                title={t('common.cancel')}
                variant="ghost"
                onPress={() => setRename(null)}
                style={{ flex: 1 }}
              />
              <Button
                title={t('common.save')}
                onPress={() => {
                  const name = nameText.trim();
                  const original = rename != null ? day?.meals[rename]?.name : undefined;
                  // Görünen ad değiştirilmediyse kayıttaki Türkçe anahtar ad korunur
                  if (original != null && name === mealLabel(original).trim()) {
                    setRename(null);
                    return;
                  }
                  if (name && rename != null && day) {
                    patchDay({
                      meals: day.meals.map((m, i) => (i === rename ? { ...m, name } : m)),
                    });
                  }
                  setRename(null);
                }}
                style={{ flex: 1 }}
              />
            </Row>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Tot({
  label,
  value,
  target,
  unit = '',
}: {
  label: string;
  value: number;
  target?: number;
  unit?: string;
}) {
  const off = target ? Math.abs(value - target) / target : 0;
  const tone = !target ? colors.text : off <= 0.1 ? colors.good : off <= 0.2 ? colors.warn : colors.bad;
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={[s.totVal, { color: tone }]}>
        {value}
        {unit}
      </Text>
      <Text style={s.totLabel}>
        {label}
        {target ? ` / ${target}${unit}` : ''}
      </Text>
    </View>
  );
}

const s = themedStyles((colors) => ({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.bgElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  topAction: { color: colors.accent, fontSize: 15, fontWeight: '600', width: 56 },
  dayName: { color: colors.text, fontSize: 18, fontWeight: '800' },
  section: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 22,
    marginBottom: 8,
  },
  totVal: { fontSize: 17, fontWeight: '800' },
  totLabel: { color: colors.textDim, fontSize: 10.5, marginTop: 2 },
  mealName: { color: colors.accent, fontSize: 13.5, fontWeight: '800', letterSpacing: 0.3 },
  mealKcal: { color: colors.textDim, fontSize: 12.5, fontWeight: '700' },
  itemRow: { alignItems: 'center', paddingVertical: 7 },
  itemName: { color: colors.text, fontSize: 14, fontWeight: '600' },
  itemMeta: { color: colors.textFaint, fontSize: 11.5, marginTop: 2 },
  edit: { color: colors.accent, fontSize: 12.5, fontWeight: '700' },
  info: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { color: colors.accent, fontSize: 13, fontWeight: '800' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
}));
