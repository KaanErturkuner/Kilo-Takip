import React, { useMemo, useState } from 'react';
import { Alert, Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { unitLabel } from '../dietLog';
import { foodName } from '../foods';
import { getLocale, t } from '../i18n';
import { useKeyboardPad } from '../keyboard';
import {
  FoodDef,
  FoodKind,
  KIND_LABELS,
  KIND_ORDER,
  PREP_LABELS,
  searchFoods,
  Slot,
} from '../foods';
import { useStore } from '../store';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Food, UserFood } from '../types';
import { parseNum } from '../utils';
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
  };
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

/**
 * Besin seçici. Hazır havuz ve kullanıcının kendi eklediği besinler bir
 * arada listelenir; miktar girilince öğün satırına dönüşür. Havuzda
 * olmayan bir yemek "Yeni besin" ile değerleriyle birlikte eklenebilir.
 */
export default function FoodPicker({
  visible,
  slot,
  onPick,
  onClose,
}: {
  visible: boolean;
  /** Verilirse yalnızca o öğüne uygun besinler listelenir. */
  slot?: Slot;
  onPick: (food: Food) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const pad = useKeyboardPad(insets.bottom + 12);
  const { userFoods, addUserFood, removeUserFood } = useStore();

  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<FoodKind | null>(null);
  const [selected, setSelected] = useState<Source | null>(null);
  const [amount, setAmount] = useState('');
  const [creating, setCreating] = useState(false);
  const [custom, setCustom] = useState<CustomDraft>(emptyCustom);

  const results = useMemo(() => searchFoods(query, kind ?? undefined, slot), [query, kind, slot]);

  // Not: besin adları (f.name) şimdilik havuzdaki Türkçe adla gösteriliyor;
  // dietData alanının besin adı çeviri fonksiyonuna bağlanacak.
  const mine = useMemo<Source[]>(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return userFoods
      .filter((f) => !q || f.name.toLocaleLowerCase('tr-TR').includes(q) || foodName(f.name).toLocaleLowerCase(getLocale()).includes(q))
      .map((f) => ({ ...f, kind: 'free' as const }));
  }, [userFoods, query]);

  const grouped = useMemo(() => {
    const map = new Map<FoodKind, FoodDef[]>();
    for (const f of results) {
      if (!map.has(f.kind)) map.set(f.kind, []);
      map.get(f.kind)!.push(f);
    }
    return KIND_ORDER.filter((k) => map.has(k)).map((k) => ({ kind: k, items: map.get(k)! }));
  }, [results]);

  const open = (src: Source) => {
    setSelected(src);
    // Hazır besinlerde makul bir alt porsiyon var; kendi besinlerinde yok
    const suggested = 'min' in src && src.min ? src.min : src.per;
    setAmount(String(suggested));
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
                <Text style={s.pickName}>{foodName(selected.name)}</Text>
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

              <View style={{ marginTop: 14 }}>
                <Field
                  label={t('diet.amountLabel', { unit: unitLabel(selected.unit) })}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  autoFocus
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
                <Button
                  title={`+ ${t('diet.picker.create')}`}
                  variant="soft"
                  onPress={() => setCreating(true)}
                />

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
}));
