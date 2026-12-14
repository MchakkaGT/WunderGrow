import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, ScrollView, TouchableOpacity, View, Dimensions, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getModules } from '@/services/firebase';   // ← replaces: import modulesData from '@/data/modules.json'
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import type { TranslationKey } from '@/i18n/translations';

const MODULE_KEYS: Record<string, TranslationKey> = {
  'mod-1': 'mod1_title',
  'mod-2': 'mod2_title',
  'mod-3': 'mod3_title',
  'mod-4': 'mod4_title',
  'mod-5': 'mod5_title',
  'mod-6': 'mod6_title',
};

const LEVEL_KEYS: Record<string, TranslationKey> = {
  'mod1-L1': 'mod1_L1_title',
  'mod1-L2': 'mod1_L2_title',
  'mod1-Q1': 'mod1_Q1_title',
  'mod2-L1': 'mod2_L1_title',
  'mod2-L2': 'mod2_L2_title',
  'mod2-Q1': 'mod2_Q1_title',
  'mod3-L1': 'mod3_L1_title',
  'mod3-L2': 'mod3_L2_title',
  'mod3-Q1': 'mod3_Q1_title',
  'mod4-L1': 'mod4_L1_title',
  'mod4-L2': 'mod4_L2_title',
  'mod4-Q1': 'mod4_Q1_title',
  'mod5-L1': 'mod5_L1_title',
  'mod5-L2': 'mod5_L2_title',
  'mod5-Q1': 'mod5_Q1_title',
  'mod6-L1': 'mod6_L1_title',
  'mod6-L2': 'mod6_L2_title',
  'mod6-Q1': 'mod6_Q1_title',
};

const { width: SW, height: SH } = Dimensions.get('window');

// ── Crawling bug ──────────────────────────────────────────────────────────────
interface CrawlingBugProps {
  emoji: string;
  delay: number;
  duration: number;
  yPct: number;
  reverse?: boolean;
  size?: number;
}

function CrawlingBug({ emoji, delay, duration, yPct, reverse, size = 22 }: CrawlingBugProps) {
  const dims = Dimensions.get('window');
  const translateX = useRef(new Animated.Value(reverse ? dims.width + 30 : -30)).current;
  const wiggle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const crawl = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(translateX, { toValue: reverse ? -30 : dims.width + 30, duration, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(translateX, { toValue: reverse ? dims.width + 30 : -30, duration: 0, useNativeDriver: true }),
      ]),
    );
    const wiggleAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(wiggle, { toValue: 6, duration: 400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: -6, duration: 400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    crawl.start();
    wiggleAnim.start();
    return () => { crawl.stop(); wiggleAnim.stop(); };
  }, []);

  return (
    <Animated.Text style={[styles.crawlingBug, { top: (yPct / 100) * dims.height, fontSize: size, transform: [{ translateX }, { translateY: wiggle }, { scaleX: reverse ? -1 : 1 }] }]}>
      {emoji}
    </Animated.Text>
  );
}

// ── Module card bugs ──────────────────────────────────────────────────────────
function seededRandom(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = ((h << 5) - h + seed.charCodeAt(i)) | 0;
  return () => { h = (h * 16807 + 0) % 2147483647; return (h & 0x7fffffff) / 2147483647; };
}

const REWARD_BUGS = ['🪲', '🐛', '🐜', '🦗', '🪳', '🐞', '🕷️'];

function ModuleCardBugs({ moduleId, completedCount }: { moduleId: string; completedCount: number }) {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const rand = seededRandom(moduleId);
  const count = Math.min(completedCount * 2, 8);
  const bugs = Array.from({ length: count }, () => ({
    emoji: REWARD_BUGS[Math.floor(rand() * REWARD_BUGS.length)],
    top: 5 + rand() * 85,
    left: 3 + rand() * 90,
    rotation: Math.floor(rand() * 360),
    size: 14 + Math.floor(rand() * 10),
  }));

  useEffect(() => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start();
  }, []);

  if (completedCount === 0) return null;

  return (
    <>
      {bugs.map((bug, i) => (
        <Animated.Text key={`mbug-${moduleId}-${i}`} style={{ position: 'absolute', top: `${bug.top}%`, left: `${bug.left}%`, fontSize: bug.size, transform: [{ scale: scaleAnim }, { rotate: `${bug.rotation}deg` }], zIndex: 1, opacity: 0.8 }}>
          {bug.emoji}
        </Animated.Text>
      ))}
    </>
  );
}

