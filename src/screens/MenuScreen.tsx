import React, { useState } from 'react';
import { Modal, View } from 'react-native';
import { ArtSalad } from '../components/Art';
import { IconBell, IconCart, IconCycle, IconFolder, IconScale, IconSettings, IconSparkle, IconStar } from '../components/Icons';
import Screen from '../components/Screen';
import {
  Mosaic,
  MosaicTile,
  TileAction,
  TileHint,
  TileLabel,
  TileSpan,
} from '../components/ui';
import { t } from '../i18n';
import { useStore } from '../store';
import { colors, themedStyles } from '../themeContext';
import DietSetupScreen from './DietSetupScreen';
import MenuEditorScreen from './MenuEditorScreen';

/**
 * Menü ekranı: menüyü kurma/düzenleme çağrıları ve arşiv ekranlarına açılan
 * kutucuklar. Haftanın günleri ve kalorileri burada gösterilmiyor — gün gün
 * menü Diyet ekranının işi, burada iki kez yazmanın anlamı yok.
 *
 * Ekran kısa olduğu için kutucuklar seyrek duruyor: simgeler büyük, aralar
 * geniş. Yazı yığını yok, her girişin kendi işareti var.
 */
const ITEMS: { key: string; Icon: typeof IconFolder; labelKey: string; hintKey: string; span: TileSpan }[] = [
  {
    key: 'dataHub',
    Icon: IconFolder,
    labelKey: 'app.menu.dataHub',
    hintKey: 'app.menu.dataHubHint',
    span: 'wide',
  },
  { key: 'shopping', Icon: IconCart, labelKey: 'app.menu.shopping', hintKey: 'app.menu.shoppingHint', span: 'narrow' },
  { key: 'recipes', Icon: IconStar, labelKey: 'app.menu.recipes', hintKey: 'app.menu.recipesHint', span: 'narrow' },
  { key: 'foodPhoto', Icon: IconScale, labelKey: 'app.menu.foodPhoto', hintKey: 'app.menu.foodPhotoHint', span: 'narrow' },
  { key: 'achievements', Icon: IconSparkle, labelKey: 'app.menu.achievements', hintKey: 'app.menu.achievementsHint', span: 'narrow' },
  {
    key: 'notifications',
    Icon: IconBell,
    labelKey: 'app.menu.notifications',
    hintKey: 'app.menu.notificationsHint',
    span: 'half',
  },
  { key: 'settings', Icon: IconSettings, labelKey: 'app.menu.settings', hintKey: 'app.menu.settingsHint', span: 'half' },
];

export default function MenuScreen({ goTo }: { goTo: (k: string) => void }) {
  const { plan, setPlan } = useStore();
  const [setupOpen, setSetupOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  const hasMenu = (plan?.weekMenu?.length ?? 0) > 0;
  const dayCount = plan?.weekMenu?.length ?? 0;

  return (
    <>
      <Modal visible={setupOpen} animationType="slide">
        <DietSetupScreen onClose={() => setSetupOpen(false)} />
      </Modal>
      <Modal visible={editorOpen} animationType="slide">
        <MenuEditorScreen
          initial={plan?.weekMenu ?? []}
          targets={plan?.targets}
          onSave={(weekMenu) => {
            if (plan) setPlan({ ...plan, weekMenu });
            setEditorOpen(false);
          }}
          onClose={() => setEditorOpen(false)}
        />
      </Modal>

      <Screen title={t('app.menu.title')} subtitle={t('app.menu.subtitle')}>
        <Mosaic style={{ marginTop: 14 }}>
          {hasMenu ? (
            <>
              <MosaicTile
                span="wide"
                onPress={() => setEditorOpen(true)}
                accessibilityLabel={t('app.menu.editA11y', { n: dayCount })}
                accessibilityHint={t('app.menu.editHint')}
              >
                {/* Kasede salata: ekranın ne hakkında olduğunu yazıdan önce söyler */}
                <View style={s.heroRow}>
                  <ArtSalad size={62} />
                  <View style={s.heroText}>
                    <TileLabel>{t('app.menu.edit')}</TileLabel>
                    <TileHint>{t('app.menu.editSub', { n: dayCount })}</TileHint>
                  </View>
                </View>
              </MosaicTile>
              <MosaicTile
                span="narrow"
                tone="quiet"
                onPress={() => setSetupOpen(true)}
                accessibilityLabel={t('app.menu.rebuildA11y')}
                accessibilityHint={t('app.menu.rebuildHint')}
              >
                <View style={s.iconWrap}>
                  <IconCycle color={colors.accent} size={26} />
                </View>
                <TileLabel>{t('app.menu.rebuild')}</TileLabel>
                <TileHint>{t('app.menu.rebuildSub')}</TileHint>
              </MosaicTile>
            </>
          ) : (
            <MosaicTile
              span="full"
              tone="accent"
              action={
                <TileAction
                  title={t('app.menu.create')}
                  onPress={() => setSetupOpen(true)}
                  accessibilityLabel={t('app.menu.createA11y')}
                  style={{ marginTop: 6 }}
                />
              }
            >
              <View style={s.heroRow}>
                <ArtSalad size={66} />
                <View style={s.heroText}>
                  <TileLabel>{t('app.menu.weekly')}</TileLabel>
                  <TileHint>{t('app.menu.weeklySub')}</TileHint>
                </View>
              </View>
            </MosaicTile>
          )}
        </Mosaic>

        {/* Arşiv ve ayar ekranları — her girişin simgesi kutucuğun yarısı kadar */}
        <Mosaic style={{ marginTop: 22 }}>
          {ITEMS.map((it) => (
            <MosaicTile
              key={it.key}
              span={it.span}
              onPress={() => goTo(it.key)}
              accessibilityLabel={t(it.labelKey)}
              accessibilityHint={t(it.hintKey)}
              style={s.menuTile}
            >
              <View style={s.iconWrap}>
                <it.Icon color={colors.accent} size={26} />
              </View>
              <TileLabel>{t(it.labelKey)}</TileLabel>
              <TileHint>{t(it.hintKey)}</TileHint>
            </MosaicTile>
          ))}
        </Mosaic>
      </Screen>
    </>
  );
}

const s = themedStyles((colors) => ({
  // Simge kabı büyüdü: 38 → 50, içindeki çizim 21 → 26
  iconWrap: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    marginBottom: 4,
  },
  // Kısa ekran: kutucuklar daha yüksek dursun, nefes payı artsın
  menuTile: { minHeight: 136, paddingVertical: 18 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroText: { flex: 1, gap: 8 },
}));
