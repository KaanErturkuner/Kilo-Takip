import React, { useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import BackLink from '../components/BackLink';
import Screen from '../components/Screen';
import {
  AnimatedBar,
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

import { shoppingAmountLabel, shoppingCategoryLabel, shoppingNoteLabel } from '../dietGen';
import { foodName } from '../foods';
import { t } from '../i18n';
import { useStore } from '../store';
import { alpha, radius } from '../theme';
import { colors, themedStyles } from '../themeContext';

/* ------------------------------------------------------------------ */
/* Yerel çizimler                                                      */
/* ------------------------------------------------------------------ */

/** Icons.tsx ile aynı çizgisel dil: yalnızca kontur, yuvarlak uç ve köşe. */
const line = (color: string, w = 1.9) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

type GlyphProps = { color: string; size?: number };

/** Et & tavuk: tavuk budu. */
function GlyphMeat({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M11.4 15.2a5.4 5.4 0 1 1 7.4-7.4 5.4 5.4 0 0 1-7.4 7.4z" {...line(color)} />
      <Path d="M11.2 15.4l-4.4 4.4" {...line(color)} />
      <Circle cx="5.3" cy="19" r="1.7" {...line(color, 1.6)} />
      <Circle cx="7" cy="20.7" r="1.7" {...line(color, 1.6)} />
    </Svg>
  );
}

/** Süt & yumurta: süt kutusu. */
function GlyphDairy({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7.6 9.6h8.8v10.2a1.7 1.7 0 0 1-1.7 1.7H9.3a1.7 1.7 0 0 1-1.7-1.7z" {...line(color)} />
      <Path d="M7.6 9.6L9.8 3.8h4.4l2.2 5.8" {...line(color)} />
      <Path d="M9.8 3.8h4.4" {...line(color, 1.6)} />
      <Path d="M9.6 14.2h4.8" {...line(color, 1.6)} />
    </Svg>
  );
}

/** Tahıl & baklagil: buğday başağı. */
function GlyphGrain({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 20.8V6" {...line(color)} />
      <Path d="M12 11.6c-2.3 0-3.5-1.4-3.5-3.4 2.3 0 3.5 1.4 3.5 3.4z" {...line(color, 1.7)} />
      <Path d="M12 11.6c2.3 0 3.5-1.4 3.5-3.4-2.3 0-3.5 1.4-3.5 3.4z" {...line(color, 1.7)} />
      <Path d="M12 16.4c-2.3 0-3.5-1.4-3.5-3.4 2.3 0 3.5 1.4 3.5 3.4z" {...line(color, 1.7)} />
      <Path d="M12 16.4c2.3 0 3.5-1.4 3.5-3.4-2.3 0-3.5 1.4-3.5 3.4z" {...line(color, 1.7)} />
    </Svg>
  );
}

/** Meyve: elma. */
function GlyphFruit({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 8.4c-1-1-2.1-1.5-3.3-1.5C6.6 6.9 5 8.8 5 11.5c0 3.8 3.1 8 5.5 8 .6 0 1-.2 1.5-.4.5.2.9.4 1.5.4 2.4 0 5.5-4.2 5.5-8 0-2.7-1.6-4.6-3.7-4.6-1.2 0-2.3.5-3.3 1.5z"
        {...line(color)}
      />
      <Path d="M12 8.4V5.4M12 5.4c1.5 0 2.6-.9 2.9-2.2-1.6-.2-2.7.6-2.9 2.2z" {...line(color, 1.6)} />
    </Svg>
  );
}

/** Sebze: yaprak. */
function GlyphVeg({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M19.4 4.2C10.8 4.2 5.4 9.4 5.4 15.6c0 1.2.2 2.2.6 3.1 6.6-.4 13.4-5.4 13.4-14.5z"
        {...line(color)}
      />
      <Path d="M4.6 20.2C7.6 15 12 10.6 17.4 7.4" {...line(color, 1.6)} />
    </Svg>
  );
}

/** Yağ & kuruyemiş: çekirdekli damla. */
function GlyphOil({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3.6c3.1 3.5 5.3 6.1 5.3 8.8a5.3 5.3 0 0 1-10.6 0c0-2.7 2.2-5.3 5.3-8.8z"
        {...line(color)}
      />
      <Circle cx="12" cy="13" r="2.1" {...line(color, 1.6)} />
    </Svg>
  );
}

/** İçecek: pipetli bardak. */
function GlyphDrink({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7.6 6.8h8.8l-1.2 13.2a2 2 0 0 1-2 1.8h-2.4a2 2 0 0 1-2-1.8z" {...line(color)} />
      <Path d="M13.4 6.8l3.4-3.8" {...line(color, 1.7)} />
      <Path d="M8 11.8h8" {...line(color, 1.6)} />
    </Svg>
  );
}

/** Diğer: alışveriş poşeti. */
function GlyphOther({ color, size = 22 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5.6 8h12.8l-1.1 11.7a2 2 0 0 1-2 1.8H8.7a2 2 0 0 1-2-1.8z" {...line(color)} />
      <Path d="M9.4 8V6.2a2.6 2.6 0 0 1 5.2 0V8" {...line(color, 1.7)} />
    </Svg>
  );
}

/** "Alındı" onayı — kutunun içindeki çizik. */
function GlyphTick({ color, size = 14 }: GlyphProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5.5 12.6l4.4 4.4 8.6-10" {...line(color, 3)} />
    </Svg>
  );
}

/**
 * Kategori adından işaretini seçer. Kategori adları iki yerden gelebiliyor
 * (hazır liste ve menüden üretilen liste) ve yazımları birebir aynı değil,
 * o yüzden anahtar kelimeye bakılıyor.
 */
function categoryGlyph(category: string): (p: GlyphProps) => React.JSX.Element {
  const c = category.toLocaleLowerCase('tr-TR');
  // Sıra önemli: "Et" kısa bir kelime, daha belirgin anahtarlar önce bakılıyor
  if (c.includes('süt') || c.includes('yumurta') || c.includes('peynir')) return GlyphDairy;
  if (c.includes('tahıl') || c.includes('baklagil') || c.includes('karbonhidrat')) return GlyphGrain;
  if (c.includes('meyve')) return GlyphFruit;
  if (c.includes('sebze') || c.includes('yeşillik')) return GlyphVeg;
  if (c.includes('yağ') || c.includes('kuruyemiş')) return GlyphOil;
  if (c.includes('içecek')) return GlyphDrink;
  if (c.includes('tavuk') || c.includes('protein') || c.includes('balık')) return GlyphMeat;
  if (c.includes('et')) return GlyphMeat;
  return GlyphOther;
}

/**
 * Alışveriş listesi. Her kategori kendi kutucuğunda durur; kutucuğun
 * başlığı kategorinin işaretini ve kaçının alındığını söyler, altındaki
 * çubuk aynı oranı çizer, yanındaki düğme kategorinin tamamını tek
 * dokunuşta işaretler (önce kalem kalem dokunmak gerekiyordu). Satır
 * aralarındaki çizgiler kalktı: alınan kalem kendi zemin tonuyla, üstü
 * çizili yazısıyla ve kutusundaki onay çizimiyle ayrışıyor.
 */
export default function ShoppingScreen({ back }: { back: () => void }) {
  const {
    shoppingChecked,
    shoppingExtra: extra,
    toggleShopping,
    addShoppingExtra,
    removeShoppingExtra,
    clearShopping,
    plan,
  } = useStore();
  const SHOPPING = plan?.shopping ?? [];
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');

  const add = () => {
    if (!newName.trim()) return;
    addShoppingExtra(newName, newAmount);
    setNewName('');
    setNewAmount('');
    Keyboard.dismiss();
  };

  const total = SHOPPING.reduce((t, c) => t + c.items.length, 0) + extra.length;
  const remaining = Math.max(0, total - shoppingChecked.length);
  const doneRatio = total > 0 ? shoppingChecked.length / total : 0;

  /**
   * Kategorinin tamamını tek dokunuşta işaretler; hepsi işaretliyse
   * işaretleri kaldırır. `toggleShopping` tek tek çalıştığı için
   * yalnızca durumu değişmesi gereken kalemler için çağrılıyor.
   */
  const toggleAll = (ids: string[], allOn: boolean) => {
    for (const id of ids) {
      if (allOn || !shoppingChecked.includes(id)) toggleShopping(id);
    }
  };

  /** Listedeki tek kalem — kategori ve kendi eklediklerinde aynı görünür. */
  const itemRow = ({
    id,
    name,
    amount,
    note,
    onRemove,
  }: {
    id: string;
    name: string;
    amount?: string;
    note?: string;
    onRemove?: () => void;
  }) => {
    const on = shoppingChecked.includes(id);
    return (
      <Pressable
        key={id}
        onPress={() => toggleShopping(id)}
        onLongPress={onRemove}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: on }}
        accessibilityLabel={`${name}${amount ? `, ${amount}` : ''}, ${
          on ? t('dietData.shopping.checked') : t('dietData.shopping.unchecked')
        }`}
        accessibilityHint={on ? t('dietData.shopping.hintUncheck') : t('dietData.shopping.hintCheck')}
        style={({ pressed }) => [s.item, on && s.itemOn, pressed && { opacity: 0.7 }]}
      >
        {/* Alındı durumu şekille: dolu kutu + onay çizimi ↔ kesik çizgili boş kutu */}
        <View
          style={[
            s.box,
            on
              ? { backgroundColor: colors.good, borderColor: colors.good, borderStyle: 'solid' }
              : null,
          ]}
        >
          {on ? <GlyphTick color={colors.onAccent} size={14} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.name, on && s.done]}>{name}</Text>
          {note ? <Text style={s.note}>{note}</Text> : null}
        </View>
        {amount ? <Text style={s.amount}>{amount}</Text> : null}
        {onRemove ? (
          <Pressable
            onPress={onRemove}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('dietData.shopping.removeItem', { name })}
          >
            <Text style={s.remove}>✕</Text>
          </Pressable>
        ) : null}
      </Pressable>
    );
  };

  return (
    <Screen
      title={t('dietData.shopping.title')}
      subtitle={t('dietData.shopping.boughtOf', { done: shoppingChecked.length, total })}
      right={<BackLink onPress={back} />}
    >
      {/* Üstte durum: sayı ve o sayıyla ilgili iş (sıfırlama) aynı kutucukta */}
      <Mosaic style={{ marginTop: 12 }}>
        <MosaicTile
          span="wide"
          tone="accent"
          action={
            <TileAction
              title={t('dietData.shopping.reset')}
              tone="quiet"
              onPress={clearShopping}
              accessibilityLabel={t('dietData.shopping.resetA11y')}
              style={{ marginTop: 6 }}
            />
          }
        >
          <View style={s.sumRow}>
            <View style={s.sumIcon}>
              <GlyphOther color={colors.accent} size={26} />
            </View>
            <View style={{ flex: 1, gap: 7 }}>
              <TileLabel>{t('dietData.shopping.bought')}</TileLabel>
              <TileValue unit={`/ ${total}`}>{shoppingChecked.length}</TileValue>
              {/* Listenin ne kadarının bittiği çubukla da okunur */}
              <ProgressBar ratio={doneRatio} color={colors.good} />
            </View>
          </View>
        </MosaicTile>
        <MosaicTile span="narrow" tone="quiet">
          <View style={s.sumIcon}>
            <GlyphGrain color={colors.textDim} size={24} />
          </View>
          <TileLabel>{t('dietData.shopping.remaining')}</TileLabel>
          <TileValue unit={t('dietData.shopping.pieces')}>{remaining}</TileValue>
          <TileHint>{t('dietData.shopping.rawWeight')}</TileHint>
        </MosaicTile>
      </Mosaic>

      <Muted style={{ marginTop: 14 }}>{t('dietData.shopping.rawNote')}</Muted>

      {/* Kategoriler — her biri kendi kutucuğunda, bölünme aynen korunuyor */}
      <Mosaic style={{ marginTop: 14 }}>
        {SHOPPING.map((c) => {
          // Kimlik saklanan Türkçe raf ve besin adıyla kurulur (işaretler buna
          // bağlı); yalnızca gösterilen metin çevrilir.
          const ids = c.items.map((it) => `${c.category}|${it.name}`);
          const catLabel = shoppingCategoryLabel(c.category);
          const doneCount = ids.filter((id) => shoppingChecked.includes(id)).length;
          const allOn = ids.length > 0 && doneCount === ids.length;
          const Glyph = categoryGlyph(c.category);
          return (
            <MosaicTile key={c.category} span="full" style={s.listTile}>
              <View style={s.catHead}>
                {/* Kategorinin işareti: et, sebze, meyve, süt… ayrı çizimler */}
                <View style={[s.catIcon, allOn && { backgroundColor: alpha(colors.good, 0.18) }]}>
                  <Glyph color={allOn ? colors.good : colors.accent} size={23} />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <TileLabel>{catLabel}</TileLabel>
                  <TileHint>
                    {t('dietData.shopping.boughtOf', { done: doneCount, total: ids.length })}
                  </TileHint>
                  <ProgressBar
                    ratio={ids.length > 0 ? doneCount / ids.length : 0}
                    color={allOn ? colors.good : colors.accent}
                  />
                </View>
                <TileAction
                  title={allOn ? t('dietData.shopping.uncheckAll') : t('dietData.shopping.checkAll')}
                  tone={allOn ? 'quiet' : 'accent'}
                  onPress={() => toggleAll(ids, allOn)}
                  accessibilityLabel={
                    allOn
                      ? t('dietData.shopping.uncheckAllA11y', { category: catLabel })
                      : t('dietData.shopping.checkAllA11y', { category: catLabel })
                  }
                />
              </View>
              {c.items.map((it) =>
                itemRow({
                  id: `${c.category}|${it.name}`,
                  name: foodName(it.name),
                  amount: it.amount ? shoppingAmountLabel(it.amount) : it.amount,
                  note: it.note ? shoppingNoteLabel(it.note) : it.note,
                })
              )}
            </MosaicTile>
          );
        })}

        {/* Kendi eklenenler — ekleme alanı da listenin içinde */}
        <MosaicTile span="full" style={s.listTile}>
          <View style={s.catHead}>
            <View style={s.catIcon}>
              <GlyphOther color={colors.accent} size={23} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <TileLabel>{t('dietData.shopping.ownTitle')}</TileLabel>
              <TileHint>
                {extra.length === 0
                  ? t('dietData.shopping.ownEmpty')
                  : t('dietData.shopping.ownCount', { n: extra.length })}
              </TileHint>
            </View>
          </View>

          {extra.length === 0 ? (
            <Muted style={{ paddingHorizontal: 2, paddingBottom: 6 }}>
              {t('dietData.shopping.ownHint')}
            </Muted>
          ) : (
            extra.map((it) =>
              itemRow({
                id: `extra|${it.id}`,
                name: it.name,
                amount: it.amount,
                onRemove: () => removeShoppingExtra(it.id),
              })
            )
          )}

          <Row style={{ marginTop: 12 }}>
            <Field
              value={newName}
              onChangeText={setNewName}
              placeholder={t('dietData.shopping.itemPh')}
              returnKeyType="done"
              onSubmitEditing={add}
            />
            <View style={{ width: 86 }}>
              <Field value={newAmount} onChangeText={setNewAmount} placeholder={t('dietData.shopping.amountPh')} />
            </View>
            <Button title={t('dietData.shopping.add')} onPress={add} />
          </Row>
        </MosaicTile>
      </Mosaic>

      {/* İşaretlerin sözlüğü: çizimi okuyamayan için yazılı karşılığı */}
      <View style={s.legend}>
        <View style={s.legendItem}>
          <View style={[s.box, { backgroundColor: colors.good, borderColor: colors.good, borderStyle: 'solid' }]}>
            <GlyphTick color={colors.onAccent} size={14} />
          </View>
          <Text style={s.legendText}>{t('dietData.shopping.checked')}</Text>
        </View>
        <View style={s.legendItem}>
          <View style={s.box} />
          <Text style={s.legendText}>{t('dietData.shopping.unchecked')}</Text>
        </View>
      </View>

      <Muted style={{ marginTop: 12, textAlign: 'center' }}>{t('dietData.shopping.longPress')}</Muted>
    </Screen>
  );
}

