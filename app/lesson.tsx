import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { CoinRewardModal } from '@/components/coin-reward-modal';
import { FullScreenImageModal } from '@/components/full-screen-image-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSoundEnabled } from '@/hooks/use-sound-enabled';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import type { LessonContent } from '@/types';

import modulesData from '@/data/modules.json';
import type { ModulesData } from '@/types';

// ── Map module prefix → header image ──
const MODULE_IMAGES: Record<string, any> = {
  mod1: require('@/assets/images/Lifecycle.png'),
  mod2: require('@/assets/images/larvae.png'),
  mod3: require('@/assets/images/pupae.png'),
  mod4: require('@/assets/images/beetle.png'),
  mod5: require('@/assets/images/Adult Beetle.png'),
  mod6: require('@/assets/images/Container Profile.png'),
};

function getModulePrefix(levelId: string) {
  const m = levelId.match(/^(mod\d+)/);
  return m ? m[1] : 'mod1';
}

export default function LessonScreen() {
  const { levelId, contentJson, coins: coinsParam, initialPage } = useLocalSearchParams<{
    levelId: string;
    contentJson: string;
    coins: string;
    initialPage?: string;
  }>();
  const router = useRouter();
  const { t } = useTranslation();
  const { addCoins, markLevelComplete } = useUserData();
  const soundEnabled = useSoundEnabled();
  const isDark = useColorScheme() === 'dark';

  const prefix = getModulePrefix(levelId);
  const accent = WunderGrowColors.primary;
  const heroImage = MODULE_IMAGES[prefix] || null;

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const body = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDeep;

  const [currentPage, setCurrentPage] = useState(0);
  const [showCoinModal, setShowCoinModal] = useState(false);
  const [timeLeft, setTimeLeft] = useState(5);
  const [imageExpanded, setImageExpanded] = useState(false);

  const coinValue = Number(coinsParam) || 0;

  useEffect(() => {
    if (initialPage) {
      const pageIndex = parseInt(initialPage, 10);
      if (!isNaN(pageIndex)) {
        setCurrentPage(pageIndex);
      }
    }
  }, [initialPage]);

  // Handle timer
  useEffect(() => {
    setTimeLeft(5);
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [currentPage]);

  let content: LessonContent | null = null;
  try {
    if (contentJson) {
      content = JSON.parse(contentJson);
    } else if (levelId) {
      const data = modulesData as ModulesData;
      for (const mod of data.modules) {
        const level = mod.levels.find(l => l.id === levelId);
        if (level && level.type === 'lesson') {
          content = level.content as LessonContent;
          break;
        }
      }
    }
  } catch (err) {
    console.log('[Lesson] failed to parse/find content:', err);
  }

  if (!content) {
    return (
      <ThemedView style={[styles.container, { backgroundColor: bgColor }]}>
        <ThemedText>{t('lesson_error')}</ThemedText>
      </ThemedView>
    );
  }

  const pages = content.pages;
  const page = pages[currentPage];
  const isLastPage = currentPage === pages.length - 1;

  const markComplete = async () => {
    await markLevelComplete(levelId);
    if (coinValue > 0) await addCoins(coinValue, levelId);
  };

  const handleNext = async () => {
    if (timeLeft > 0) return;
    if (soundEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isLastPage) {
      await markComplete();
      if (coinValue > 0) {
        setShowCoinModal(true);
      } else {
        router.back();
      }
    } else {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleCoinDismiss = () => {
    setShowCoinModal(false);
    router.back();
  };

  return (
    <View style={[styles.screen, { backgroundColor: bgColor }]}>

      {/* ── Accent header strip with image ── */}
      <View style={[styles.header, { backgroundColor: accent }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
          <ThemedText style={styles.headerBack}>← Back</ThemedText>
        </TouchableOpacity>
        <ThemedText style={styles.headerTitle} numberOfLines={1}>
          {page.title}
        </ThemedText>
        {heroImage ? (
          <TouchableOpacity
            style={styles.headerThumb}
            onPress={() => setImageExpanded(true)}
            activeOpacity={0.8}
          >
            <Image source={heroImage} style={styles.headerThumbImg} resizeMode="contain" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      {/* ── Progress dots ── */}
      <View style={[styles.progressBar, { backgroundColor: isDark ? accent + '20' : accent + '12' }]}>
        {pages.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: isDark ? WunderGrowColors.borderDark : '#e0e0e0' },
              i < currentPage && { backgroundColor: accent, opacity: 0.45, width: 10, borderRadius: 5 },
              i === currentPage && { backgroundColor: accent, width: 24, borderRadius: 5 },
            ]}
          />
        ))}
      </View>

      {/* ── Scrollable lesson content ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title row with thumbnail */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <ThemedText style={[styles.pageLabel, { color: accent }]}>
                Page {currentPage + 1} of {pages.length}
              </ThemedText>
              <ThemedText type="subtitle" style={[styles.pageTitle, { color: heading }]}>
                {page.title}
              </ThemedText>
            </View>
            {heroImage && (
              <TouchableOpacity
                style={[styles.thumbWrap, { backgroundColor: accent + '18' }]}
                onPress={() => setImageExpanded(true)}
                activeOpacity={0.8}
              >
                <Image source={heroImage} style={styles.thumb} resizeMode="contain" />
              </TouchableOpacity>
            )}
          </View>

          {/* Divider */}
          <View style={[styles.divider, { backgroundColor: cardBorder }]} />

          {/* Body text */}
          <ThemedText style={[styles.pageBody, { color: body }]}>
            {page.body}
          </ThemedText>
        </View>

        {/* Hint banner */}
        {coinValue > 0 && (
          <View style={[styles.hintBanner, { backgroundColor: isDark ? WunderGrowColors.accentBgDark : WunderGrowColors.accentSoft }]}>
            <ThemedText style={styles.hintText}>
              🪙 Complete this lesson to earn {coinValue} coins!
            </ThemedText>
          </View>
        )}
      </ScrollView>

      {/* ── Fixed bottom bar ── */}
      <View style={[styles.footer, { backgroundColor: bgColor, borderTopColor: cardBorder }]}>
        <TouchableOpacity
          style={[styles.nextButton, { backgroundColor: accent }, timeLeft > 0 && styles.buttonDisabled]}
          onPress={handleNext}
          disabled={timeLeft > 0}
          activeOpacity={0.8}
        >
          <ThemedText style={styles.nextButtonText}>
            {isLastPage ? t('btn_finish') : t('btn_next')}
            {timeLeft > 0 ? ` (${timeLeft}s)` : ''}
          </ThemedText>
        </TouchableOpacity>
      </View>

      <CoinRewardModal visible={showCoinModal} coins={coinValue} onDismiss={handleCoinDismiss} />
      <FullScreenImageModal
        visible={imageExpanded}
        source={heroImage}
        onClose={() => setImageExpanded(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, padding: 24, paddingTop: 16 },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingBottom: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  headerBack: { color: '#fff', fontSize: 15, fontFamily: 'Nunito_600SemiBold' },
  headerTitle: {
    flex: 1,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
    textAlign: 'center',
  },
  headerThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerThumbImg: { width: '100%', height: '100%' },

  // ── Progress dots ──
  progressBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },

  // ── Content ──
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },

  card: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  pageLabel: {
    fontSize: 12,
    fontFamily: 'Nunito_700Bold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  pageTitle: {
    lineHeight: 28,
  },
  thumbWrap: {
    width: 80,
    height: 80,
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumb: { width: '85%', height: '85%' },
  divider: {
    height: 1,
    marginBottom: 16,
  },
  pageBody: {
    fontSize: 16,
    lineHeight: 28,
    fontFamily: 'Nunito_400Regular',
  },

  // ── Hint banner ──
  hintBanner: {
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
    alignItems: 'center',
  },
  hintText: {
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
    color: WunderGrowColors.primaryDark,
  },

  // ── Footer ──
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
    borderTopWidth: 1,
  },
  nextButton: {
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
