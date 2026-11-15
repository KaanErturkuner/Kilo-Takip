import type { Bundle } from '..';

/**
 * Yapay zekâ açık rızası. Anahtarlar `aiConsent.` ile başlar.
 * Metin taslaktır: hukuk incelemesi ve çeviri onayından sonra güncellenecek.
 * Türkçe ve İngilizce dışındaki diller geçici olarak İngilizce tutuldu.
 */
const en = {
  'aiConsent.title': 'Permission for AI processing',
  'aiConsent.body':
    'To run Mini, food photo and lab analysis, the text, photo or file you enter is sent to the AI provider Anthropic. The provider is based in the USA, and its storage terms apply. If you do not accept, basic tracking still works, but these features are unavailable.',
  'aiConsent.ok': 'I agree',
  'aiConsent.no': 'I do not agree',
  'aiConsent.declined': 'This feature could not be used because AI permission was not given.',
  'aiConsent.settingsTitle': 'AI processing permission',
  'aiConsent.settingsDesc': 'Mini, food photo and lab analysis send data to Anthropic. Turn this off to stop sending it. Your data already sent is not deleted from the provider.',
};

const aiConsent: Bundle = {
  tr: {
    'aiConsent.title': 'Yapay zekâ için izin',
    'aiConsent.body':
      'Mini, yemek fotoğrafı ve tahlil analizi için girdiğin metin, fotoğraf veya dosya, yapay zekâ sağlayıcısı Anthropic\'e gönderilir. Sağlayıcı ABD\'de bulunur; saklama koşulları sağlayıcının kendi politikasına tabidir. Kabul etmezsen temel takip çalışır, bu özellikler kullanılamaz.',
    'aiConsent.ok': 'Kabul ediyorum',
    'aiConsent.no': 'Kabul etmiyorum',
    'aiConsent.declined': 'Yapay zekâ izni verilmediği için bu özellik kullanılamadı.',
    'aiConsent.settingsTitle': 'Yapay zekâ gönderim izni',
    'aiConsent.settingsDesc': 'Mini, yemek fotoğrafı ve tahlil analizi verilerini Anthropic\'e gönderir. Kapatırsan yeni gönderim durur. Daha önce gönderilmiş veriler sağlayıcıdan silinmez.',
  },
  en,
  de: en,
  es: en,
  ar: en,
  zh: en,
  ja: en,
};

export default aiConsent;
