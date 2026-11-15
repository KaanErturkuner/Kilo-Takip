import { Alert } from 'react-native';
import { t } from './i18n';

/**
 * Yapay zekâ sağlayıcısına (Anthropic) veri göndermeden önce açık rıza kapısı.
 * Rıza yoksa sorulur; "Kabul ediyorum" seçilirse `grant` çağrılır ve gönderim
 * devam eder, "Kabul etmiyorum" seçilirse hiçbir veri gönderilmez.
 */
export function ensureAiConsent(granted: boolean | undefined, grant: () => void): Promise<boolean> {
  if (granted) return Promise.resolve(true);
  return new Promise((resolve) => {
    Alert.alert(
      t('aiConsent.title'),
      t('aiConsent.body'),
      [
        { text: t('aiConsent.no'), style: 'cancel', onPress: () => resolve(false) },
        {
          text: t('aiConsent.ok'),
          onPress: () => {
            grant();
            resolve(true);
          },
        },
      ],
      { cancelable: false }
    );
  });
}
