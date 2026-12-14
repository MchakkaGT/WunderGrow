import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WunderGrowColors } from '@/constants/theme';
import { useSoundEnabled } from '@/hooks/use-sound-enabled';
import type { MatchingContent } from '@/types';

interface MatchingProps {
  content: MatchingContent;
  onComplete: () => void;
  onBack: () => void;
}

export function Matching({ content, onComplete, onBack }: MatchingProps) {
  const router = useRouter();
  const soundEnabled = useSoundEnabled();
  
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);

  const [needsReview, setNeedsReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  const allMatched = matched.size === content.pairs.length;

  // build lookup: left text -> pair id, right text -> pair id
  const pairById = Object.fromEntries(content.pairs.map((p) => [p.id, p]));

  // shuffled right-side items (stable via useMemo-like approach with useState)
  const [rightOrder] = useState(() =>
    [...content.pairs].sort(() => Math.random() - 0.5).map((p) => p.id)
  );

  const handleLeftPress = (pairId: string) => {
    if (matched.has(pairId) || needsReview) return;
    setWrongPair(null);
    setSelectedLeft(pairId === selectedLeft ? null : pairId);
  };

  const handleRightPress = (pairId: string) => {
    if (!selectedLeft || matched.has(pairId) || needsReview) return;
    if (selectedLeft === pairId) {
      if (soundEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // correct match
      setMatched(new Set([...matched, pairId]));
      setSelectedLeft(null);
      setWrongPair(null);
    } else {
      if (soundEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // wrong match
      setWrongPair({ left: selectedLeft, right: pairId });
      setNeedsReview(true);
      setHasReviewed(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle" style={styles.instruction}>{content.instruction}</ThemedText>

      <ThemedView style={styles.columns}>
        <ThemedView style={styles.column}>
          {content.pairs.map((pair) => {
            const isMatched = matched.has(pair.id);
            const isSelected = selectedLeft === pair.id;
            const isWrong = wrongPair?.left === pair.id;
            return (
              <TouchableOpacity
                key={pair.id}
                style={[
                  styles.card,
                  isMatched && styles.cardMatched,
                  isSelected && styles.cardSelected,
                  isWrong && styles.cardWrong,
                ]}
                onPress={() => handleLeftPress(pair.id)}
                disabled={isMatched || needsReview}
              >
                <ThemedText style={[styles.cardText, isMatched && styles.cardTextMatched]}>
                  {pair.left}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ThemedView>

        <ThemedView style={styles.column}>
          {rightOrder.map((pairId) => {
            const pair = pairById[pairId];
            const isMatched = matched.has(pairId);
            const isWrong = wrongPair?.right === pairId;
            return (
              <TouchableOpacity
                key={pairId}
                style={[
                  styles.card,
                  isMatched && styles.cardMatched,
                  isWrong && styles.cardWrong,
                ]}
                onPress={() => handleRightPress(pairId)}
                disabled={isMatched || needsReview}
              >
                <ThemedText style={[styles.cardText, isMatched && styles.cardTextMatched]}>
                  {pair.right}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ThemedView>
      </ThemedView>

      {allMatched && (
        <TouchableOpacity style={styles.button} onPress={onComplete}>
          <ThemedText style={styles.buttonText}>Continue</ThemedText>
        </TouchableOpacity>
      )}

      {needsReview && wrongPair && (
        <View style={styles.reviewContainer}>
          <ThemedText style={styles.feedbackText}>
            That's not quite right. Review the module for the correct answer!
          </ThemedText>
          <TouchableOpacity 
            style={[styles.button, !hasReviewed && styles.buttonDark]} 
            onPress={() => {
              if (!hasReviewed) {
                const pairData = pairById[wrongPair.left];
                if (pairData?.reviewLevelId) {
                  router.push({
                    pathname: '/lesson',
                    params: { 
                      levelId: pairData.reviewLevelId,
                      initialPage: pairData.reviewPageIndex?.toString() || '0'
                    }
                  });
                  setHasReviewed(true);
                } else {
                  setHasReviewed(true);
                }
              } else {
                setWrongPair(null);
                setSelectedLeft(null);
                setNeedsReview(false);
                setHasReviewed(false);
              }
            }}
          >
            <ThemedText style={styles.buttonText}>
              {!hasReviewed ? "Review Module" : "Try Again"}
            </ThemedText>
          </TouchableOpacity>
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 16,
  },
  instruction: {
    color: WunderGrowColors.primaryDark,
    marginBottom: 20,
    fontFamily: 'Nunito_600SemiBold',
  },
  columns: {
    flexDirection: 'row',
    gap: 12,
    flex: 1,
  },
  column: {
    flex: 1,
    gap: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  cardSelected: {
    borderColor: WunderGrowColors.primary,
    backgroundColor: WunderGrowColors.correctSoft,
  },
  cardMatched: {
    borderColor: WunderGrowColors.correct,
    backgroundColor: WunderGrowColors.pastelLight,
  },
  cardWrong: {
    borderColor: WunderGrowColors.incorrect,
    backgroundColor: WunderGrowColors.incorrectSoft,
  },
  cardText: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 13,
    textAlign: 'center',
    color: WunderGrowColors.primaryDark,
  },
  cardTextMatched: {
    color: WunderGrowColors.correct,
  },
  button: {
    backgroundColor: WunderGrowColors.primary,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  buttonDark: {
    backgroundColor: WunderGrowColors.primaryDark,
  },
  buttonText: {
    color: WunderGrowColors.white,
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
  },
  reviewContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 2,
    borderColor: WunderGrowColors.cardBorder,
  },
  feedbackText: {
    fontSize: 16,
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.incorrect,
    marginBottom: 8,
    lineHeight: 22,
    textAlign: 'center',
  },
});
