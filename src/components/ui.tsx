import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { t } from '../i18n';
import { useKeyboard } from '../keyboard';
import { useTourTarget } from '../tour';
import { alpha, radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { useEnsureVisible } from './KeyboardScroll';

export function Card({
  children,
  style,
  tone,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  tone?: 'default' | 'accent';
}) {
  return (
    <View
      style={[
        s.card,
        tone === 'accent' && { borderColor: colors.accentDeep, backgroundColor: colors.cardAlt },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'danger' | 'soft';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const base =
    variant === 'primary'
      ? { backgroundColor: colors.accentDeep, borderColor: colors.accentDeep }
      : variant === 'danger'
      ? { backgroundColor: 'transparent', borderColor: colors.bad }
      : variant === 'soft'
      ? { backgroundColor: colors.cardAlt, borderColor: colors.border }
      : { backgroundColor: 'transparent', borderColor: colors.border };
  const fg =
    variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.bad : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn,
        base,
        disabled && { opacity: 0.4 },
        pressed && { opacity: 0.75 },
        style,
      ]}
    >
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        active && { backgroundColor: colors.accentDeep, borderColor: colors.accentDeep },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text style={[s.chipText, active && { color: colors.onAccent, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  suffix,
  style,
  error,
  onFocus,
  onBlur,
  ...rest
}: TextInputProps & {
  label?: string;
  suffix?: string;
  style?: any;
  /**
   * Doldurulması gereken alan boş kaldıysa verilecek uyarı. Kenarlık uyarı
   * rengine döner ve metin alanın altında yazar — renk tek başına bilgi
   * taşımasın diye ikisi birlikte.
   */
  error?: string | null;
}) {
  const [focused, setFocused] = useState(false);
  const ensureVisible = useEnsureVisible();
  // Sayı klavyelerinde "enter" tuşu yok; odaktaki alana kapatma düğmesi koyuyoruz
  const multi = !!rest.multiline;

  return (
    // flex: 1 yerine içerik yüksekliği: dikey kaplarda (sheet, form) flex: 1
    // native'de yüksekliği 0'a indiriyor, etiket ve kutu üst/alt satırlara biniyordu.
    <View style={{ flexGrow: 1, flexShrink: 0, flexBasis: 'auto', minWidth: 0 }}>
      {label ? <Label>{label}</Label> : null}
      <View style={[s.fieldWrap, error ? s.fieldWrapError : null]}>
        <TextInput
          placeholderTextColor={colors.textFaint}
          returnKeyType={multi ? undefined : 'done'}
          onSubmitEditing={multi ? undefined : Keyboard.dismiss}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            ensureVisible?.();
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            s.input,
            suffix || (focused && !multi) ? { paddingRight: 44 } : null,
            style,
          ]}
        />
        {focused ? (
          <Pressable
            onPressIn={Keyboard.dismiss}
            hitSlop={10}
            style={[s.done, multi && { top: 7 }]}
          >
            <Text style={s.doneMark}>✓</Text>
          </Pressable>
        ) : suffix ? (
          <Text style={s.suffix}>{suffix}</Text>
        ) : null}
      </View>
      {error ? (
        <Text style={s.fieldError} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Kart/sayfanın arkasındaki karartıya dokunulunca klavyeyi kapatır.
 * İçeriğin altında durduğu için düğme ve alanların dokunuşlarına karışmaz.
 */
export function DismissBackdrop() {
  return <Pressable style={StyleSheet.absoluteFill} onPress={Keyboard.dismiss} />;
}

/**
 * Klavyenin üstünde duran "Bitti" düğmesi. Sayı klavyelerinde kapatma tuşu
 * bulunmadığı için, içine düğme sığmayan küçük kutucukların (set/kilo,
 * saat) olduğu ekranlarda kullanılır.
 */
export function KeyboardDoneBar() {
  const { visible, height, resized } = useKeyboard();
  if (!visible) return null;
  return (
    <View pointerEvents="box-none" style={[s.doneBar, { bottom: (resized ? 0 : height) + 10 }]}>
      <Pressable onPressIn={Keyboard.dismiss} style={s.donePill}>
        <Text style={s.donePillText}>{t('common.done')} ✓</Text>
      </Pressable>
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 10 }, style]}>
      {/* Field yatayda eşit pay alır ve daralır; kendi yüksekliği içeriğe göre kalır. */}
      {React.Children.map(children, (c) =>
        React.isValidElement(c) && c.type === Field ? <View style={{ flex: 1, minWidth: 0 }}>{c}</View> : c
      )}
    </View>
  );
}

/**
 * Başlığına dokununca açılan bölüm. Her gün bakılmayan ama silinmemesi
 * gereken bilgiler (sınırlar, değişim listesi, alışkanlıklar) için.
 */
export function Collapsible({
  title,
  hint,
  children,
  defaultOpen = false,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <View style={{ marginTop: 14 }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        style={({ pressed }) => [s.collapseHead, pressed && { opacity: 0.6 }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={s.sectionTitle}>{title}</Text>
          {hint && !open ? <Text style={s.collapseHint}>{hint}</Text> : null}
        </View>
        <Text style={s.collapseMark}>{open ? '⌄' : '›'}</Text>
      </Pressable>
      {open ? <View style={{ marginTop: 10 }}>{children}</View> : null}
    </View>
  );
}

export function Divider() {
  return <View style={s.divider} />;
}

export function Badge({
  text,
  tone = 'neutral',
}: {
  text: string;
  tone?: 'good' | 'bad' | 'warn' | 'neutral';
}) {
  // Zemin tonu rengin kendisinden türetiliyor; açık temada da uyumlu kalsın
  const map = {
    good: { bg: alpha(colors.good, 0.14), fg: colors.good },
    bad: { bg: alpha(colors.bad, 0.14), fg: colors.bad },
    warn: { bg: alpha(colors.warn, 0.14), fg: colors.warn },
    neutral: { bg: alpha(colors.textDim, 0.14), fg: colors.textDim },
  }[tone];
  return (
    <View style={[s.badge, { backgroundColor: map.bg }]}>
      <Text style={[s.badgeText, { color: map.fg }]}>{text}</Text>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <View style={s.empty}>
      <Text style={s.emptyText}>{text}</Text>
    </View>
  );
}

const s = themedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    ...colors.shadow,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 24,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  label: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  muted: { color: colors.textDim, fontSize: 13, lineHeight: 19 },
  btn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 15, fontWeight: '700' },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    // Çip içeriği kadar yer kaplasın: satır esnediğinde dikey olarak
    // uzayıp dev kapsüle dönüşmesin, daralınca da yazısı kırpılmasın.
    alignSelf: 'center',
    flexShrink: 0,
  },
  chipText: { color: colors.textDim, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  fieldWrap: { position: 'relative', justifyContent: 'center' },
  input: {
    width: '100%',
    // Sarmalayıcı yüksekliği hesaplanamadığında (ScrollView dışındaki
    // dikey kaplarda) alan ince bir çizgiye iniyordu — yazılan metin
    // görünmüyordu. Alt sınır bunu engelliyor.
    minHeight: 46,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 15,
  },
  suffix: {
    position: 'absolute',
    right: 12,
    color: colors.textDim,
    fontSize: 13,
    fontWeight: '600',
  },
  // Odaktaki alanın sağındaki "bitti" düğmesi — klavyeyi kapatır
  done: {
    position: 'absolute',
    right: 7,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentDeep,
  },
  doneMark: { color: colors.onAccent, fontSize: 15, fontWeight: '800', marginTop: -1 },
  doneBar: { position: 'absolute', left: 0, right: 0, alignItems: 'flex-end', paddingRight: 14 },
  donePill: {
    backgroundColor: colors.accentDeep,
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 999,
    ...colors.shadow,
  },
  donePillText: { color: colors.onAccent, fontSize: 14, fontWeight: '800' },
  collapseHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  collapseHint: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
  collapseMark: { color: colors.textFaint, fontSize: 20, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  empty: {
    padding: 22,
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  emptyText: { color: colors.textFaint, fontSize: 13, textAlign: 'center' },

  /* --- Mozaik --- */
  mosaic: {
    gap: MOSAIC_GAP,
  },
  mosaicRow: {
    flexDirection: 'row',
    gap: MOSAIC_GAP,
    alignItems: 'stretch',
  },
  tile: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
    justifyContent: 'center',
    minHeight: 104,
    ...colors.shadow,
  },
  tileBody: { gap: 8 },
  tileLabel: {
    color: colors.textDim,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  tileValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  tileValue: { color: colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  tileUnit: { color: colors.textDim, fontSize: 13, fontWeight: '700' },
  tileHint: { color: colors.textFaint, fontSize: 12.5, lineHeight: 18 },
  tileAction: {
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileActionText: { fontSize: 13, fontWeight: '800' },
  animBarTrack: { overflow: 'hidden', width: '100%' },
  fieldWrapError: { borderColor: colors.bad, borderWidth: 1.6 },
  fieldError: { color: colors.bad, fontSize: 12, marginTop: 5, lineHeight: 16 },
}));

/* ------------------------------------------------------------------ */
/* Mozaik ızgara                                                       */
/* ------------------------------------------------------------------ */

/**
 * Uygulamanın ortak yerleşimi: alt alta dizilen eşit kartlar yerine,
 * farklı genişlikte kutucukların yan yana aktığı bir ızgara. Önemli olan
 * geniş, ikincil olan dar durur; göz sayfayı tek sütun hâlinde taramak
 * yerine ağırlığa göre okur.
 *
 * Genişlikler yüzdedir, aradaki boşluk `gap` ile verilir; bir satırda
 * yüzdelerin toplamı 100'ü geçmediği sürece kutucuklar kendiliğinden
 * alt satıra iner.
 */
export const MOSAIC_GAP = 12;

export type TileSpan = 'full' | 'wide' | 'narrow' | 'half' | 'third';

/** Kutucuğun istenen genişliği (yüzde). Satıra sığması için toplam 100'ü geçmemeli. */
const SPAN_PCT: Record<TileSpan, number> = {
  full: 100,
  wide: 61.5,
  narrow: 35,
  half: 48.5,
  third: 31.3,
};

/**
 * Kutucukları satırlara böler: sığan kutu aynı satıra konur, sığmayan bir
 * sonraki satıra geçer. Her satırda kutular kendi payını alır ve satırın
 * kalan genişliği eşit paylaşılarak doldurulur — yani tek kalan kutu satırın
 * tamamını kaplar, iki kutu birbirine yapışık durur.
 */
export function Mosaic({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  // Kapsayıcının genişliği ölçülür; ölçülene kadar yüzde tabanı kullanılır.
  const [width, setWidth] = useState(0);

  const rows: { pct: number; node: TileElement }[][] = [];
  let used = 0;
  tilesOf(children).forEach((child) => {
    const pct = SPAN_PCT[child.props.span ?? 'half'];
    if (!rows.length || used + pct > 100) {
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push({ pct, node: child });
    used += pct;
  });

  return (
    <View style={[s.mosaic, style]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {rows.map((row, i) => {
        // Satırdaki kutular, boşluk düşüldükten sonra kalan genişliği kendi paylarına göre
        // kesin piksel olarak alır: satır her zaman baştan sona dolar.
        const sum = row.reduce((t, r) => t + r.pct, 0);
        const free = width > 0 ? width - MOSAIC_GAP * (row.length - 1) : 0;
        return (
          <View key={i} style={s.mosaicRow}>
            {/*
              Genişlik kutunun kendisine değil bir sarmalayıcıya verilir: `style`
              iletmeyen bileşen kutular (ör. DataTile, MacroTile) da satırı doldursun.
              Kutu sarmalayıcının yüksekliğini de doldurur, satırdakiler eşit boy olur.
            */}
            {row.map(({ pct, node }) => (
              <View
                key={node.key ?? undefined}
                style={
                  width > 0
                    ? { width: (free * pct) / sum }
                    : { flexBasis: `${pct}%`, flexGrow: 1, flexShrink: 1 }
                }
              >
                {React.cloneElement(node, { style: [{ flexGrow: 1 }, node.props.style] })}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

type TileProps = { span?: TileSpan; style?: StyleProp<ViewStyle> };
type TileElement = React.ReactElement<TileProps>;

/**
 * Mozaiğin kutucuklarını düz bir liste olarak çıkarır. Ekranlar bazen
 * kutucukları `<>…</>` grubu içinde verir; grubun kendisi stil almaz
 * (React uyarır, genişlik de uygulanmaz), bu yüzden içi açılır.
 * `toArray` her düzeyde anahtar atar; iç içe gruplarda çakışmasın diye
 * grubun anahtarı öne eklenir.
 */
function tilesOf(children: React.ReactNode, prefix = ''): TileElement[] {
  const out: TileElement[] = [];
  React.Children.toArray(children).forEach((child) => {
    if (!React.isValidElement<TileProps & { children?: React.ReactNode }>(child)) return;
    if (child.type === React.Fragment) {
      out.push(...tilesOf(child.props.children, `${prefix}${child.key}/`));
      return;
    }
    out.push(prefix ? React.cloneElement(child, { key: `${prefix}${child.key}` }) : child);
  });
  return out;
}

/**
 * Izgaradaki tek kutucuk. `onPress` verilirse basılabilir olur; o zaman
 * ekran okuyucu için `accessibilityLabel` de verilmeli, çünkü kutucuğun
 * içindeki sayı tek başına ne olduğunu anlatmaz.
 */
export function MosaicTile({
  children,
  action,
  tone = 'default',
  onPress,
  accessibilityLabel,
  accessibilityHint,
  style,
  tourId,
}: {
  children: React.ReactNode;
  /** Tanıtım turunda bu kutu aydınlatılacaksa kimliği (bkz. tour.tsx). */
  tourId?: string;
  /**
   * Kutucuğun kendi düğmesi. Basılabilir bir kutucuğun İÇİNE düğme konulamaz:
   * iOS'ta dıştaki `Pressable` erişilebilirlik kabı olduğu için VoiceOver
   * içerideki düğmeye hiç uğramıyor. Bu yuva düğmeyi basılabilir yüzeyin
   * KARDEŞİ olarak çizer; görünüm aynı kalır, iki hedef de ayrı ayrı gezilir.
   */
  action?: React.ReactNode;
  span?: TileSpan;
  tone?: 'default' | 'accent' | 'quiet';
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const toneStyle =
    tone === 'accent'
      ? { backgroundColor: colors.accentSoft, borderColor: alpha(colors.accent, 0.45) }
      : tone === 'quiet'
      ? { backgroundColor: colors.cardAlt, borderColor: 'transparent' as const }
      : null;
  const body = [s.tile, toneStyle, style];
  // Kanca koşulsuz çağrılır; kimlik yoksa hedef bağlanmaz.
  const tourTarget = useTourTarget(tourId ?? '');
  const target = tourId ? tourTarget : {};

  if (!onPress) {
    return (
      <View style={body} {...target}>
        {children}
        {action}
      </View>
    );
  }

  // Eylem varsa basılabilir yüzey yalnızca içeriği sarar, düğme dışında kalır.
  if (action) {
    return (
      <View style={body} {...target}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={accessibilityHint}
          style={({ pressed }) => [s.tileBody, pressed && { opacity: 0.72 }]}
        >
          {children}
        </Pressable>
        {action}
      </View>
    );
  }

  return (
    <Pressable
      {...target}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [body, pressed && { opacity: 0.72 }]}
    >
      {children}
    </Pressable>
  );
}

/** Kutucuğun üstündeki küçük başlık. */
export function TileLabel({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[s.tileLabel, style]}>{children}</Text>;
}

/** Kutucuğun büyük sayısı; `unit` yanına küçük punto ile yazılır. */
export function TileValue({
  children,
  unit,
  tone,
}: {
  children: React.ReactNode;
  unit?: string;
  tone?: string;
}) {
  return (
    <View style={s.tileValueRow}>
      <Text style={[s.tileValue, tone ? { color: tone } : null]}>{children}</Text>
      {unit ? <Text style={s.tileUnit}>{unit}</Text> : null}
    </View>
  );
}

/** Kutucuğun altındaki açıklama satırı. */
export function TileHint({ children, style }: { children: React.ReactNode; style?: any }) {
  return (
    <Text style={[s.tileHint, style]} numberOfLines={2}>
      {children}
    </Text>
  );
}

/**
 * Tek dokunuşluk iş: kutucuğun içinde duran, kendi başına çalışan düğme.
 * Kullanıcıyı başka ekrana göndermek yerine işi olduğu yerde bitirir.
 */
export function TileAction({
  title,
  onPress,
  tone = 'accent',
  accessibilityLabel,
  style,
}: {
  title: string;
  onPress: () => void;
  tone?: 'accent' | 'quiet';
  accessibilityLabel?: string;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      hitSlop={6}
      style={({ pressed }) => [
        s.tileAction,
        tone === 'accent'
          ? { backgroundColor: colors.accent }
          : { backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border },
        pressed && { opacity: 0.75 },
        style,
      ]}
    >
      <Text
        style={[
          s.tileActionText,
          { color: tone === 'accent' ? colors.onAccent : colors.text },
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Yumuşak geçişler                                                    */
/* ------------------------------------------------------------------ */

/**
 * Sayısal bir değeri hedefine yumuşakça taşır. Göstergeler (kalori çubuğu,
 * makro çubukları, su doluluğu) değer değişince zıplamak yerine akar.
 *
 * `useNativeDriver` kapalı: genişlik ve yükseklik gibi yerleşim özellikleri
 * native sürücüyü desteklemiyor. Süre kısa tutuldu; uzun animasyon arayüzü
 * yavaş hissettirir.
 */
export function useSmoothValue(value: number, duration = 420): Animated.Value {
  // `useRef(...).current` render sırasında okunduğu için lint kuralına takılıyor;
  // ExerciseAnim.tsx ile aynı kalıp: boş bağımlılıkla tek seferlik üretim.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const anim = React.useMemo(() => new Animated.Value(value), []);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      // İlk çizimde animasyon yok: ekran açılırken çubuklar sıfırdan dolmaz.
      first.current = false;
      anim.setValue(value);
      return;
    }
    const a = Animated.timing(anim, {
      toValue: value,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    a.start();
    return () => a.stop();
  }, [anim, value, duration]);
  return anim;
}

/**
 * Yüzde çubuğu. `pct` değiştiğinde genişlik yumuşakça akar.
 * Renk tek başına bilgi taşımasın diye çağıran taraf etiketi de yazmalı.
 */
export function AnimatedBar({
  pct,
  color,
  height = 6,
  track,
  style,
}: {
  pct: number;
  color?: string;
  height?: number;
  track?: string;
  style?: ViewStyle;
}) {
  const safe = Math.min(100, Math.max(0, Number.isFinite(pct) ? pct : 0));
  const anim = useSmoothValue(safe);
  const width = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });
  return (
    <View
      style={[
        s.animBarTrack,
        { height, borderRadius: height / 2, backgroundColor: track ?? colors.border },
        style,
      ]}
    >
      <Animated.View
        style={{
          height,
          borderRadius: height / 2,
          backgroundColor: color ?? colors.accent,
          width,
        }}
      />
    </View>
  );
}

/** Değeri yumuşakça değişen sayı — kalori gibi büyük rakamlarda. */
export function useSmoothNumber(value: number, duration = 420): number {
  const anim = useSmoothValue(value, duration);
  const [shown, setShown] = React.useState(value);
  React.useEffect(() => {
    const id = anim.addListener(({ value: v }) => setShown(Math.round(v)));
    return () => anim.removeListener(id);
  }, [anim]);
  return shown;
}
