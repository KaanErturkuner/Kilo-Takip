import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  IconDiet,
  IconMenu,
  IconSport,
  IconToday,
} from './src/components/Icons';
import { AlertHost } from './src/alert';
import ErrorBoundary from './src/components/ErrorBoundary';
import { CoachActions, registerDevice, showMessages } from './src/device';
import { flushErrors, installErrorHandlers } from './src/errorReport';
import { newHealthWeights } from './src/healthWeights';
import { readHealthWeights, requestWeightPermission } from './src/health';
import { targetWeightAllowed } from './src/coach';
import { targetsAllowed } from './src/miniAnalyze';
import { DEFAULT_REMINDERS } from './src/notifications';
import { lastWeightKg } from './src/trend';
import { KEYS, load, save } from './src/storage';
import NewPasswordScreen from './src/screens/NewPasswordScreen';
import BadgeToast from './src/components/BadgeToast';
import Mini, { MiniAvatar } from './src/components/Mini';
import { AuthProvider, useAuth } from './src/auth';
import { isLang, t } from './src/i18n';
import { LangProvider, useLang } from './src/i18n/LangProvider';
import { buildSnapshot, syncWidget, takeWidgetActions } from './src/widgetSync';
import * as Notifications from 'expo-notifications';
import {
  handleWorkoutAction,
  registerWorkoutCategories,
  syncReminders,
} from './src/notifications';
import LoginScreen from './src/screens/LoginScreen';
import BodyScreen from './src/screens/BodyScreen';
import ChartScreen from './src/screens/ChartScreen';
import DataHubScreen from './src/screens/DataHubScreen';
import DataScreen from './src/screens/DataScreen';
import DietScreen from './src/screens/DietScreen';
import WeightScreen from './src/screens/WeightScreen';
import HomeScreen from './src/screens/HomeScreen';
import LabsScreen from './src/screens/LabsScreen';
import MeasureDataScreen from './src/screens/MeasureDataScreen';
import MeasureScreen from './src/screens/MeasureScreen';
import MenuScreen from './src/screens/MenuScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import RulesScreen from './src/screens/RulesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import RecipesScreen from './src/screens/RecipesScreen';
import ShoppingScreen from './src/screens/ShoppingScreen';
import FeedbackScreen from './src/screens/FeedbackScreen';
import FoodPhotoScreen from './src/screens/FoodPhotoScreen';
import AchievementsScreen from './src/screens/AchievementsScreen';
import SportScreen from './src/screens/SportScreen';
import WeekMenuScreen from './src/screens/WeekMenuScreen';
import ScreenTransition from './src/components/ScreenTransition';
import WaterScreen from './src/screens/WaterScreen';
import { StoreProvider, useStore } from './src/store';
import { TourProvider, useTour, useTourTarget } from './src/tour';
import { isScheme } from './src/theme';
import { colors, themedStyles, ThemeProvider, useTheme } from './src/themeContext';
import { useAutoUpdate } from './src/updates';
import { todayKey } from './src/utils';
import { lastEntryToday, totalFor } from './src/water';

installErrorHandlers();

type TabKey =
  | 'home' | 'chart' | 'water' | 'sport' | 'diet' | 'menu'
  // Menü (☰) altındaki az kullanılan ekranlar:
  | 'dataHub' | 'data' | 'measureData' | 'notifications' | 'body' | 'measures'
  | 'shopping' | 'labs' | 'rules' | 'settings' | 'recipes' | 'weekMenu' | 'foodPhoto' | 'feedback' | 'achievements' | 'weight';

/** Bugün ekranından kartla açılan ekranlar — alt çubukta "Bugün" yanar. */
const HOME_SCREENS: TabKey[] = ['chart', 'water', 'body'];

const MENU_SCREENS: TabKey[] = [
  'dataHub',
  'data',
  'measureData',
  'notifications',
  'measures',
  'shopping',
  'recipes',
  'foodPhoto',
  'feedback',
  'achievements',
  'labs',
  'rules',
  'settings',
];

/**
 * Dört sekme. Su ve Grafik, Bugün ekranındaki kartlardan açılıyor: ikisi de
 * günde bir bakılan ekranlar, alt çubukta yer kaplamalarına gerek yok.
 */
const TABS: { key: TabKey; labelKey: string; Icon: React.ComponentType<{ color: string; size?: number }> }[] = [
  { key: 'home', labelKey: 'app.tab.home', Icon: IconToday },
  { key: 'sport', labelKey: 'app.tab.sport', Icon: IconSport },
  { key: 'diet', labelKey: 'app.tab.diet', Icon: IconDiet },
  { key: 'menu', labelKey: 'app.tab.menu', Icon: IconMenu },
];