// ── Level connector ───────────────────────────────────────────────────────────
function LevelConnector({ showBeetle }: { showBeetle: boolean }) {
  return (
    <View style={styles.connectorWrap}>
      {showBeetle ? (
        <ThemedText style={styles.beetleEmoji}>🪲</ThemedText>
      ) : (
        <View style={styles.connectorDots}>
          <View style={styles.dot} />
          <View style={styles.dot} />
          <View style={styles.dot} />
        </View>
      )}
    </View>
  );
}

const MODULE_IMAGES: Record<string, any> = {
  'mod-1': require('@/assets/images/Lifecycle.png'),
  'mod-2': require('@/assets/images/larvae.png'),
  'mod-3': require('@/assets/images/pupae.png'),
  'mod-4': require('@/assets/images/beetle.png'),
  'mod-5': require('@/assets/images/Adult Beetle.png'),
  'mod-6': require('@/assets/images/Container Profile.png'),
};

// ── Main screen ───────────────────────────────────────────────────────────────
export default function ModulesScreen() {
  const { userData, loading: userLoading } = useUserData();
  const router = useRouter();
  const { t } = useTranslation();
  const isDark = useColorScheme() === 'dark';

  // Remote modules state — replaces the static `modulesData` import
  const [modulesData, setModulesData] = useState<{ modules: any[] } | null>(null);
  const [modulesLoading, setModulesLoading] = useState(true);
  const [modulesError, setModulesError] = useState<string | null>(null);

  useEffect(() => {
    getModules()
      .then((data) => {
        setModulesData(data);
        setModulesLoading(false);
      })
      .catch((err) => {
        console.log('[Modules] Failed to load from Firebase:', err);
        setModulesError('Failed to load modules. Please check your connection.');
        setModulesLoading(false);
      });
  }, []);

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  const completedLevels = new Set(Object.keys(userData?.completedLevels || {}));

  const handleLevelPress = (levelId: string, type: string, content: any, coins: number) => {
    const contentJson = JSON.stringify(content);
    const coinsStr = String(coins);
    if (type === 'quiz') {
      router.push({ pathname: '/quiz', params: { levelId, contentJson, coins: coinsStr } });
    } else if (type === 'drag_drop' || type === 'matching') {
      router.push({ pathname: '/interactive', params: { levelId, contentJson, coins: coinsStr, interactiveType: type } });
    } else {
      router.push({ pathname: '/lesson', params: { levelId, contentJson, coins: coinsStr } });
    }
  };

  if (userLoading || modulesLoading) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered, { backgroundColor: bgColor }]}>
        <ActivityIndicator size="large" color={WunderGrowColors.primary} />
      </SafeAreaView>
    );
  }

  if (modulesError || !modulesData) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered, { backgroundColor: bgColor }]}>
        <ThemedText style={{ textAlign: 'center', padding: 24, color: '#666' }}>
          {modulesError ?? 'No modules available.'}
        </ThemedText>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgColor }]} edges={['top', 'left', 'right']}>
      <CrawlingBug emoji="🪲" delay={0} duration={14000} yPct={5} size={26} />
      <CrawlingBug emoji="🐛" delay={2000} duration={18000} yPct={15} reverse size={22} />
      <CrawlingBug emoji="🦗" delay={8000} duration={16000} yPct={22} reverse size={24} />
      <CrawlingBug emoji="🐜" delay={5000} duration={11000} yPct={32} size={20} />
      <CrawlingBug emoji="🪳" delay={3000} duration={20000} yPct={42} size={22} />
      <CrawlingBug emoji="🪲" delay={6000} duration={17000} yPct={50} size={24} reverse />
      <CrawlingBug emoji="🐜" delay={1000} duration={12000} yPct={58} reverse size={18} />
      <CrawlingBug emoji="🦗" delay={9000} duration={15000} yPct={65} size={22} />
      <CrawlingBug emoji="🪳" delay={4000} duration={19000} yPct={72} reverse size={26} />
      <CrawlingBug emoji="🐛" delay={10000} duration={13000} yPct={80} reverse size={20} />
      <CrawlingBug emoji="🪲" delay={11000} duration={16000} yPct={87} size={22} reverse />
      <CrawlingBug emoji="🐛" delay={7000} duration={14000} yPct={94} size={20} />

      <ScrollView style={[styles.scrollView, { backgroundColor: 'transparent' }]} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <ThemedText type="title" style={[styles.title, { color: heading }]}>📚 {t('tab_modules')}</ThemedText>
        <ThemedText style={styles.subtitle}>{t('modules_subtitle')}</ThemedText>

        {modulesData.modules.map((module) => {
          let previousLevelId: string | null = null;
          const completedInModule = module.levels.filter((l: any) => completedLevels.has(l.id)).length;
          const modAccent = WunderGrowColors.primary;
          const modImage = MODULE_IMAGES[module.id];
          const progressPct = module.levels.length > 0
            ? Math.round((completedInModule / module.levels.length) * 100)
            : 0;

          return (
            <View key={module.id} style={[styles.moduleSection, { backgroundColor: cardBg, borderColor: cardBorder }]}>
              <ModuleCardBugs moduleId={module.id} completedCount={completedInModule} />

              <View style={[styles.moduleBanner, { backgroundColor: modAccent }]}>
                {modImage && (
                  <View style={styles.moduleBannerImgWrap}>
                    <Image source={modImage} style={styles.moduleBannerImg} resizeMode="contain" />
                  </View>
                )}
                <View style={styles.moduleBannerText}>
                  <ThemedText style={styles.moduleBannerTitle}>
                    {MODULE_KEYS[module.id] ? t(MODULE_KEYS[module.id]) : module.title}
                  </ThemedText>
                  <ThemedText style={styles.moduleBannerProgress}>
                    {completedInModule}/{module.levels.length} complete
                  </ThemedText>
                </View>
              </View>

              <View style={[styles.moduleProgressTrack, { backgroundColor: isDark ? WunderGrowColors.borderDark : modAccent + '20' }]}>
                <View style={[styles.moduleProgressFill, { backgroundColor: modAccent, width: `${progressPct}%` }]} />
              </View>

              {module.levels.map((level: any, levelIndex: number) => {
                const isCompleted = completedLevels.has(level.id);
                const isUnlocked = previousLevelId === null || completedLevels.has(previousLevelId);
                const isEven = levelIndex % 2 === 0;
                const isCurrentLevel = isUnlocked && !isCompleted;
                const showConnector = levelIndex > 0;

                const elements: React.ReactNode[] = [];

                if (showConnector) {
                  elements.push(
                    <LevelConnector key={`connector-${level.id}`} showBeetle={isCurrentLevel} />
                  );
                }

                elements.push(
                  <TouchableOpacity
                    key={level.id}
                    style={[
                      styles.levelButton,
                      isEven ? styles.levelLeft : styles.levelRight,
                      isCompleted ? styles.levelCompleted : isUnlocked ? styles.levelCurrent : styles.levelLocked,
                    ]}
                    onPress={() => isUnlocked && handleLevelPress(level.id, level.type, level.content, isCompleted ? 0 : (level.coins ?? 0))}
                    disabled={!isUnlocked}
                    activeOpacity={isUnlocked ? 0.7 : 1}
                  >
                    <View style={styles.levelContent}>
                      <ThemedText style={styles.levelIconLeft}>
                        {isCompleted ? '✅' : !isUnlocked ? '🔒' : '▶️'}
                      </ThemedText>
                      <ThemedText
                        style={[styles.levelText, !isUnlocked && styles.levelTextLocked]}
                        numberOfLines={2}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                      >
                        {LEVEL_KEYS[level.id] ? t(LEVEL_KEYS[level.id]) : level.title}
                      </ThemedText>
                      <ThemedText style={styles.levelIconRight}>
                        {level.type === 'quiz' ? '📝' : level.type === 'drag_drop' ? '🔀' : level.type === 'matching' ? '🔗' : '📖'}
                      </ThemedText>
                    </View>
                  </TouchableOpacity>
                );

                previousLevelId = level.id;
                return elements;
              })}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const BUTTON_MAX_WIDTH = Math.min(SW * 0.75, 280);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: WunderGrowColors.pastelBg },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 100, maxWidth: 400, width: '100%', alignSelf: 'center' },
  centered: { justifyContent: 'center', alignItems: 'center' },
  title: { color: WunderGrowColors.primaryDark, marginBottom: 4 },
  subtitle: { color: WunderGrowColors.primary, marginTop: 0, marginBottom: 20, fontFamily: 'Nunito_600SemiBold' },
  moduleSection: { marginBottom: 20, backgroundColor: WunderGrowColors.cardBg, borderRadius: 20, paddingHorizontal: 14, paddingTop: 16, paddingBottom: 12, borderWidth: 1.5, borderColor: WunderGrowColors.cardBorder, shadowColor: '#000000', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 3, overflow: 'visible' },
  moduleHeader: { fontSize: 17, fontFamily: 'Nunito_700Bold', color: WunderGrowColors.primaryDark, marginBottom: 10, textAlign: 'center' },
  moduleBanner: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 12, marginBottom: 6, gap: 12 },
  moduleBannerImgWrap: { width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  moduleBannerImg: { width: '85%', height: '85%' },
  moduleBannerText: { flex: 1 },
  moduleBannerTitle: { color: '#fff', fontSize: 16, fontFamily: 'Nunito_700Bold' },
  moduleBannerProgress: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontFamily: 'Nunito_600SemiBold', marginTop: 2 },
  moduleProgressTrack: { height: 6, borderRadius: 3, marginHorizontal: 4, marginBottom: 12, overflow: 'hidden' },
  moduleProgressFill: { height: '100%', borderRadius: 3 },
  connectorWrap: { alignItems: 'center', justifyContent: 'center', height: 40, marginVertical: 4 },
  connectorDots: { flexDirection: 'column', alignItems: 'center', gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: WunderGrowColors.pastelMid },
  beetleEmoji: { fontSize: 28, lineHeight: 38 },
  levelButton: { maxWidth: BUTTON_MAX_WIDTH, width: '90%', paddingVertical: 12, paddingHorizontal: 12, borderRadius: 16, marginBottom: 4, zIndex: 2 },
  levelLeft: { alignSelf: 'flex-start', marginLeft: 16 },
  levelRight: { alignSelf: 'flex-end', marginRight: 16 },
  levelCurrent: { backgroundColor: WunderGrowColors.primary, shadowColor: WunderGrowColors.primary, shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  levelCompleted: { backgroundColor: WunderGrowColors.primaryDark },
  levelLocked: { backgroundColor: WunderGrowColors.locked },
  levelContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingHorizontal: 2, gap: 6 },
  levelIconLeft: { fontSize: 14 },
  levelIconRight: { fontSize: 14 },
  levelText: { color: WunderGrowColors.white, fontFamily: 'Nunito_600SemiBold', fontSize: 14, textAlign: 'center', flex: 1 },
  levelTextLocked: { color: WunderGrowColors.lockedText },
  crawlingBug: { position: 'absolute', zIndex: 0, opacity: 0.7 },
});