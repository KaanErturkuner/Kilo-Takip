import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { Lang, LANGS, t } from '../i18n';
import { countryName, REGIONS, sortedCountries } from '../i18n/countries';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Field } from './ui';

/**
 * Ülke ve dil seçimi. Ülke listesi Kuzey Amerika, Avrupa, Asya ve Arap
 * ülkeleri olarak gruplu; arama kutusu ülke adının o anki dildeki ve
 * İngilizce karşılığında arar. Dil listesi yalnızca uygulamanın yedi dili.
 *
 * Dil adları her zaman kendi dilinde yazılır ("Deutsch", "日本語"): kullanıcı
 * okuyamadığı bir dilde açılmış ekranda kendi dilini bulabilsin.
 */
export default function LocalePicker({
  country,
  lang,
  onCountry,
  onLang,
}: {
  country?: string;
  lang: Lang;
  onCountry: (code: string) => void;
  onLang: (lang: Lang) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(!country);

  const groups = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return REGIONS.map((region) => ({
      region,
      codes: sortedCountries(region).filter((code) => {
        if (!q) return true;
        const local = countryName(code).toLocaleLowerCase();
        const en = countryName(code, 'en').toLocaleLowerCase();
        return local.includes(q) || en.includes(q) || code.toLowerCase() === q;
      }),
    })).filter((g) => g.codes.length);
  }, [query]);

  return (
    <View>
      <Text style={s.label}>{t('locale.language')}</Text>
      <View style={s.langGrid}>
        {LANGS.map((l) => {
          const on = l.key === lang;
          return (
            <Pressable
              key={l.key}
              onPress={() => onLang(l.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [s.lang, on && s.langOn, pressed && { opacity: 0.7 }]}
            >
              <Text style={[s.langText, on && { color: colors.accent }]}>{l.native}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={s.label}>{t('locale.country')}</Text>
      {country && !open ? (
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityHint={t('locale.changeCountry')}
          style={({ pressed }) => [s.chosen, pressed && { opacity: 0.7 }]}
        >
          <Text style={s.chosenText}>{countryName(country)}</Text>
          <Text style={s.chosenAction}>{t('locale.changeCountry')}</Text>
        </Pressable>
      ) : (
        <>
          <Field
            value={query}
            onChangeText={setQuery}
            placeholder={t('locale.search')}
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
            autoCorrect={false}
            accessibilityLabel={t('locale.search')}
          />
          <View style={s.list}>
            {groups.length === 0 ? <Text style={s.empty}>{t('locale.noMatch')}</Text> : null}
            {groups.map((g) => (
              <View key={g.region}>
                <Text style={s.region}>{t(`locale.region.${g.region}`)}</Text>
                {g.codes.map((code) => {
                  const on = code === country;
                  return (
                    <Pressable
                      key={code}
                      onPress={() => {
                        onCountry(code);
                        setOpen(false);
                        setQuery('');
                        Keyboard.dismiss();
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={({ pressed }) => [s.row, on && s.rowOn, pressed && { opacity: 0.6 }]}
                    >
                      <Text style={[s.rowText, on && { color: colors.accent, fontWeight: '700' }]}>
                        {countryName(code)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const s = themedStyles((colors) => ({
  label: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
  },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lang: {
    flexGrow: 1,
    flexBasis: '30%',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
  },
  langOn: { borderColor: colors.accent, backgroundColor: colors.cardAlt },
  langText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.cardAlt,
  },
  chosenText: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '700' },
  chosenAction: { color: colors.accent, fontSize: 12.5, fontWeight: '700' },
  // Yükseklik sınırı yok: liste sayfanın kendi kaydırmasıyla akar (iç içe
  // kaydırma yerine). Arama kutusu uzun listeyi hızla daraltıyor.
  list: {
    marginTop: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  region: {
    color: colors.textFaint,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
    backgroundColor: colors.bgElevated,
  },
  row: { paddingHorizontal: 14, paddingVertical: 11 },
  rowOn: { backgroundColor: colors.cardAlt },
  rowText: { color: colors.text, fontSize: 14.5 },
  empty: { color: colors.textFaint, fontSize: 13, padding: 14 },
}));
