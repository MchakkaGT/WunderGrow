import { useEffect } from 'react';
import { Modal, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  runOnJS,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';

interface CoinRewardModalProps {
  visible: boolean;
  coins: number;
  onDismiss: () => void;
}

export function CoinRewardModal({ visible, coins, onDismiss }: CoinRewardModalProps) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = withSpring(1, { damping: 8, stiffness: 120 });
      opacity.value = withSpring(1);
      // auto-dismiss after 2s
      const timer = setTimeout(onDismiss, 2000);
      return () => clearTimeout(timer);
    } else {
      scale.value = 0;
      opacity.value = 0;
    }
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onDismiss}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onDismiss}>
        <Animated.View style={[styles.card, animatedStyle]}>
          <ThemedText style={styles.coinIcon}>🪙</ThemedText>
          <ThemedText style={styles.text}>You earned {coins} coins!</ThemedText>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  coinIcon: {
    fontSize: 56,
    lineHeight: 68,
    marginBottom: 12,
  },
  text: {
    fontSize: 20,
    fontWeight: '700',
    color: WunderGrowColors.primaryDark,
  },
});
