import React, { useEffect, useState } from 'react';
import { StyleProp, Switch, Text, View, ViewStyle } from 'react-native';
import { Alert } from '../alert';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  IconBell,
  IconBody,
  IconChart,
  IconFolder,
  IconLab,
  IconSparkle,
  IconSport,
  IconTape,
} from '../components/Icons';
import DeleteAccountSheet from '../components/DeleteAccountSheet';
import LocalePicker from '../components/LocalePicker';
import Screen from '../components/Screen';
import ThemePicker from '../components/ThemePicker';
import { ensureAiConsent } from '../aiConsent';
import { t } from '../i18n';
import { useLang } from '../i18n/LangProvider';
import {
  Button,
  Field,
  Mosaic,
  MosaicTile,
  Muted,
  TileAction,
  TileHint,
  TileLabel,
  TileValue,
} from '../components/ui';
import { useAuth } from '../auth';
import { useStore } from '../store';
import { useTour } from '../tour';
import { shareBackup, shareDailyCsv } from '../csvExport';
import { alpha } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { parseNum, todayKey } from '../utils';

/** Eşitleme durumu → çeviri anahtarı. Metin render sırasında t() ile alınır. */
const SYNC_LABEL_KEY: Record<string, string> = {
  idle: 'app.sync.idle',
  syncing: 'app.sync.syncing',
  synced: 'app.sync.synced',
  offline: 'app.sync.offline',
};

/* ------------------------------------------------------------------ */
/* Yerel çizimler                                                      */
/* ------------------------------------------------------------------ */

/** Icons.tsx ile aynı çizgisel dil: yalnızca kontur, yuvarlak uç ve köşe. */
const line = (color: string, w = 1.9) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

const CLOUD = 'M7.2 17.5a3.9 3.9 0 0 1-.3-7.8 5.2 5.2 0 0 1 10-1.3 3.6 3.6 0 0 1-.4 9.1z';

/**
 * Bulut durumunun çizimi. Durum yazıyla da yazılıyor (SYNC_LABEL_KEY);
 * buradaki şekil onu tekrar ediyor: güncel → onay, eşitleniyor → yukarı
 * ok, çevrimdışı → üstü çizili bulut, bekliyor → üç nokta.
 */
function CloudMark({ status, color, size = 30 }: { status: string; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={CLOUD} {...line(color, 1.8)} />
      {status === 'synced' ? <Path d="M9.4 13.6l2 2 3.4-4" {...line(color, 2)} /> : null}
      {status === 'syncing' ? <Path d="M12 16.4V9.8M9.4 12.4L12 9.8l2.6 2.6" {...line(color, 1.8)} /> : null}
      {status === 'offline' ? <Path d="M4.6 20L19.4 4.6" {...line(color, 2)} /> : null}
      {status !== 'synced' && status !== 'syncing' && status !== 'offline' ? (
        <>
          <Circle cx="9.4" cy="13.4" r="1.1" fill={color} />
          <Circle cx="12" cy="13.4" r="1.1" fill={color} />
          <Circle cx="14.6" cy="13.4" r="1.1" fill={color} />
        </>
      ) : null}
    </Svg>
  );
}

/** Hesap silme bölümünün işareti: içinde ünlem olan üçgen. */
function IconAlertLine({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4.5l8.5 15h-17z" {...line(color)} />
      <Path d="M12 10v4.2" {...line(color, 2)} />
      <Circle cx="12" cy="16.9" r="1" fill={color} />
    </Svg>
  );
}

/** Dil ve ülke: meridyenli küre. */
function IconGlobe({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="8.5" {...line(color)} />
      <Path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5s1.3-6.1 3.9-8.5z" {...line(color, 1.6)} />
    </Svg>
  );
}

/** Görünüm: yarısı gündüz yarısı gece olan daire. */
function IconScheme({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="8" {...line(color)} />
      <Path d="M12 4a8 8 0 0 1 0 16z" fill={color} />
    </Svg>
  );
}

/**
 * Bölüm başlığı. Paylaşılan `SectionTitle` yalnızca yazı aldığı için
 * (simge için yuvası yok) ayarlar ekranı kendi başlığını çiziyor: her
 * bölümün solunda o bölümün işareti durur, başlıklar birbirine benzeyen
 * düz metin yığını olmaktan çıkar.
 */
