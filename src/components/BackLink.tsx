import React from 'react';
import { Pressable, Text } from 'react-native';
import { t } from '../i18n';
import { colors } from '../themeContext';

/** Geri bağlantısı. Etiket nereye dönüldüğünü söyler; varsayılanı menü. */
export default function BackLink({ onPress, label }: { onPress: () => void; label?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10}>
      <Text style={{ color: colors.accent, fontSize: 15, fontWeight: '700' }}>‹ {label ?? t('app.tab.menu')}</Text>
    </Pressable>
  );
}