/**
 * Bulutla uzlaşma bitene kadar bekler; veriye hiç dokunmamış yeni
 * kullanıcıyı kurulum akışına, diğerlerini uygulamaya yönlendirir.
 */
function Inner() {
  const { ready, settings, plan, weights, analyses, gymSessions, syncStatus, updateSettings } = useStore();
  const { scheme, setScheme } = useTheme();
  const { lang, setLang } = useLang();

  /** Buluttan gelen görünüm seçimi cihaza uygulanır. */
  useEffect(() => {
    const stored = settings.themeBg;
    if (isScheme(stored) && stored !== scheme) setScheme(stored);
  }, [settings.themeBg, scheme, setScheme]);

  /**
   * Dil hesapla birlikte gezer: başka telefonda seçilen dil buraya da gelir.
   * Çok dilli sürümden önce kurulmuş hesaplarda dil kaydı yoktur; onlar
   * Türkçe kullanıyordu, kayıt Türkçe olarak tamamlanır.
   */
  useEffect(() => {
    if (!ready) return;
    if (isLang(settings.lang)) {
      if (settings.lang !== lang) void setLang(settings.lang);
    } else if (settings.onboardedAt) {
      updateSettings({ lang: 'tr' });
      if (lang !== 'tr') void setLang('tr');
    }
  }, [ready, settings.lang, settings.onboardedAt, lang, setLang, updateSettings]);

  /**
   * Yalnızca ilk uzlaşmayı bekleriz. Sonraki her yazmada durum kısa süre
   * 'syncing' oluyor; buna da bakılsaydı uygulama her kayıttan sonra
   * yükleme ekranına düşüp açık olan sekmeyi sıfırlardı.
   */
  const resolved = syncStatus === 'synced' || syncStatus === 'offline';
  // Görünüm değişince bu bileşen yeniden kurulur ama depo ayakta kalır; uzlaşma
  // çoktan bittiyse bir kare bile yükleme ekranı göstermeyelim.
  const [settled, setSettled] = useState(resolved);
  // Render sırasında ayarlamak React'in önerdiği yol: efekt içinde setState
  // bir kare gecikmeli çalışır ve gereksiz bir yeniden çizim yapar.
  if (resolved && !settled) setSettled(true);

  if (!ready || !settled) {
    return (
      <View style={s.loading}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const fresh =
    !settings.onboardedAt &&
    !plan &&
    weights.length === 0 &&
    analyses.length === 0 &&
    gymSessions.length === 0;

  return fresh ? <OnboardingScreen /> : <Shell />;
}

function Shell() {
  const { ready, settings, water, updateSettings, plan, dietLogs, weights, workouts, applyWidgetActions, importWeights, setPlan, syncNow } = useStore();
  const { lang: widgetLang } = useLang();
  const { user } = useAuth();
  const owner = user?.id ?? '';

  // Widget düğmeleriyle eklenenler: açılışta ve uygulamaya her dönüşte alınır.
  // İlk okuma bitmeden özet yazılmaz, yoksa widget o kayıtları iki kez sayar.
  const [widgetApplied, setWidgetApplied] = useState<string[] | null>(null);
  useEffect(() => {
    if (!ready || !owner) return;
    let alive = true;
    let running = false;
    const take = async () => {
      if (running) return;
      running = true;
      const ids = await takeWidgetActions(owner, applyWidgetActions);
      running = false;
      if (alive) setWidgetApplied(ids);
    };
    void take();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void take();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, [ready, owner, applyWidgetActions]);

  // Akıllı tartının Sağlık'a yazdığı kilolar: bağlanınca, açılışta ve uygulamaya dönüşte alınır.
  const weightsRef = useRef(weights);
  const skipRef = useRef(settings.healthWeightSkip);
  useEffect(() => {
    weightsRef.current = weights;
    skipRef.current = settings.healthWeightSkip;
  }, [weights, settings.healthWeightSkip]);
  useEffect(() => {
    if (!ready || !settings.healthWeight) return;
    let running = false;
    const take = async () => {
      if (running) return;
      running = true;
      // Yeni telefonda ayar buluttan açık gelir ama izin henüz istenmemiştir
      if (!(await load(KEYS.healthWeightAsked, false))) {
        await save(KEYS.healthWeightAsked, true);
        await requestWeightPermission();
      }
      const incoming = await readHealthWeights();
      const fresh = newHealthWeights(weightsRef.current, incoming, skipRef.current ?? []);
      if (fresh.length) importWeights(fresh);
      running = false;
    };
    void take();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void take();
    });
    return () => sub.remove();
  }, [ready, settings.healthWeight, importWeights]);

  // Koç paylaşımı ve koçun gönderdikleri; pencere açıkken güncel kayıt kullanılsın diye ref
  const coachRef = useRef<CoachActions | null>(null);
  useEffect(() => {
    coachRef.current = {
      sharing: settings.coachShare === true,
      // Bir kez, kurulum ve tanıtım bitince sorulur; yanıt hesapla birlikte gezer
      askSharing: settings.coachShare === undefined && !!settings.tourDoneAt,
      share: (on) => updateSettings({ coachShare: on }),
      sync: syncNow,
      applyProgram: (program) => {
        if (!plan) return false;
        setPlan({ ...plan, program });
        return true;
      },
      applyMenu: (weekMenu) => {
        updateSettings({ weekMenu });
        return true;
      },
      targets: plan
        ? {
            kcal: plan.targets.kcal,
            protein: plan.targets.protein,
            carbs: plan.targets.carbs,
            fat: plan.targets.fat,
            waterGoalMl: settings.waterGoalMl,
            targetWeight: settings.targetWeight,
          }
        : null,
      reminders: settings.reminders ?? DEFAULT_REMINDERS,
      targetsAllowed: (x) =>
        // Değişmeyen hedef kilo denetlenmez: kişi hedefine ulaşmış olabilir
        (x.targetWeight === settings.targetWeight ||
          targetWeightAllowed(x.targetWeight, settings.goal, lastWeightKg(weights))) &&
        targetsAllowed(
          { kind: 'targets', reason: '', state: 'pending', kcal: x.kcal, protein: x.protein, carbs: x.carbs, fat: x.fat },
          { settings, plan, weightKg: lastWeightKg(weights) ?? undefined }
        ),
      applyTargets: (x) => {
        if (!plan) return false;
        const { kcal, protein, carbs, fat } = x;
        const water = `${String(Math.round(x.waterGoalMl / 100) / 10).replace('.', ',')} L`;
        setPlan({ ...plan, targets: { ...plan.targets, kcal, protein, carbs, fat, water } });
        updateSettings({ waterGoalMl: x.waterGoalMl, targetWeight: x.targetWeight });
        return true;
      },
      applyReminders: (reminders) => {
        updateSettings({ reminders });
        return true;
      },
    };
  });

  // Yöneticinin gönderdiği mesajlar ve bildirim adresi: açılışta ve uygulamaya dönüşte.
  useEffect(() => {
    if (!ready || !owner) return;
    const run = () => {
      void registerDevice(owner);
      void showMessages(() => coachRef.current!);
    };
    run();
    // İlk açılışta bildirim izni birkaç saniye sonra verilir
    const late = setTimeout(() => void registerDevice(owner), 30_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    // Uygulama açıkken gelen bildirimin mesajı da hemen gösterilir
    const push = Notifications.addNotificationReceivedListener((n) => {
      if (n.request.content.data?.message) void showMessages(() => coachRef.current!);
    });
    return () => {
      push.remove();
      clearTimeout(late);
      sub.remove();
    };
  }, [ready, owner]);

  // Önceki oturumdan kalan hata kayıtları oturum açılınca gönderilir.
  useEffect(() => {
    void flushErrors();
  }, []);

  // iOS ana ekran widget'ları için bugünün özetini her değişiklikte yaz.
  useEffect(() => {
    if (!ready || !widgetApplied) return;
    void syncWidget(
      buildSnapshot({ settings, plan, dietLogs, water, weights, workouts, lang: widgetLang, owner, applied: widgetApplied })
    );
  }, [ready, settings, plan, dietLogs, water, weights, workouts, widgetLang, owner, widgetApplied]);
  const [tab, setTab] = useState<TabKey>('home');
  /** Tariflerim hem menüden hem Diyet'ten açılır; geri, geldiği yere döner. */
  const [recipesFrom, setRecipesFrom] = useState<TabKey>('menu');
  const [feedbackFrom, setFeedbackFrom] = useState<TabKey>('menu');
  const openRecipes = (from: TabKey) => {
    setRecipesFrom(from);
    setTab('recipes');
  };
  const insets = useSafeAreaInsets();

  /** Bugünün son su girişi — su hatırlatması buradan sayılır. */
  const lastWaterStamp = useMemo(() => {
    const e = lastEntryToday(water, todayKey());
    return e ? e.at : null;
  }, [water]);

  // Dinlenme bildirimi eylemleri (Yaptım / Atla) için kategori kaydı ve yanıt dinleyicisi
  useEffect(() => {
    void registerWorkoutCategories();
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      handleWorkoutAction(r.actionIdentifier);
    });
    return () => sub.remove();
  }, []);

  // Ayar veya su girişi değiştikçe tüm bildirimleri yeniden kur
  useEffect(() => {
    if (!ready) return;
    let lastWater: Date | null = null;
    if (lastWaterStamp) {
      const [h, m] = lastWaterStamp.split(':').map(Number);
      const d = new Date();
      d.setHours(h, m, 0, 0);
      lastWater = d;
    }
    // Hedefe ulaşıldıysa o gün "su iç" bildirimi gönderilmez
    const goalMet = totalFor(water, todayKey()) >= settings.waterGoalMl;
    syncReminders(settings, lastWater, goalMet);
  }, [ready, settings, lastWaterStamp, water]);

  if (!ready) {
    return (
      <View style={s.loading}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const goTo = (t: string) => {
    if (t === 'recipes') return openRecipes('menu');
    // Bugün ekranından açılan bildirim kutusu yine oraya döner
    if (t === 'feedback') setFeedbackFrom(tab === 'home' ? 'home' : 'menu');
    setTab(t as TabKey);
  };
  const backToMenu = () => setTab('menu');
  const backToHome = () => setTab('home');
  const backToRecords = () => setTab('dataHub');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <TourProvider
        onNavigate={(t) => setTab(t as TabKey)}
        onFinish={() => updateSettings({ tourDoneAt: new Date().toISOString() })}
        avatar={<MiniAvatar />}
      >
        <TourAutoStart done={Boolean(settings.tourDoneAt)} />
      <ScreenTransition key={tab}>
        {tab === 'home' && <HomeScreen goTo={goTo} />}
        {tab === 'chart' && <ChartScreen back={backToHome} />}
        {tab === 'water' && <WaterScreen back={backToHome} />}
        {tab === 'sport' && <SportScreen />}
        {tab === 'diet' && (
          <DietScreen
            onOpenPhoto={() => setTab('foodPhoto')}
            onOpenRecipes={() => openRecipes('diet')}
            onOpenWeekMenu={() => setTab('weekMenu')}
          />
        )}
        {tab === 'weekMenu' && (
          <WeekMenuScreen back={() => setTab('diet')} openRecipes={() => openRecipes('weekMenu')} />
        )}
        {tab === 'weight' && <WeightScreen onBack={backToHome} />}
        {tab === 'menu' && <MenuScreen goTo={goTo} />}
        {tab === 'dataHub' && <DataHubScreen goTo={goTo} back={backToMenu} />}
        {tab === 'data' && <DataScreen back={() => setTab('dataHub')} />}
        {tab === 'measureData' && <MeasureDataScreen back={() => setTab('dataHub')} />}
        {tab === 'notifications' && <NotificationsScreen back={backToMenu} />}
        {tab === 'body' && <BodyScreen />}
        {tab === 'measures' && <MeasureScreen back={backToRecords} />}
        {tab === 'shopping' && <ShoppingScreen back={backToMenu} />}
        {tab === 'recipes' && (
          <RecipesScreen
            back={() => setTab(recipesFrom)}
            backLabel={
              recipesFrom === 'diet' ? t('app.tab.diet') : recipesFrom === 'weekMenu' ? t('rev.wm.title') : undefined
            }
          />
        )}
        {tab === 'foodPhoto' && <FoodPhotoScreen back={backToMenu} />}
        {tab === 'feedback' && (
          <FeedbackScreen
            back={() => setTab(feedbackFrom)}
            backLabel={feedbackFrom === 'home' ? t('app.tab.home') : undefined}
          />
        )}
        {tab === 'achievements' && <AchievementsScreen back={backToMenu} />}
        {tab === 'labs' && <LabsScreen back={backToRecords} />}
        {tab === 'rules' && <RulesScreen back={backToRecords} goTo={goTo} />}
        {tab === 'settings' && <SettingsScreen />}
      </ScreenTransition>


      {/* Yeni kazanılan rozetin kutlaması */}
      <BadgeToast onOpen={() => setTab('achievements')} />

      <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {TABS.map(({ key, labelKey, Icon }) => {
          const active =
            tab === key ||
            (key === 'menu' && MENU_SCREENS.includes(tab) && !(tab === 'recipes' && recipesFrom !== 'menu')) ||
            (key === 'diet' && (tab === 'weekMenu' || (tab === 'recipes' && recipesFrom !== 'menu'))) ||
            (key === 'home' && HOME_SCREENS.includes(tab));
          return (
            <TabButton
              key={key}
              tabKey={key}
              label={t(labelKey)}
              Icon={Icon}
              active={active}
              onPress={() => setTab(key)}
            />
          );
        })}
      </View>

      {/*
        Mini en üstte, sekme çubuğundan sonra: her ekranın üzerinde yüzer.
        Yalnızca burada kuruluyor, yani oturum açıkken ve kurulum bitmişken —
        `Gate` oturumsuz kullanıcıya `LoginScreen`, `Inner` da hiç veri
        girmemiş kullanıcıya `OnboardingScreen` gösteriyor; ikisi de `Shell`'i
        hiç kurmadığı için giriş ve kurulum ekranlarında top görünmez.
      */}
      <Mini openTab={goTo} />
      </TourProvider>
    </View>
  );
}

/** Tanıtım turunu ilk açılışta bir kez başlatır. */
function TourAutoStart({ done }: { done: boolean }) {
  const { start } = useTour();
  // Ref yerine state: geliştirme modunda efektler iki kez çalıştığı için
  // ref ile kurulan koruma turun hiç açılmamasına yol açıyordu.
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (done || started) return;
    const t = setTimeout(() => {
      setStarted(true);
      start();
    }, 600);
    return () => clearTimeout(t);
  }, [done, started, start]);
  return null;
}

