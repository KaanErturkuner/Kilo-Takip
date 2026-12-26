import React from 'react';
import { Text, View } from 'react-native';
import { reportError } from '../errorReport';
import { t } from '../i18n';
import { colors, themedStyles } from '../themeContext';
import { Button } from './ui';

/** Ekran çizilirken hata çıkarsa boş ekran yerine açıklama ve yeniden deneme gösterir. */
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    reportError(error, 'render');
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <View style={[s.root, { backgroundColor: colors.bg }]}>
        <Text style={s.title}>{t('rev.crash.title')}</Text>
        <Text style={s.body}>{t('rev.crash.body')}</Text>
        <Button title={t('rev.crash.retry')} onPress={() => this.setState({ failed: false })} style={{ marginTop: 18 }} />
      </View>
    );
  }
}

const s = themedStyles((colors) => ({
  root: { flex: 1, justifyContent: 'center', padding: 28 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  body: { color: colors.textDim, fontSize: 14, lineHeight: 21, marginTop: 8 },
}));