function Section({
  title,
  Icon,
}: {
  title: string;
  Icon: (p: { color: string; size?: number }) => React.JSX.Element;
}) {
  return (
    <View style={s.section}>
      <View style={s.sectionIcon}>
        <Icon color={colors.accent} size={19} />
      </View>
      <Text style={s.sectionTitle}>{title}</Text>
    </View>
  );
}

/** Veri sayacı kutucuğu: işaret + başlık + sayı. */
function DataTile({
  span,
  label,
  value,
  Icon,
  tone,
  unit,
  style,
}: {
  span: 'half';
  label: string;
  value: number;
  Icon: (p: { color: string; size?: number }) => React.JSX.Element;
  tone?: 'default' | 'quiet';
  unit?: string;
  /** Mozaikten gelen stil (yüksekliği doldurma). */
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <MosaicTile span={span} tone={tone} style={style}>
      <View style={s.dataHead}>
        <Icon color={colors.accent} size={18} />
        <TileLabel style={{ flex: 1 }}>{label}</TileLabel>
      </View>
      <TileValue unit={unit}>{value}</TileValue>
    </MosaicTile>
  );
}

/**
 * Ayarlar. Bilgi satırları ve düğmeler ayrı ayrı durmak yerine aynı
 * kutucukta birleşti: bulut durumunu gösteren kutucuk eşitlemeyi de
 * kendi içinde yapıyor ve durumu çizimle de söylüyor, tanıtım kutucuğu
 * turu başlatıyor. Tema seçimi, çıkış ve sıfırlama davranışları olduğu
 * gibi duruyor.
 */
