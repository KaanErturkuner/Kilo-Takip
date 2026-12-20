import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import BackLink from '../components/BackLink';
import Screen from '../components/Screen';
import { Button, Field, Mosaic, MosaicTile, Muted, SectionTitle, TileHint } from '../components/ui';
import { t } from '../i18n';
import { recipeShoppingLines, RecipeLine } from '../shoppingList';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { ShoppingExtra } from '../types';

/**
 * Alışveriş listesi: kişinin kendi tarifleri ve elle eklediği maddeler.
 * Hazır menüden üretilmez; liste boşsa kişi kendi tariflerini ya da
 * maddelerini ekler.
 */
export default function ShoppingScreen({ back }: { back: () => void }) {
  const {
    recipes,
    shoppingChecked,
    shoppingExtra: extra,
    toggleShopping,
    addShoppingExtra,
    removeShoppingExtra,
    clearShopping,
  } = useStore();
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');

  const lines = useMemo(() => recipeShoppingLines(recipes), [recipes]);
  const checked = useMemo(() => new Set(shoppingChecked), [shoppingChecked]);
  const total = lines.length + extra.length;
  const bought = lines.filter((l) => checked.has(l.id)).length + extra.filter((x) => checked.has(x.id)).length;

  const add = () => {
    if (!newName.trim()) return;
    addShoppingExtra(newName, newAmount);
    setNewName('');
    setNewAmount('');
    Keyboard.dismiss();
  };

  return (
    <Screen
      title={t('dietData.shopping.title')}
      subtitle={total ? t('dietData.shopping.boughtOf', { done: bought, total }) : undefined}
      right={<BackLink onPress={back} />}
    >
      {recipes.length > 0 ? (
        <>
          <SectionTitle>{t('dietData.my.title')}</SectionTitle>
          <Mosaic>
            <MosaicTile span="full" tone="quiet">
              {lines.length === 0 ? <Muted>{t('dietData.my.newHint')}</Muted> : null}
              {lines.map((l) => (
                <LineRow
                  key={l.id}
                  line={l}
                  done={checked.has(l.id)}
                  onToggle={() => toggleShopping(l.id)}
                />
              ))}
            </MosaicTile>
          </Mosaic>
        </>
      ) : null}

      <SectionTitle>{t('dietData.shopping.ownTitle')}</SectionTitle>
      <Mosaic>
        <MosaicTile span="full" tone="quiet">
          <TileHint>{t('dietData.shopping.ownHint')}</TileHint>
          {extra.length === 0 ? <Muted>{t('dietData.shopping.ownEmpty')}</Muted> : null}
          {extra.map((x) => (
            <ExtraRow
              key={x.id}
              item={x}
              done={checked.has(x.id)}
              onToggle={() => toggleShopping(x.id)}
              onRemove={() => removeShoppingExtra(x.id)}
            />
          ))}
          <Field
            label={t('dietData.shopping.itemPh')}
            value={newName}
            onChangeText={setNewName}
            returnKeyType="next"
          />
          <Field
            label={t('dietData.shopping.amountPh')}
            value={newAmount}
            onChangeText={setNewAmount}
            returnKeyType="done"
            onSubmitEditing={add}
          />
          <Button title={t('dietData.shopping.add')} variant="soft" onPress={add} disabled={!newName.trim()} />
        </MosaicTile>
      </Mosaic>

      {bought > 0 ? (
        <Button title={t('dietData.shopping.reset')} variant="ghost" onPress={clearShopping} style={{ marginTop: 14 }} />
      ) : null}
    </Screen>
  );
}

function LineRow({ line, done, onToggle }: { line: RecipeLine; done: boolean; onToggle: () => void }) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      style={({ pressed }) => [s.row, pressed && { opacity: 0.7 }]}
    >
      <View style={[s.box, done && s.boxOn]} />
      <View style={{ flex: 1 }}>
        <Text style={[s.name, done && s.nameDone]}>
          {line.name}
          {line.amount ? ` · ${line.amount}` : ''}
        </Text>
        <Muted style={{ fontSize: 11.5 }}>{line.sources.join(', ')}</Muted>
      </View>
    </Pressable>
  );
}

function ExtraRow({
  item,
  done,
  onToggle,
  onRemove,
}: {
  item: ShoppingExtra;
  done: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={s.row}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <View style={[s.box, done && s.boxOn]} />
        <Text style={[s.name, done && s.nameDone]}>
          {item.name}
          {item.amount ? ` · ${item.amount}` : ''}
        </Text>
      </Pressable>
      <Pressable
        onPress={onRemove}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={t('dietData.shopping.removeItem', { name: item.name })}
      >
        <Text style={s.remove}>✕</Text>
      </Pressable>
    </View>
  );
}

const s = themedStyles((colors) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  box: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  name: { flex: 1, color: colors.text, fontSize: 14.5, fontWeight: '600' },
  nameDone: { color: colors.textFaint, textDecorationLine: 'line-through' },
  remove: { color: colors.textDim, fontSize: 16, paddingHorizontal: 4 },
}));
