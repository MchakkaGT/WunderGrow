import { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withSpring,
  withTiming,
  withDelay,
  runOnJS,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';

interface HarvestBurstProps {
  visible: boolean;
  coins: number;
  xp: number;
  golden: boolean;
  onDone: () => void;
}

/**
 * Quick celebration burst when a beetle is sold. Auto-dismisses ~1.6s.
 * Larger and more colorful than CoinRewardModal so a kid sees it from
 * across the room.
 */
export function HarvestBurst({ visible, coins, xp, golden, onDone }: HarvestBurstProps) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = withSequence(
        withSpring(1.2, { damping: 6, stiffness: 140 }),
        withSpring(1, { damping: 10, stiffness: 120 }),
      );
      opacity.value = withSequence(
        withTiming(1, { duration: 150 }),
        withDelay(1300, withTiming(0, { duration: 200 }, (done) => {
          if (done) runOnJS(onDone)();
        })),
      );
    } else {
      scale.value = 0;
      opacity.value = 0;
    }
  }, [visible]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!visible) return null;

  return (
    <Modal transparent animationType="none" visible={visible}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, cardStyle, golden && styles.cardGolden]}>
          <ThemedText style={styles.bigEmoji}>{golden ? '✨🪲✨' : '🪲'}</ThemedText>
          <ThemedText style={styles.title}>
            {golden ? 'Golden Beetle!' : 'Sold!'}
          </ThemedText>
          <View style={styles.rewardRow}>
            <View style={styles.rewardChip}>
              <ThemedText style={styles.rewardEmoji}>🪙</ThemedText>
              <ThemedText style={styles.rewardText}>+{coins}</ThemedText>
            </View>
            <View style={styles.rewardChip}>
              <ThemedText style={styles.rewardEmoji}>⭐</ThemedText>
              <ThemedText style={styles.rewardText}>+{xp}</ThemedText>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    paddingVertical: 28,
    paddingHorizontal: 36,
    alignItems: 'center',
    gap: 8,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  cardGolden: {
    backgroundColor: WunderGrowColors.accentSoft,
    shadowColor: WunderGrowColors.accent,
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  bigEmoji: {
    fontSize: 56,
    lineHeight: 64,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontFamily: 'Nunito_800ExtraBold',
    color: WunderGrowColors.primaryDark,
  },
  rewardRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  rewardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: WunderGrowColors.accentSoft,
  },
  rewardEmoji: {
    fontSize: 22,
  },
  rewardText: {
    fontSize: 18,
    fontFamily: 'Nunito_800ExtraBold',
    color: WunderGrowColors.primaryDark,
  },
});
