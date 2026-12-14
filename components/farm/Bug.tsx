import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { isBugReady, STAGE_DURATIONS_MS, STAGE_IMAGES, STAGE_LABELS, stageProgress, type BugStage } from '@/constants/farm';
import { WunderGrowColors } from '@/constants/theme';

interface BugProps {
  stage: BugStage;
  ageInStageMs: number;
  /** Multiplier so the local tick advances at the same speed as the server. */
  multiplier: number;
  golden?: boolean;
  sad?: boolean;
  jitterSeed: number;
  onPress?: () => void;
  onLongPress?: () => void;
  /**
   * Called once when localAge first reaches the stage cap (i.e. the progress
   * bar hits 100%). FarmCanvas uses this to mark the bug as locally ready so
   * handleBugTap can upgrade it even before the next Firebase sync.
   */
  onReady?: () => void;
}

const SOURCES: Record<BugStage, ImageSourcePropType> = STAGE_IMAGES;

/** How often the local progress bar ticks in ms. */
const LOCAL_TICK_MS = 1000;

export function Bug({
  stage,
  ageInStageMs,
  multiplier,
  golden,
  sad,
  jitterSeed,
  onPress,
  onLongPress,
  onReady,
}: BugProps) {
  const [localAge, setLocalAge] = useState(ageInStageMs);
  // Track whether we've already fired onReady for this stage so we don't
  // spam the callback on every subsequent tick.
  const readyFiredRef = useRef(false);

  // When parent syncs (Firebase tick, tap, feed, upgrade), snap to truth
  // and reset the readyFired flag so a new stage can fire onReady again.
  useEffect(() => {
    setLocalAge(ageInStageMs);
    readyFiredRef.current = false;
  }, [ageInStageMs, stage]);

  // 1-second interval: advance localAge and fire onReady when cap is reached.
  useEffect(() => {
    if (stage === 'beetle') return;

    const id = setInterval(() => {
      setLocalAge((prev) => {
        const cap = STAGE_DURATIONS_MS[stage];
        const next = Math.min(prev + LOCAL_TICK_MS * Math.max(0.1, multiplier), cap);

        // Fire onReady exactly once when we first hit the cap.
        if (next >= cap && !readyFiredRef.current) {
          readyFiredRef.current = true;
          onReady?.();
        }

        return next;
      });
    }, LOCAL_TICK_MS);

    return () => clearInterval(id);
  }, [stage, multiplier, onReady]);

  // Also fire immediately on mount if the bug is already at the cap
  // (e.g. loaded from Firebase already complete).
  useEffect(() => {
    if (stage === 'beetle') return;
    const cap = STAGE_DURATIONS_MS[stage];
    if (ageInStageMs >= cap && !readyFiredRef.current) {
      readyFiredRef.current = true;
      onReady?.();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ready = isBugReady(stage, localAge);
  const isBeetleReady = stage === 'beetle';

  // ── Animations ────────────────────────────────────────────────────────────
  const wiggle   = useRef(new Animated.Value(0)).current;
  const pulse    = useRef(new Animated.Value(1)).current;
  const entrance = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    entrance.setValue(0.2);
    Animated.spring(entrance, {
      toValue: 1,
      damping: 6,
      stiffness: 130,
      useNativeDriver: true,
    }).start();
  }, [stage]);

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(wiggle, { toValue: 1,  duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(wiggle, { toValue: -1, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  useEffect(() => {
    if (!ready) { pulse.setValue(1); return; }
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.15, duration: 500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,    duration: 500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [ready]);

  const rotate        = wiggle.interpolate({ inputRange: [-1, 1], outputRange: ['-6deg', '6deg'] });
  const entranceScale = entrance.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });

  const baseScale = 0.8; // Scale down 20% to fit 4 on screen
  const stageScale =
    (stage === 'egg' ? 0.6 :
    stage === 'larva' ? 0.9 :
    stage === 'pupa' ? 0.85 : 1) * baseScale;

  const offsetX = 0;
  const offsetY = 0;

  const progress = stageProgress(stage, localAge);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${STAGE_LABELS[stage]}, ${Math.round(progress * 100)}% grown`}
      style={[styles.wrap, { transform: [{ translateX: offsetX }, { translateY: offsetY }] }]}
    >
      <Animated.View
        style={[
          styles.clip,
          {
            width: 80 * stageScale,
            height: 80 * stageScale,
            borderRadius: 40 * stageScale,
            transform: [{ rotate }, { scale: Animated.multiply(pulse, entranceScale) }],
          },
        ]}
      >
        <Image
          source={SOURCES[stage]}
          style={[
            { width: 96 * stageScale, height: 96 * stageScale },
            sad && styles.spriteSad,
          ]}
          resizeMode="cover"
        />
      </Animated.View>

      {/* Real-time progress bar */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.round(progress * 100)}%`,
              backgroundColor: ready ? WunderGrowColors.accent : WunderGrowColors.primary,
            },
          ]}
        />
      </View>

      {ready && (
        <View style={styles.readyBadge}>
          <ThemedText style={styles.readyBadgeEmoji}>
            {isBeetleReady ? '🪙' : '⬆️'}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 72,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 4,
  },
  clip: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spriteSad: {
    opacity: 0.5,
  },
  progressTrack: {
    width: 46,
    height: 4,
    borderRadius: 2,
    backgroundColor: WunderGrowColors.locked,
    marginTop: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  readyBadge: {
    position: 'absolute',
    top: 0,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: WunderGrowColors.accent,
    borderWidth: 1.5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyBadgeEmoji: {
    fontSize: 11,
    lineHeight: 13,
  },
});