export default function SettingsScreen() {
  const {
    settings,
    updateSettings,
    weights,
    dietLogs,
    analyses,
    measures,
    workouts,
    gymSessions,
    labFiles,
    resetAll,
    syncStatus,
    syncError,
    syncNow,
    getSnapshot,
  } = useStore();
  const { user, signOut } = useAuth();

  /** Kilo ve besin günlüğünü CSV olarak paylaşır; hata kullanıcıya gösterilir. */
  const exportCsv = async () => {
    try {
      await shareDailyCsv(weights, dietLogs, t('rev.export.csvTitle'));
    } catch (e: any) {
      Alert.alert(t('rev.export.failed'), e?.message ?? '');
    }
  };
  const exportBackup = async () => {
    try {
      await shareBackup(getSnapshot(), todayKey(), t('rev.export.backup'));
    } catch (e: any) {
      Alert.alert(t('rev.export.failed'), e?.message ?? '');
    }
  };
  const { start: startTour } = useTour();

  const syncLabel = SYNC_LABEL_KEY[syncStatus] ? t(SYNC_LABEL_KEY[syncStatus]) : syncStatus;
  const syncTone =
    syncStatus === 'synced' ? colors.good : syncStatus === 'offline' ? colors.warn : colors.text;

  /** Çıkıştan önce bekleyen veri gönderilir; gönderilemezse kullanıcıya sorulur, veri sessizce silinmez. */
  const confirmSignOut = () => {
    Alert.alert(t('app.settings.signOut'), t('app.settings.signOutBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('app.settings.signOut'),
        style: 'destructive',
        onPress: async () => {
          if (await syncNow()) {
            signOut();
            return;
          }
          Alert.alert(t('app.settings.signOut'), t('app.settings.signOutUnsynced'), [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('app.settings.signOut'), style: 'destructive', onPress: () => signOut() },
          ]);
        },
      },
    ]);
  };

  const { lang, setLang } = useLang();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState(settings.name);
  const [height, setHeight] = useState(String(settings.heightCm));
  const [target, setTarget] = useState(String(settings.targetWeight).replace('.', ','));

  useEffect(() => {
    setName(settings.name);
    setHeight(String(settings.heightCm));
    setTarget(String(settings.targetWeight).replace('.', ','));
    // Eşitleme yeni bir ayar nesnesi kurar; değer değişmediyse yazılmakta olan metin silinmesin
  }, [settings.name, settings.heightCm, settings.targetWeight]);

  const saveProfile = () => {
    const h = parseNum(height);
    const tw = parseNum(target);
    updateSettings({
      name: name.trim(),
      heightCm: h && h > 100 && h < 250 ? h : settings.heightCm,
      targetWeight: tw && tw > 30 && tw < 300 ? tw : settings.targetWeight,
    });
    Alert.alert(t('app.settings.saved'), t('app.settings.savedBody'));
  };

  const confirmReset = () => {
    Alert.alert(t('app.settings.resetAll'), t('app.settings.resetBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('app.settings.reset'), style: 'destructive', onPress: resetAll },
    ]);
  };

  return (
    <Screen title={t('app.settings.title')}>
      <Section title={t('app.settings.profile')} Icon={IconBody} />
      <Mosaic>
        <MosaicTile span="full">
          <Field
            label={t('app.settings.name')}
            value={name}
            onChangeText={setName}
            placeholder={t('app.settings.namePlaceholder')}
          />
        </MosaicTile>
        <MosaicTile span="half">
          <Field
            label={t('app.settings.height')}
            value={height}
            onChangeText={setHeight}
            keyboardType="decimal-pad"
          />
        </MosaicTile>
        <MosaicTile span="half">
          <Field
            label={t('app.settings.targetWeight')}
            value={target}
            onChangeText={setTarget}
            keyboardType="decimal-pad"
          />
        </MosaicTile>
      </Mosaic>
      <Button title={t('common.save')} onPress={saveProfile} style={{ marginTop: 14 }} />

      <Section title={t('app.settings.appearance')} Icon={IconScheme} />
      <ThemePicker />

      <Section title={t('locale.settingsSection')} Icon={IconGlobe} />
      <LocalePicker
        country={settings.country}
        lang={lang}
        onCountry={(country) => updateSettings({ country })}
        onLang={(next) => {
          // Önce hesaba yaz (diğer cihazlar da aynı dile geçsin), sonra uygula.
          updateSettings({ lang: next });
          void setLang(next);
        }}
      />
      <Muted style={{ marginTop: 10, fontSize: 11.5 }}>{t('locale.rtlNote')}</Muted>

      <Section title={t('app.settings.account')} Icon={(p) => <CloudMark status={syncStatus} {...p} />} />
      <Mosaic>
        {/* Durum ve o durumla ilgili iş (eşitleme) aynı kutucukta */}
        <MosaicTile
          span="wide"
          tone="accent"
          action={
            <TileAction
              title={t('app.settings.syncNow')}
              onPress={syncNow}
              accessibilityLabel={t('app.settings.syncNowA11y')}
              style={{ marginTop: 6 }}
            />
          }
        >
          <View style={s.cloudRow}>
            {/* Bulut durumunun çizimi — yazıdaki durumu şekille tekrar eder */}
            <View style={[s.cloudMark, { borderColor: alpha(syncTone, 0.45) }]}>
              <CloudMark status={syncStatus} color={syncTone} size={32} />
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <TileLabel>{t('app.settings.cloud')}</TileLabel>
              <Text style={[s.statusText, { color: syncTone }]}>{syncLabel}</Text>
            </View>
          </View>
        </MosaicTile>
        <MosaicTile span="narrow" tone="quiet">
          <TileLabel>{t('app.settings.email')}</TileLabel>
          <TileHint>{user?.email ?? '—'}</TileHint>
        </MosaicTile>
      </Mosaic>
      {syncError ? <Muted style={{ marginTop: 12 }}>{syncError}</Muted> : null}
      <Muted style={{ marginTop: 14 }}>{t('app.settings.cloudNote')}</Muted>
      <Button
        title={t('app.settings.signOut')}
        variant="ghost"
        onPress={confirmSignOut}
        style={{ marginTop: 14 }}
      />

      <Section title={t('app.settings.reminders')} Icon={IconBell} />
      <Mosaic>
        <MosaicTile span="full" tone="quiet">
          <View style={s.noteRow}>
            <IconBell color={colors.textDim} size={26} />
            <Muted style={{ flex: 1 }}>{t('app.settings.remindersNote')}</Muted>
          </View>
        </MosaicTile>
      </Mosaic>

      <Section title={t('app.settings.tour')} Icon={IconSparkle} />
      <Mosaic>
        <MosaicTile span="full">
          <View style={s.noteRow}>
            <IconSparkle color={colors.accent} size={26} />
            <Muted style={{ flex: 1 }}>{t('app.settings.tourNote')}</Muted>
          </View>
          <TileAction
            title={t('app.settings.startTour')}
            tone="quiet"
            onPress={startTour}
            accessibilityLabel={t('app.settings.startTour')}
            style={{ alignSelf: 'flex-start', marginTop: 12 }}
          />
        </MosaicTile>
      </Mosaic>

      <Section title={t('app.settings.data')} Icon={IconFolder} />
      <Mosaic>
        <DataTile span="half" label={t('app.settings.dataWeights')} value={weights.length} unit={t('app.settings.recordsUnit')} Icon={IconChart} />
        <DataTile span="half" tone="quiet" label={t('app.settings.dataAnalyses')} value={analyses.length} Icon={IconBody} />

        <DataTile span="half" tone="quiet" label={t('app.settings.dataMeasures')} value={measures.length} Icon={IconTape} />
        <DataTile span="half" tone="quiet" label={t('app.settings.dataWorkouts')} value={workouts.length} Icon={IconSport} />
        <DataTile
          span="half"
          tone="quiet"
          label={t('app.settings.dataSessions')}
          value={gymSessions.length}
          Icon={IconSport}
        />

        <DataTile span="half" label={t('app.settings.dataLabs')} value={labFiles.length} Icon={IconLab} />
        <MosaicTile span="full" tone="quiet">
          <View style={s.noteRow}>
            <IconFolder color={colors.textDim} size={26} />
            <Muted style={{ flex: 1 }}>{t('app.settings.dataNote')}</Muted>
          </View>
          <Button title={t('rev.export.csv')} variant="soft" onPress={exportCsv} style={{ marginTop: 12 }} />
          <Button title={t('rev.export.backup')} variant="soft" onPress={exportBackup} style={{ marginTop: 8 }} />
          <Muted style={{ marginTop: 8, fontSize: 11.5 }}>{t('rev.export.backupNote')}</Muted>
          <Muted style={{ marginTop: 10, fontSize: 11.5 }}>{t('rev.attr.offl')}</Muted>
        </MosaicTile>
      </Mosaic>

      <Section title={t('rev.coach.title')} Icon={IconSport} />
      <Mosaic>
        <MosaicTile span="full">
          <View style={s.noteRow}>
            <Muted style={{ flex: 1 }}>{t('rev.coach.shareDesc')}</Muted>
            <Switch
              value={settings.coachShare === true}
              onValueChange={(v) => updateSettings({ coachShare: v })}
              accessibilityRole="switch"
              accessibilityLabel={t('rev.coach.title')}
              accessibilityState={{ checked: settings.coachShare === true }}
              trackColor={{ false: colors.border, true: colors.accentDeep }}
            />
          </View>
        </MosaicTile>
      </Mosaic>

      {/* Yapay zekâ izni: açmak onay penceresini açar, kapatmak gönderimi hemen durdurur */}
      <Section title={t('aiConsent.settingsTitle')} Icon={IconSparkle} />
      <Mosaic>
        <MosaicTile span="full">
          <View style={s.noteRow}>
            <Muted style={{ flex: 1 }}>{t('aiConsent.settingsDesc')}</Muted>
            <Switch
              value={settings.aiConsent === true}
              onValueChange={(v) => {
                if (v) void ensureAiConsent(false, () => updateSettings({ aiConsent: true }));
                else updateSettings({ aiConsent: false, labAiConsent: false });
              }}
              accessibilityRole="switch"
              accessibilityLabel={t('aiConsent.settingsTitle')}
              accessibilityState={{ checked: settings.aiConsent === true }}
              trackColor={{ true: colors.accentDeep, false: colors.border }}
              thumbColor={colors.paper}
            />
          </View>
        </MosaicTile>
      </Mosaic>

      <Button title={t('app.settings.resetAll')} variant="danger" onPress={confirmReset} style={{ marginTop: 22 }} />

      {/* Hesap silme en altta: sıfırlamadan farklı olarak geri dönüşü yok */}
      <Section title={t('account.section')} Icon={IconAlertLine} />
      <Muted style={{ lineHeight: 19 }}>{t('account.sectionBody')}</Muted>
      <Button
        title={t('account.deleteButton')}
        variant="danger"
        onPress={() => setDeleteOpen(true)}
        style={{ marginTop: 14 }}
      />
      <Muted style={{ textAlign: 'center', marginTop: 18 }}>{t('app.settings.version', { v: '1.0.0' })}</Muted>
      <DeleteAccountSheet visible={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </Screen>
  );
}

const s = themedStyles((colors) => ({
  // Bölüm başlığı: paylaşılan SectionTitle ile aynı ölçüler, solunda simge
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 26,
    marginBottom: 12,
  },
  sectionIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '700', letterSpacing: 0.2, flex: 1 },
  // Bulut durumu yazıyla da anlaşılsın diye metnin kendisi durumu söylüyor
  statusText: { color: colors.text, fontSize: 15, fontWeight: '800', lineHeight: 20 },
  cloudRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  cloudMark: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    backgroundColor: colors.card,
  },
  noteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 13 },
  dataHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
}));
