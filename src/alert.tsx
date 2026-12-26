import React, { useSyncExternalStore } from 'react';
import { Alert as NativeAlert, AlertButton, AlertOptions, Modal, Platform, Pressable, Text, View } from 'react-native';
import { t } from './i18n';
import { radius } from './theme';
import { colors, themedStyles } from './themeContext';

/**
 * Uyarı ve onay pencereleri. Telefonda sistemin penceresi açılır; web'de
 * React Native'in `Alert`'i hiçbir şey yapmadığı için pencereyi `AlertHost` çizer.
 * Uygulamada `Alert` react-native'den değil buradan alınır.
 */
type Item = { id: number; title: string; message?: string; buttons: AlertButton[] };

let nextId = 1;
let queue: Item[] = [];
const listeners = new Set<() => void>();
const setQueue = (next: Item[]) => {
  queue = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions): void {
    if (Platform.OS !== 'web') {
      NativeAlert.alert(title, message, buttons, options);
      return;
    }
    setQueue([...queue, { id: nextId++, title, message, buttons: buttons?.length ? buttons : [{ text: t('common.ok') }] }]);
  },
};

/** Web'de sıradaki uyarıyı gösterir. Uygulama kökünde bir kez kurulur. */
export function AlertHost() {
  const item = useSyncExternalStore(subscribe, () => queue[0], () => undefined);
  if (Platform.OS !== 'web' || !item) return null;

  const press = (b?: AlertButton) => {
    setQueue(queue.filter((x) => x.id !== item.id));
    b?.onPress?.();
  };
  // Escape: vazgeç düğmesi varsa ona basılmış sayılır; yoksa seçim beklenir
  const escape = () => {
    const cancel = item.buttons.find((b) => b.style === 'cancel') ?? (item.buttons.length === 1 ? item.buttons[0] : null);
    if (cancel) press(cancel);
  };

  return (
    <Modal key={item.id} visible transparent animationType="fade" onRequestClose={escape}>
      <View style={s.back}>
        <View style={s.box} accessibilityRole="alert">
          <Text style={s.title}>{item.title}</Text>
          {item.message ? <Text style={s.message}>{item.message}</Text> : null}
          <View style={s.buttons}>
            {item.buttons.map((b, i) => (
              <Pressable
                key={i}
                onPress={() => press(b)}
                accessibilityRole="button"
                style={({ pressed }) => [s.button, pressed && { opacity: 0.6 }]}
              >
                <Text
                  style={[
                    s.buttonText,
                    b.style === 'cancel' && { color: colors.textDim },
                    b.style === 'destructive' && { color: colors.bad },
                  ]}
                >
                  {b.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = themedStyles((colors) => ({
  back: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  box: {
    width: '100%',
    maxWidth: 380,
    padding: 20,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
  message: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginTop: 8 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 18 },
  button: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.sm, backgroundColor: colors.cardAlt },
  buttonText: { color: colors.accent, fontSize: 14, fontWeight: '800' },
}));