/**
 * Oranı çizen ince çubuk — sayının şekle dönmüş hâli. Kalem ya da
 * kategori işaretlendiğinde genişlik zıplamak yerine akar.
 */
function ProgressBar({ ratio, color }: { ratio: number; color: string }) {
  return (
    <AnimatedBar
      pct={Math.max(0, Math.min(1, ratio)) * 100}
      color={color}
      height={6}
      track={colors.scheme === 'dark' ? colors.bgElevated : colors.cardAlt}
    />
  );
}

const s = themedStyles((colors) => ({
  // Uzun liste sıkışık duruyordu: kalemler arasındaki pay büyüdü
  listTile: { gap: 6, paddingVertical: 16 },
  catHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  catIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  sumIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
  },
  // Alınan kalem renkle değil, hem zeminle hem üstü çizili yazıyla ayrışır
  itemOn: { backgroundColor: alpha(colors.good, 0.1) },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.border,
    // Boş kutu kesik çizgili: dolu kutudan renge bakmadan ayrılır
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: colors.text, fontSize: 14.5, fontWeight: '600' },
  done: { color: colors.textFaint, textDecorationLine: 'line-through' },
  note: { color: colors.textFaint, fontSize: 11.5, marginTop: 2 },
  amount: { color: colors.accent, fontSize: 12, fontWeight: '700', maxWidth: 120, textAlign: 'right' },
  remove: { color: colors.textFaint, fontSize: 14, paddingHorizontal: 4 },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 20,
    marginTop: 18,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: alpha(colors.border, colors.scheme === 'dark' ? 0.35 : 0.5),
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendText: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
}));
