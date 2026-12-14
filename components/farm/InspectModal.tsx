import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import {
  FOODS,
  formatEta,
  isBugReady,
  stageProgress,
  timeUntilReadyMs,
  type FoodId,
  type BugStage,
} from '@/constants/farm';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';

interface InspectModalProps {
  visible: boolean;
  onClose: () => void;
  bug: { stage: BugStage; ageInStageMs: number; healthyRun: boolean; golden?: boolean } | null;
  multiplier: number;
  envHealthy: boolean;
  showMood: boolean;
  canFeed: boolean;
  foodUsesLeft: Record<string, number>;
  onFeed: (foodId: FoodId) => void;
}

/**
 * Long-press inspect sheet — shows current stage, ETA, health, and a friendly
 * "why is my bug sad?" tip when env conditions are poor. Visual-first so it
 * works for non-readers.
 */
export function InspectModal({ visible, onClose, bug, multiplier, envHealthy, showMood, canFeed, foodUsesLeft, onFeed }: InspectModalProps) {
  const { t } = useTranslation();
  const { userData } = useUserData();
  const isDark = useColorScheme() === 'dark';
  if (!bug) return null;

  const sheetBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const headingColor = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const bodyColor = isDark ? WunderGrowColors.mutedDark : WunderGrowColors.primary;

  const progress = stageProgress(bug.stage, bug.ageInStageMs);
  const eta = timeUntilReadyMs(bug.stage, bug.ageInStageMs, multiplier);
  const ready = isBugReady(bug.stage, bug.ageInStageMs);
  const isReady = bug.stage === 'beetle';
  const isSad = showMood && !envHealthy;
  const owned = userData?.ownedUpgrades ?? {};
  const availableFoods = FOODS.filter(
    (food) => foodUsesLeft[food.id] > 0 || owned[food.unlockShopItemId],
  );

  const moodEmoji = ready ? '🎉' : isSad ? '😟' : '😊';
  const moodText = isReady
    ? t('farm_inspect_ready')
    : ready
      ? t('farm_inspect_upgrade_ready')
      : isSad
        ? t('farm_inspect_sad')
        : t('farm_inspect_happy');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: sheetBg }]}>
          <View style={[styles.handle, { backgroundColor: WunderGrowColors.locked }]} />

          <View style={styles.row}>
            <ThemedText style={[styles.bigEmoji, { color: headingColor }]}>{moodEmoji}</ThemedText>
            <View style={{ flex: 1 }}>
              <ThemedText type="subtitle" style={[styles.stageLabel, { color: headingColor }]}>
                {bug.golden ? '✨ ' : ''}
                {t(`farm_stage_${bug.stage}` as const)}
              </ThemedText>
              <ThemedText style={[styles.moodLabel, { color: bodyColor }]}>{moodText}</ThemedText>
            </View>
          </View>

          {/* Progress bar */}
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(progress * 100)}%`,
                  backgroundColor: isReady ? WunderGrowColors.accent : WunderGrowColors.primary,
                },
              ]}
            />
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaCol}>
              <ThemedText style={[styles.metaLabel, { color: bodyColor }]}>
                {isReady
                  ? t('farm_inspect_eta_label')
                  : t('farm_inspect_next_label')}
              </ThemedText>
              <ThemedText style={[styles.metaValue, { color: headingColor }]}>
                {ready ? t('farm_inspect_ready_short') : formatEta(eta)}
              </ThemedText>
            </View>
            <View style={styles.metaCol}>
              <ThemedText style={[styles.metaLabel, { color: bodyColor }]}>
                {t('farm_inspect_speed_label')}
              </ThemedText>
              <ThemedText style={[styles.metaValue, { color: headingColor }]}>
                {multiplier.toFixed(2)}×
              </ThemedText>
            </View>
            <View style={styles.metaCol}>
              <ThemedText style={[styles.metaLabel, { color: bodyColor }]}>
                {t('farm_inspect_health_label')}
              </ThemedText>
              <ThemedText style={[styles.metaValue, { color: headingColor }]}>
                {bug.healthyRun ? '💚' : '💛'}
              </ThemedText>
            </View>
          </View>

          {canFeed && !isReady && availableFoods.length > 0 && (
            <View style={styles.feedSection}>
              <ThemedText style={[styles.feedTitle, { color: headingColor }]}>
                {t('farm_food_pick')}
              </ThemedText>
              <View style={styles.feedRow}>
                {availableFoods.map((food) => {
                  const usesLeft = foodUsesLeft[food.id] ?? 0;
                  const exhausted = usesLeft <= 0;
                  return (
                    <Pressable
                      key={food.id}
                      style={[
                        styles.feedChip,
                        exhausted && styles.feedChipDisabled,
                      ]}
                      onPress={() => {
                        if (exhausted) return;
                        onFeed(food.id);
                        onClose();
                      }}
                      disabled={exhausted}
                    >
                      <ThemedText style={styles.feedEmoji}>{food.emoji}</ThemedText>
                      <ThemedText style={[styles.feedLabel, { color: exhausted ? WunderGrowColors.lockedText : headingColor }]}>
                        {t(`farm_food_${food.id}` as const)}
                      </ThemedText>
                      <ThemedText style={styles.feedQty}>
                        {exhausted ? 'Out' : `Qty: ${usesLeft}`}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {isSad && (
            <View style={[styles.tip, { backgroundColor: WunderGrowColors.tipBg, borderColor: WunderGrowColors.tipBorder }]}>
              <ThemedText style={[styles.tipText, { color: WunderGrowColors.primaryDeep }]}>
                💡 {t('farm_inspect_sad_tip')}
              </ThemedText>
            </View>
          )}

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <ThemedText style={styles.closeBtnText}>{t('farm_inspect_close')}</ThemedText>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  bigEmoji: {
    fontSize: 56,
    lineHeight: 64,
  },
  stageLabel: {
    fontSize: 22,
  },
  moodLabel: {
    marginTop: 2,
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
  },
  progressTrack: {
    height: 12,
    borderRadius: 6,
    backgroundColor: WunderGrowColors.pastelLight,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  metaCol: {
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 11,
    fontFamily: 'Nunito_600SemiBold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  metaValue: {
    fontSize: 18,
    fontFamily: 'Nunito_800ExtraBold',
    marginTop: 2,
  },
  feedSection: {
    gap: 10,
  },
  feedTitle: {
    fontSize: 15,
    fontFamily: 'Nunito_700Bold',
  },
  feedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  feedChip: {
    minWidth: 92,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: WunderGrowColors.cardBorder,
    backgroundColor: 'rgba(33,181,188,0.06)',
    alignItems: 'center',
    gap: 2,
  },
  feedChipDisabled: {
    opacity: 0.55,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  feedEmoji: {
    fontSize: 24,
  },
  feedLabel: {
    fontSize: 12,
    fontFamily: 'Nunito_700Bold',
  },
  feedQty: {
    fontSize: 11,
    color: WunderGrowColors.primary,
    fontFamily: 'Nunito_600SemiBold',
  },
  tip: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  tipText: {
    fontSize: 13,
    fontFamily: 'Nunito_600SemiBold',
    lineHeight: 19,
  },
  closeBtn: {
    height: 50,
    borderRadius: 16,
    backgroundColor: WunderGrowColors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Nunito_700Bold',
  },
});
