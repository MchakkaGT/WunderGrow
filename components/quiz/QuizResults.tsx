import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';

interface Props {
  score: number;
  total: number;
  accentColor?: string;
  onBack: () => void;
}

function getStars(pct: number) {
  if (pct >= 100) return 3;
  if (pct >= 67) return 2;
  if (pct >= 33) return 1;
  return 0;
}

function getRingColor(pct: number, accent: string) {
  if (pct >= 100) return WunderGrowColors.accent;
  if (pct >= 67) return WunderGrowColors.correct;
  if (pct >= 33) return accent;
  return WunderGrowColors.incorrect;
}

export function QuizResults({ score, total, accentColor = WunderGrowColors.primary, onBack }: Props) {
  const { t } = useTranslation();
  const dark = useColorScheme() === 'dark';

  const pct      = total > 0 ? Math.round((score * 100) / total) : 0;
  const stars    = getStars(pct);
  const ringColor = getRingColor(pct, accentColor);
  const emoji    = pct >= 100 ? '🎉' : pct >= 50 ? '👏' : '💪';
  const message  = pct >= 100 ? t('quiz_perfect') : pct >= 50 ? t('quiz_good_effort') : t('quiz_keep_practising');

  const screenBg     = dark ? WunderGrowColors.bgDark : WunderGrowColors.white;
  const titleColor   = dark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const fractionColor = dark ? '#888'   : '#888';
  const messageColor = dark ? '#aaa'    : '#555';
  const ringTrackBg  = dark ? WunderGrowColors.borderDark : '#f0f0f0';

  return (
    <View style={[styles.screen, { backgroundColor: screenBg }]}>
      <View style={styles.inner}>
        <ThemedText style={styles.emoji}>{emoji}</ThemedText>

        <ThemedText type="title" style={[styles.title, { color: titleColor }]}>
          {t('quiz_complete')}
        </ThemedText>

        {/* Score ring */}
        <View style={[styles.ringTrack, { backgroundColor: ringTrackBg }]}>
          <View style={[styles.scoreRing, { borderColor: ringColor }]}>
            <ThemedText style={[styles.scorePct, { color: ringColor }]}>{pct}%</ThemedText>
            <ThemedText style={[styles.scoreFraction, { color: fractionColor }]}>
              {score} / {total}
            </ThemedText>
          </View>
        </View>

        {/* Stars */}
        <View style={styles.starsRow}>
          {[1, 2, 3].map(n => (
            <ThemedText key={n} style={[styles.star, n <= stars && styles.starFilled]}>★</ThemedText>
          ))}
        </View>

        <ThemedText style={[styles.message, { color: messageColor }]}>{message}</ThemedText>

        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: ringColor }]}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <ThemedText style={styles.backButtonText}>{t('btn_back_modules')}</ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  inner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 20,
  },
  emoji: { fontSize: 56 },
  title: { textAlign: 'center' },

  ringTrack: {
    width: 180,
    height: 180,
    borderRadius: 90,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreRing: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scorePct:      { fontSize: 40, fontWeight: '800', lineHeight: 44 },
  scoreFraction: { fontSize: 16, fontWeight: '600' },

  starsRow: { flexDirection: 'row', gap: 8 },
  star:       { fontSize: 36, color: '#444' },
  starFilled: { color: WunderGrowColors.accent },

  message: { fontSize: 20, textAlign: 'center', fontWeight: '500' },

  backButton: {
    paddingHorizontal: 40,
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  backButtonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
