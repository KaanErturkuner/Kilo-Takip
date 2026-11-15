import React, { useCallback, useRef } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { themedStyles } from '../themeContext';
import { useTourScroller } from '../tour';
import KeyboardScroll, { ScrollLike } from './KeyboardScroll';
import { KeyboardDoneBar } from './ui';

export default function Screen({
  title,
  subtitle,
  children,
  right,
  doneBar,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
  /** Küçük kutucuklara (saat gibi) sığmayan "Bitti" düğmesini klavyenin üstünde gösterir. */
  doneBar?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const ref = useRef<ScrollLike | null>(null);
  const offset = useRef(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = e.nativeEvent.contentOffset.y;
  };

  /** Tanıtım, ekran dışında kalan hedefi görünür alana getirmek için çağırır. */
  const scrollBy = useCallback((deltaY: number) => {
    ref.current?.scrollTo({ y: Math.max(0, offset.current + deltaY), animated: true });
  }, []);
  useTourScroller(scrollBy);

  const body = (
    <KeyboardScroll
      ref={ref}
      onScroll={onScroll}
      style={s.scroll}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingHorizontal: 18,
        paddingBottom: 34,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      {children}
    </KeyboardScroll>
  );

  if (!doneBar) return body;
  return (
    <View style={{ flex: 1 }}>
      {body}
      <KeyboardDoneBar />
    </View>
  );
}

const s = themedStyles((colors) => ({
  scroll: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.textDim, fontSize: 13, marginTop: 4 },
}));
