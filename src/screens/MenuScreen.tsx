import React from 'react';
import { View } from 'react-native';
import { IconAlert, IconBell, IconCart, IconFolder, IconScale, IconSettings, IconSparkle, IconStar } from '../components/Icons';
import Screen from '../components/Screen';
import { Mosaic, MosaicTile, TileHint, TileLabel, TileSpan } from '../components/ui';
import { t } from '../i18n';
import { colors, themedStyles } from '../themeContext';

/**
 * Menü ekranı: arşiv ve ayar ekranlarına açılan kutucuklar. Diyet bir
 * öğün önerisi değil, kişinin kendi kaydettiği öğünlerle çalışır; bu yüzden
 * burada haftalık menü kurma yok.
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
  { key: 'feedback', Icon: IconAlert, labelKey: 'rev.fb.menu', hintKey: 'rev.fb.menuHint', span: 'full' },
];

export default function MenuScreen({ goTo }: { goTo: (k: string) => void }) {
  return (
    <Screen title={t('app.menu.title')} subtitle={t('app.menu.subtitle')}>
      <Mosaic style={{ marginTop: 14 }}>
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
  );
}

const s = themedStyles((colors) => ({
  iconWrap: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    marginBottom: 4,
  },
  menuTile: { minHeight: 136, paddingVertical: 18 },
}));