/** Sekme düğmesi — tanıtımda aydınlatılabilsin diye kendini kaydeder. */
function TabButton({
  tabKey,
  label,
  Icon,
  active,
  onPress,
}: {
  tabKey: string;
  label: string;
  Icon: React.ComponentType<{ color: string; size?: number }>;
  active: boolean;
  onPress: () => void;
}) {
  const target = useTourTarget('tab.' + tabKey);
  return (
    <View {...target} style={s.tab}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [{ alignItems: 'center', gap: 3 }, pressed && { opacity: 0.6 }]}
      >
        <Icon color={active ? colors.accent : colors.textFaint} size={22} />
        <Text style={[s.tabLabel, active && { color: colors.accent, fontWeight: '700' }]}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

/**
 * Oturum yoksa giriş ekranı, varsa uygulama.
 *
 * Tema anahtarı burada, StoreProvider'ın *altında* duruyor. Eskiden kök
 * görünümdeydi: görünüm değişince `StoreProvider` de sökülüp yeniden
 * kuruluyor, henüz diske yazılmamış ayarlar kayboluyordu. Kurulumun son adımı
 * tema seçimi olduğu için "Seni tanıyalım" iki kez açılıyordu — kullanıcı
 * doldurup bitiriyor, tema uygulanıyor, depo sıfırdan okuyor ve `onboardedAt`
 * henüz yazılmadığı için akış baştan başlıyordu.
 */
function Gate() {
  const { ready, user, recovering } = useAuth();
  const { key: themeKey } = useTheme();
  // Dil değişince ağaç yeniden kurulur ki her `t()` çağrısı yeni dille çalışsın.
  // Sağlayıcılar (oturum, depo) bu anahtarın üstünde kaldığı için veri kaybolmaz.
  const { lang } = useLang();
  const key = `${themeKey}:${lang}`;

  if (!ready) {
    return (
      <View style={s.loading}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (!user) {
    return (
      <View key={key} style={{ flex: 1 }}>
        <LoginScreen />
      </View>
    );
  }

  if (recovering) {
    return (
      <View key={key} style={{ flex: 1 }}>
        <NewPasswordScreen />
      </View>
    );
  }

  return (
    <StoreProvider>
      <View key={key} style={{ flex: 1 }}>
        <Inner />
      </View>
    </StoreProvider>
  );
}

/**
 * Tema yüklenene kadar hiçbir şey çizilmez, yoksa kullanıcı bir an
 * varsayılan maviyi görür. Stil tablolarını tazeleyen `key` artık burada
 * değil, `Gate` içinde: oturum ve depo sağlayıcıları görünüm değişiminde
 * ayakta kalmalı.
 */
function Root() {
  const { ready, palette } = useTheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#0B1220' }} />;
  return (
    <AuthProvider>
      {/* Saat ve simgeler zeminin tersi olmalı; açık temada koyu */}
      <StatusBar style={palette.scheme === 'light' ? 'dark' : 'light'} />
      <ErrorBoundary>
        <Gate />
      </ErrorBoundary>
      <AlertHost />
    </AuthProvider>
  );
}

export default function App() {
  useAutoUpdate();
  return (
    <SafeAreaProvider>
      <LangProvider>
        <ThemeProvider>
          <Root />
        </ThemeProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}

const s = themedStyles((colors) => ({
  loading: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.bgElevated,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 9,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  tabLabel: { color: colors.textFaint, fontSize: 10, fontWeight: '600' },
}));
