import { StyleSheet, ScrollView, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import { BADGE_DEFINITIONS } from '@/constants/badges';
import { Leaderboard } from '@/components/leaderboard';

export default function BadgesScreen() {
  const { t } = useTranslation();
  const { unlockedBadges } = useUserData();
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const isDark = useColorScheme() === 'dark';

  const bgColor = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  const unlockedCount = BADGE_DEFINITIONS.filter((b) => unlockedBadges.has(b.id)).length;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgColor }]}>
      <ScrollView
        style={[styles.scrollView, { backgroundColor: bgColor }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <ThemedText type="title" style={[styles.title, { color: heading }]}>⭐ {t('tab_badges')}</ThemedText>
            <ThemedText style={styles.subtitle}>
              {unlockedCount} / {BADGE_DEFINITIONS.length} earned
            </ThemedText>
          </View>
          <TouchableOpacity
            style={[styles.leaderboardButton, { backgroundColor: isDark ? WunderGrowColors.borderDark : WunderGrowColors.pastelLight, borderColor: cardBorder }]}
            onPress={() => setShowLeaderboard(true)}
          >
            <Ionicons name="trophy" size={24} color={WunderGrowColors.primaryDark} />
          </TouchableOpacity>
        </View>

        <Leaderboard
          visible={showLeaderboard}
          onClose={() => setShowLeaderboard(false)}
        />

        <View style={styles.grid}>
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = unlockedBadges.has(badge.id);
            return (
              <View
                key={badge.id}
                style={[styles.badgeCard, { backgroundColor: cardBg, borderColor: cardBorder }, !unlocked && styles.badgeLocked, !unlocked && isDark && { backgroundColor: WunderGrowColors.bgDark }]}
              >
                <ThemedText style={styles.badgeEmoji}>{badge.emoji}</ThemedText>
                <ThemedText style={[styles.badgeName, { color: heading }, !unlocked && styles.badgeNameLocked]}>
                  {badge.name}
                </ThemedText>
                <ThemedText style={styles.badgeDesc}>{badge.description}</ThemedText>
                {!unlocked && (
                  <ThemedText style={styles.lockIcon}>🔒</ThemedText>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: WunderGrowColors.pastelBg,
  },
  scrollView: { flex: 1 },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  title: { color: WunderGrowColors.primaryDark },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  subtitle: {
    color: WunderGrowColors.primary,
    marginTop: 4,
    fontFamily: 'Nunito_600SemiBold',
  },
  leaderboardButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: WunderGrowColors.pastelLight,
    borderWidth: 1.5,
    borderColor: WunderGrowColors.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    overflow: 'visible',
  },
  badgeCard: {
    width: '48%',
    borderRadius: 20,
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 12,
    marginBottom: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: WunderGrowColors.cardBorder,
    backgroundColor: WunderGrowColors.cardBg,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    overflow: 'visible',
  },
  badgeLocked: {
    opacity: 0.5,
    backgroundColor: WunderGrowColors.pastelLight,
  },
  badgeEmoji: {
    fontSize: 40,
    lineHeight: 52,
    marginBottom: 8,
    textAlign: 'center',
  },
  badgeName: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    textAlign: 'center',
    color: WunderGrowColors.primaryDark,
  },
  badgeNameLocked: {
    color: WunderGrowColors.lockedText,
  },
  badgeDesc: {
    fontSize: 12,
    color: WunderGrowColors.primary,
    textAlign: 'center',
    marginTop: 4,
    fontFamily: 'Nunito_400Regular',
  },
  lockIcon: {
    position: 'absolute',
    top: 10,
    right: 10,
    fontSize: 16,
  },
});