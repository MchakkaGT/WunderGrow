import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  runOnJS,
  Easing,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';

interface FloatingEmojiProps {
  emoji: string;
  /** Position relative to its parent. */
  x: number;
  y: number;
  onDone: () => void;
}

/**
 * Tiny emoji that floats up and fades out. Used for feeding feedback —
 * a 🌾 / 🥕 / 🥔 puff appears above the bug when you feed it.
 */
export function FloatingEmoji({ emoji, x, y, onDone }: FloatingEmojiProps) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withSequence(
      withTiming(1.3, { duration: 180, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 120 }),
    );
    translateY.value = withTiming(-50, { duration: 900, easing: Easing.out(Easing.cubic) });
    opacity.value = withSequence(
      withTiming(1, { duration: 100 }),
      withTiming(0, { duration: 700, easing: Easing.in(Easing.cubic) }, (done) => {
        if (done) runOnJS(onDone)();
      }),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { left: x, top: y }, style]}>
      <ThemedText style={styles.emoji}>{emoji}</ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    zIndex: 10,
  },
  emoji: {
    fontSize: 36,
    lineHeight: 40,
    textShadowColor: 'rgba(0,0,0,0.18)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 3,
  },
});
