import React, { useMemo, useState } from 'react';
import { Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { unitLabel } from '../dietLog';
import { getLocale, t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import {
  FoodDef,
  foodName,
  FoodKind,
  KIND_LABELS,
  KIND_ORDER,
  poolFoodByName,
  PREP_LABELS,
  searchFoods,
  Slot,
} from '../foods';
import { perPortion, portionFood } from '../recipeFood';
import { isFavorite, quickAddFood, recentFoods, RecentFood, toggleFavorite } from '../quickLog';
import { matchScore } from '../search';
import { useStore } from '../store';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Food, UserFood } from '../types';
import { parseNum, todayKey } from '../utils';
import PackagedSearch from './PackagedSearch';
import KeyboardScroll from './KeyboardScroll';
import { Button, Card, Chip, DismissBackdrop, Field, Muted, Row } from './ui';

type Source = FoodDef | (UserFood & { kind: 'free' });

const isUser = (f: Source): f is UserFood & { kind: 'free' } => 'createdAt' in f;

/**
 * Seçilen miktardan öğün satırı üretir. Satır adı kayda girer ve
 * `portion.ts` "… 2 adet" / "… 150 g" kalıbını ayrıştırır: birim Türkçe kalır.
 */
function toFood(src: Source, amount: number): Food {
  const k = amount / src.per;
  const label =
    src.unit === 'adet'
      ? `${src.name} ${amount} adet`
      : `${src.name} ${Math.round(amount)} ${src.unit}`;
  return {
    name: label,
    kcal: Math.round(src.kcal * k),
    p: Math.round(src.p * k * 10) / 10,
    c: Math.round(src.c * k * 10) / 10,
    f: Math.round(src.f * k * 10) / 10,
    ...('fiber' in src && src.fiber != null ? { fiber: Math.round(src.fiber * k * 10) / 10 } : {}),
    ...('sugar' in src && src.sugar != null ? { sugar: Math.round(src.sugar * k * 10) / 10 } : {}),
    ...('sodium' in src && src.sodium != null ? { sodium: Math.round(src.sodium * k) } : {}),
  };
}

/**
 * Miktarsız addan miktar adımının kaynağı: önce havuz, sonra kullanıcının
 * besinleri, en son o besinin son eklenen satırı (tek porsiyon olarak).
 */
function sourceFor(base: string, userFoods: UserFood[], recent?: RecentFood): Source | null {
  const pool = poolFoodByName(base);
  if (pool) return pool;
  const k = base.toLocaleLowerCase('tr-TR');
  const mine = userFoods.find((f) => f.name.toLocaleLowerCase('tr-TR') === k);
  if (mine) return { ...mine, kind: 'free' };
  if (recent && recent.amount != null && recent.unit) {
    const f = recent.last;
    return {
      id: `recent-${k}`,
      name: base,
      unit: recent.unit,
      per: recent.amount,
      kcal: f.kcal,
      p: f.p,
      c: f.c,
      f: f.f,
      createdAt: '',
      kind: 'free',
    };
  }
  return null;
}

/** Miktar adımındaki hazır miktarlar: son miktar, havuzun alt/orta/üst porsiyonu. */
function portionChips(src: Source, last?: number | null): number[] {
  const out: number[] = [];
  const push = (n: number | undefined | null) => {
    if (n == null || !Number.isFinite(n) || n <= 0) return;
    const v = src.unit === 'adet' ? Math.round(n * 2) / 2 : Math.round(n);
    if (!out.includes(v)) out.push(v);
  };
  push(last);
  if ('min' in src && src.min != null && src.max != null) {
    const step = src.step ?? 1;
    push(src.min);
    push(Math.round((src.min + src.max) / 2 / step) * step);
    push(src.max);
  } else if (src.unit === 'adet') {
    [1, 2, 3].forEach(push);
  } else {
    [src.per, src.per * 1.5, src.per * 2].forEach(push);
  }
  return out.slice(0, 4);
}

type CustomDraft = {
  name: string;
  unit: 'g' | 'ml' | 'adet';
  per: string;
  kcal: string;
  p: string;
  c: string;
  f: string;
};

const emptyCustom: CustomDraft = { name: '', unit: 'g', per: '100', kcal: '', p: '', c: '', f: '' };

type PickerProps = {
  visible: boolean;
  /** Verilirse yalnızca o öğüne uygun besinler listelenir. */
  slot?: Slot;
  /** Tarif yazarken: tarifin içine tarif önerilmez. */
  hideRecipes?: boolean;
  onPick: (food: Food) => void;
  onClose: () => void;
};

/**
 * Besin seçici. Hazır havuz ve kullanıcının kendi eklediği besinler bir
 * arada listelenir; miktar girilince öğün satırına dönüşür. Havuzda
 * olmayan bir yemek "Yeni besin" ile değerleriyle birlikte eklenebilir.
 */
export default function FoodPicker(props: PickerProps) {
  // Her açılışta sıfırdan kurulur: önceki arama ve seçim yeni eklemeye taşınmasın.
  const [opens, setOpens] = useState(0);
  const [wasVisible, setWasVisible] = useState(props.visible);
  if (props.visible !== wasVisible) {
    setWasVisible(props.visible);
    if (props.visible) setOpens((n) => n + 1);
  }
  return <PickerBody key={opens} {...props} />;
}

function PickerBody({
  visible,
  slot,
  hideRecipes,
  onPick,
  onClose,
}: PickerProps) {

  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 12);
  const { userFoods, addUserFood, removeUserFood, dietLogs, settings, updateSettings, recipes } = useStore();

  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<FoodKind | null>(null);
  const [selected, setSelected] = useState<Source | null>(null);
  const [amount, setAmount] = useState('');
  const [creating, setCreating] = useState(false);
  const [custom, setCustom] = useState<CustomDraft>(emptyCustom);
  const [quick, setQuick] = useState<{ kcal: string; p: string } | null>(null);
  const [packaged, setPackaged] = useState(false);
  /** Miktar adımı son kullanılanlardan açıldıysa son miktar. */
  const [lastAmount, setLastAmount] = useState<number | null>(null);

  const recents = useMemo(() => recentFoods(dietLogs, 8, todayKey()), [dietLogs]);
  const favorites = settings.favoriteFoods ?? [];

  const results = useMemo(() => searchFoods(query, kind ?? undefined, slot), [query, kind, slot]);

  // Not: besin adları (f.name) şimdilik havuzdaki Türkçe adla gösteriliyor;
  // dietData alanının besin adı çeviri fonksiyonuna bağlanacak.
  const mine = useMemo<Source[]>(() => {
    const q = query.trim();
    return userFoods
      .filter((f) => !q || matchScore(q, [f.name, foodName(f.name)]) > 0)
      .map((f) => ({ ...f, kind: 'free' as const }));
  }, [userFoods, query]);

  const myRecipes = useMemo(() => {
    if (hideRecipes) return [];
    const q = query.trim();
    return recipes.filter((r) => r.items.length > 0 && (!q || matchScore(q, [r.name]) > 0));
  }, [recipes, query, hideRecipes]);

  const grouped = useMemo(() => {
    const map = new Map<FoodKind, FoodDef[]>();
    for (const f of results) {
      if (!map.has(f.kind)) map.set(f.kind, []);
      map.get(f.kind)!.push(f);
    }
    return KIND_ORDER.filter((k) => map.has(k)).map((k) => ({ kind: k, items: map.get(k)! }));
  }, [results]);

  const open = (src: Source, last?: number | null) => {
    setSelected(src);
    setLastAmount(last ?? null);
    // Son miktar varsa o; yoksa hazır besinlerde makul bir alt porsiyon
    const suggested = last ?? ('min' in src && src.min ? src.min : src.per);
    setAmount(String(suggested));
  };

  /** Son kullanılan ya da favori besine dokunuş: miktar adımı son miktarla açılır. */
  const openBase = (base: string) => {
    const k = base.toLocaleLowerCase('tr-TR');
    // Favori, kısa listede olmayabilir: bütün geçmişe bakılır
    const recent = recentFoods(dietLogs, Infinity, todayKey()).find((r) => r.base.toLocaleLowerCase('tr-TR') === k);
    const src = sourceFor(base, userFoods, recent);
    if (src) {
      // Son miktar yalnız birim aynıysa geçerli: "100 g" yumurta 100 adet olmasın
      open(src, recent && recent.unit === src.unit ? recent.amount : null);
      return;
    }
    // Miktarsız satır (ör. kendi yazdığı yemek): olduğu gibi tekrar eklenir
    if (recent) onPick(recent.last);
    else setQuery(base);
  };

  const toggleFav = (base: string) =>
    updateSettings({ favoriteFoods: toggleFavorite(settings.favoriteFoods, base) });

  const confirmQuick = () => {
    if (!quick) return;
    const kcal = parseNum(quick.kcal);
    if (kcal == null || kcal <= 0) {
      Alert.alert(t('rev.picker.quickRequired'));
      return;
    }
    onPick(quickAddFood(kcal, parseNum(quick.p)));
    setQuick(null);
  };

  const confirm = () => {
    if (!selected) return;
    const n = parseNum(amount);
    if (!n || n <= 0) {
      Alert.alert(t('diet.amountRequired'), t('diet.picker.amountMsg'));
      return;
    }
    onPick(toFood(selected, n));
    setSelected(null);
    setLastAmount(null);
    setAmount('');
  };

  const saveCustom = () => {
    const name = custom.name.trim();
    const per = parseNum(custom.per) ?? 100;
    const kcal = parseNum(custom.kcal);
    if (!name) {
      Alert.alert(t('diet.picker.nameRequired'), t('diet.picker.nameMsg'));
      return;
    }
    if (kcal == null) {
      Alert.alert(
        t('diet.picker.kcalRequired'),
        t('diet.picker.kcalMsg', { per, unit: unitLabel(custom.unit) })
      );
      return;
    }
    const food = {
      name,
      unit: custom.unit,
      per,
      kcal,
      p: parseNum(custom.p) ?? 0,
      c: parseNum(custom.c) ?? 0,
      f: parseNum(custom.f) ?? 0,
    };
    addUserFood(food);
    setCustom(emptyCustom);
    setCreating(false);
    // Yeni besin hemen eklenebilsin diye miktar adımına geçiyoruz
    open({ ...food, id: 'new', createdAt: new Date().toISOString(), kind: 'free' });
  };

  const confirmRemoveMine = (f: UserFood & { kind: 'free' }) =>
    Alert.alert(t('diet.picker.deleteTitle'), t('diet.picker.deleteMsg', { name: foodName(f.name) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => removeUserFood(f.id) },
    ]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.bg}>
        <DismissBackdrop />
        <View style={[s.sheet, { paddingBottom: pad }]}>
          <Row style={{ alignItems: 'center' }}>
            <Text style={s.title}>{t('diet.addFood')}</Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={s.close}>{t('common.close')}</Text>
            </Pressable>
          </Row>

          {/* Miktar adımı */}
          {selected ? (
            <View style={{ marginTop: 16 }}>
              <Card tone="accent">
                <Row style={{ alignItems: 'center' }}>
                  <Text style={[s.pickName, { flex: 1 }]}>{foodName(selected.name)}</Text>
                  <Pressable
                    onPress={() => toggleFav(selected.name)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isFavorite(favorites, selected.name) ? t('rev.picker.favRemove') : t('rev.picker.favAdd')
                    }
                  >
                    <Text style={s.star}>{isFavorite(favorites, selected.name) ? '★' : '☆'}</Text>
                  </Pressable>
                </Row>
                <Muted style={{ marginTop: 4 }}>
                  {`${selected.per} ${unitLabel(selected.unit)} = `}
                  {t('diet.kcalMacros', {
                    kcal: selected.kcal,
                    p: selected.p,
                    c: selected.c,
                    f: selected.f,
                  })}
                </Muted>
              </Card>

              <Text style={[s.label, { marginTop: 14 }]}>{t('rev.picker.portions')}</Text>
              <Row style={{ flexWrap: 'wrap' }}>
                {portionChips(selected, lastAmount).map((n) => (
                  <Chip
                    key={n}
                    label={`${n} ${unitLabel(selected.unit)}`}
                    active={parseNum(amount) === n}
                    onPress={() => setAmount(String(n))}
                  />
                ))}
              </Row>

              <View style={{ marginTop: 12 }}>
                <Field
                  label={t('diet.amountLabel', { unit: unitLabel(selected.unit) })}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                />
              </View>

              {(() => {
                const n = parseNum(amount);
                if (!n || n <= 0) return null;
                const f = toFood(selected, n);
                return (
                  <Muted style={{ marginTop: 10 }}>
                    {t('diet.picker.toAdd', {
                      line: t('diet.kcalMacros', { kcal: f.kcal, p: f.p, c: f.c, f: f.f }),
                    })}
                  </Muted>
                );
              })()}

              <Row style={{ marginTop: 18 }}>
                <Button
                  title={t('common.back')}
                  variant="ghost"
                  onPress={() => setSelected(null)}
                  style={{ flex: 1 }}
                />
                <Button title={t('diet.picker.add')} onPress={confirm} style={{ flex: 1.3 }} />
              </Row>
            </View>
          ) : quick ? (
            /* Hızlı kalori: arama yok, yalnızca kcal (ve isterse protein) */
            <KeyboardScroll style={{ marginTop: 14 }} padKeyboard={false}>
              <Text style={s.pickName}>{t('rev.picker.quickTitle')}</Text>
              <Muted style={{ marginTop: 6, lineHeight: 19 }}>{t('rev.picker.quickHint')}</Muted>
              <Row style={{ marginTop: 14 }}>
                <Field
                  label={t('rev.picker.quickKcal')}
                  value={quick.kcal}
                  onChangeText={(v) => setQuick((q) => (q ? { ...q, kcal: v } : q))}
                  keyboardType="number-pad"
                  autoFocus
                />
                <Field
                  label={t('rev.picker.quickProtein')}
                  value={quick.p}
                  onChangeText={(v) => setQuick((q) => (q ? { ...q, p: v } : q))}
                  keyboardType="decimal-pad"
                  placeholder={t('common.optional')}
                />
              </Row>
              <Row style={{ marginTop: 18 }}>
                <Button title={t('common.back')} variant="ghost" onPress={() => setQuick(null)} style={{ flex: 1 }} />
                <Button title={t('rev.picker.quickAdd')} onPress={confirmQuick} style={{ flex: 1.3 }} />
              </Row>
            </KeyboardScroll>
          ) : packaged ? (
            <PackagedSearch
              onBack={() => setPackaged(false)}
              onChoose={(food) => {
                setPackaged(false);
                // Aynı barkod daha önce kaydedildiyse ikinci kez eklenmez
                const known = food.barcode ? userFoods.find((u) => u.barcode === food.barcode) : undefined;
                if (known) {
                  open({ ...known, kind: 'free' });
                  return;
                }
                addUserFood(food);
                open({ ...food, id: 'new', createdAt: new Date().toISOString(), kind: 'free' });
              }}
            />
          ) : creating ? (
            /* Yeni besin oluşturma */
            <KeyboardScroll style={{ marginTop: 14 }} padKeyboard={false}>
              <Muted style={{ lineHeight: 19 }}>{t('diet.picker.customHint')}</Muted>

              <View style={{ marginTop: 14 }}>
                <Field
                  label={t('diet.picker.name')}
                  value={custom.name}
                  onChangeText={(v) => setCustom((c) => ({ ...c, name: v }))}
                  placeholder={t('diet.picker.namePlaceholder')}
                />
              </View>

              <Row style={{ marginTop: 12 }}>
                <Field
                  label={t('diet.picker.amount')}
                  value={custom.per}
                  onChangeText={(v) => setCustom((c) => ({ ...c, per: v }))}
                  keyboardType="decimal-pad"
                />
                <View style={{ flex: 1 }}>
                  <Text style={s.label}>{t('diet.picker.unit')}</Text>
                  <Row>
                    {(['g', 'ml', 'adet'] as const).map((u) => (
                      <Chip
                        key={u}
                        label={unitLabel(u)}
                        active={custom.unit === u}
                        onPress={() => setCustom((c) => ({ ...c, unit: u }))}
                      />
                    ))}
                  </Row>
                </View>
              </Row>

              <Row style={{ marginTop: 12 }}>
                <Field
                  label={t('diet.picker.kcal')}
                  value={custom.kcal}
                  onChangeText={(v) => setCustom((c) => ({ ...c, kcal: v }))}
                  keyboardType="decimal-pad"
                />
                <Field
                  label={t('diet.field.protein')}
                  value={custom.p}
                  onChangeText={(v) => setCustom((c) => ({ ...c, p: v }))}
                  keyboardType="decimal-pad"
                  placeholder="g"
                />
              </Row>
              <Row style={{ marginTop: 12 }}>
                <Field
                  label={t('diet.field.carbs')}
                  value={custom.c}
                  onChangeText={(v) => setCustom((c) => ({ ...c, c: v }))}
                  keyboardType="decimal-pad"
                  placeholder="g"
                />
                <Field
                  label={t('diet.field.fat')}
                  value={custom.f}
                  onChangeText={(v) => setCustom((c) => ({ ...c, f: v }))}
                  keyboardType="decimal-pad"
                  placeholder="g"
                />
              </Row>

              <Row style={{ marginTop: 18 }}>
                <Button
                  title={t('common.cancel')}
                  variant="ghost"
                  onPress={() => setCreating(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('diet.picker.saveFood')}
                  onPress={saveCustom}
                  style={{ flex: 1.3 }}
                />
              </Row>
              <View style={{ height: 24 }} />
            </KeyboardScroll>
          ) : (
            /* Liste */
            <>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('diet.picker.searchPlaceholder')}
                returnKeyType="search"
                onSubmitEditing={Keyboard.dismiss}
                placeholderTextColor={colors.textFaint}
                style={s.search}
              />

              {/* flexGrow: 0 — şerit yalnızca çipler kadar yer kaplasın; liste
                  kısaldığında boşluğu doldurup çipleri şişirmesin. */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={[s.filterBar, { marginTop: 10 }]}
                contentContainerStyle={s.filterContent}
              >
                <Chip
                  label={t('diet.picker.all')}
                  active={kind == null}
                  onPress={() => setKind(null)}
                />
                {KIND_ORDER.map((k) => (
                  <Chip
                    key={k}
                    label={KIND_LABELS[k]}
                    active={kind === k}
                    onPress={() => setKind(kind === k ? null : k)}
                  />
                ))}
              </ScrollView>

              <KeyboardScroll style={{ flex: 1, marginTop: 12 }} padKeyboard={false}>
                <Row>
                  <Button
                    title={t('rev.picker.quick')}
                    variant="soft"
                    onPress={() => setQuick({ kcal: '', p: '' })}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title={t('rev.picker.packaged')}
                    variant="soft"
                    onPress={() => setPackaged(true)}
                    style={{ flex: 1 }}
                  />
                </Row>
                <Button
                  title={`+ ${t('diet.picker.create')}`}
                  variant="ghost"
                  onPress={() => setCreating(true)}
                  style={{ marginTop: 8 }}
                />

                {/* Kendi tarifleri: dokununca bir porsiyon eklenir */}
                {kind == null && myRecipes.length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={s.group}>{t('dietData.my.title').toLocaleUpperCase(getLocale())}</Text>
                    <Card style={{ padding: 0 }}>
                      {myRecipes.map((r, i) => (
                        <Pressable
                          key={r.id}
                          onPress={() => onPick(portionFood(r))}
                          accessibilityRole="button"
                          style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={s.name}>{r.name}</Text>
                            <Muted style={{ fontSize: 12 }}>
                              {t('rev.picker.recipeMeta', { kcal: perPortion(r.items, r.portions).kcal })}
                            </Muted>
                          </View>
                          <Text style={s.plus}>+</Text>
                        </Pressable>
                      ))}
                    </Card>
                  </View>
                )}

                {/* Arama boşken: önce favoriler, sonra son kullanılanlar */}
                {!query.trim() && favorites.length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={s.group}>{t('rev.picker.favorites').toLocaleUpperCase(getLocale())}</Text>
                    <Card style={{ padding: 0 }}>
                      {favorites.map((base, i) => (
                        <Pressable
                          key={base}
                          onPress={() => openBase(base)}
                          onLongPress={() => toggleFav(base)}
                          style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
                        >
                          <Text style={s.star}>★</Text>
                          <Text style={[s.name, { flex: 1 }]}>{foodName(base)}</Text>
                          <Text style={s.plus}>+</Text>
                        </Pressable>
                      ))}
                    </Card>
                  </View>
                )}

                {!query.trim() && recents.length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={s.group}>{t('rev.picker.recent').toLocaleUpperCase(getLocale())}</Text>
                    <Card style={{ padding: 0 }}>
                      {recents
                        .filter((r) => !isFavorite(favorites, r.base))
                        .map((r, i) => (
                          <Pressable
                            key={r.base}
                            onPress={() => openBase(r.base)}
                            style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={s.name}>{foodName(r.base)}</Text>
                              <Text style={s.meta}>
                                {r.amount != null && r.unit
                                  ? t('rev.picker.lastAmount', { amount: r.amount, unit: unitLabel(r.unit) }) + ' · '
                                  : ''}
                                {Math.round(r.last.kcal)} kcal
                              </Text>
                            </View>
                            <Text style={s.plus}>+</Text>
                          </Pressable>
                        ))}
                    </Card>
                  </View>
                )}

                {mine.length > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <Text style={s.group}>{t('diet.picker.mine')}</Text>
                    <Card style={{ padding: 0 }}>
                      {mine.map((f, i) => (
                        <Pressable
                          key={f.id}
                          onPress={() => open(f)}
                          onLongPress={() => isUser(f) && confirmRemoveMine(f)}
                          style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={s.name}>{foodName(f.name)}</Text>
                            <Text style={s.meta}>
                              {f.per} {unitLabel(f.unit)} · {f.kcal} kcal · {f.p} g P
                            </Text>
                          </View>
                          <Text style={s.plus}>+</Text>
                        </Pressable>
                      ))}
                    </Card>
                    <Muted style={{ marginTop: 6, fontSize: 11 }}>
                      {t('diet.picker.longPress')}
                    </Muted>
                  </View>
                )}

                {grouped.map((g) => (
                  <View key={g.kind} style={{ marginTop: 16 }}>
                    <Text style={s.group}>{KIND_LABELS[g.kind].toLocaleUpperCase(getLocale())}</Text>
                    <Card style={{ padding: 0 }}>
                      {g.items.map((f, i) => (
                        <Pressable
                          key={f.id}
                          onPress={() => open(f)}
                          style={({ pressed }) => [s.row, i > 0 && s.sep, pressed && { opacity: 0.6 }]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={s.name}>{foodName(f.name)}</Text>
                            <Text style={s.meta}>
                              {f.per} {unitLabel(f.unit)} · {f.kcal} kcal · {f.p} g P
                              {' · ' + PREP_LABELS[f.prep]}
                            </Text>
                          </View>
                          <Text style={s.plus}>+</Text>
                        </Pressable>
                      ))}
                    </Card>
                  </View>
                ))}

                {grouped.length === 0 && mine.length === 0 && (
                  <Muted style={{ paddingVertical: 24, textAlign: 'center' }}>
                    {t('diet.picker.noResults', { create: t('diet.picker.create') })}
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
  title: { color: colors.text, fontSize: 18, fontWeight: '800' },
  close: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  filterBar: { flexGrow: 0, flexShrink: 0 },
  filterContent: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 16 },
  pickName: { color: colors.text, fontSize: 17, fontWeight: '800' },
  label: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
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
  group: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11 },
  sep: { borderTopWidth: 1, borderTopColor: colors.border },
  name: { color: colors.text, fontSize: 14.5, fontWeight: '600' },
  meta: { color: colors.textFaint, fontSize: 11.5, marginTop: 2 },
  plus: { color: colors.accent, fontSize: 22, fontWeight: '800' },
  star: { color: colors.accent, fontSize: 20, fontWeight: '800' },
}));
