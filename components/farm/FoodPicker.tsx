import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { FOODS, type FoodId } from '@/constants/farm';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';

interface FoodPickerProps {
  visible: boolean;
  onClose: () => void;
  onPick: (id: FoodId) => void;
  /** Remaining uses per food id — passed from the parent that owns useFarm(). */
  foodUsesLeft: Record<string, number>;
  /** ms until window resets for a given food id. */
  foodWindowResetsIn: (foodId: string) => number;
}



export function FoodPicker({ visible, onClose, onPick, foodUsesLeft, foodWindowResetsIn }: FoodPickerProps) {
  const { t } = useTranslation();
  const { userData } = useUserData();
  const isDark = useColorScheme() === 'dark';
  const owned = userData?.ownedUpgrades ?? {};

  const sheetBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const headingColor = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const bodyColor = isDark ? WunderGrowColors.mutedDark : WunderGrowColors.primary;

  const available = FOODS.filter(
    (f) => foodUsesLeft[f.id] > 0 || owned[f.unlockShopItemId],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: sheetBg }]}>
          <ThemedText type="subtitle" style={[styles.title, { color: headingColor }]}>
            {t('farm_food_pick')}
          </ThemedText>

          <View style={styles.row}>
            {available.map((f) => {
              const usesLeft = foodUsesLeft[f.id] ?? 0;
              const exhausted = usesLeft <= 0;

              return (
                <Pressable
                  key={f.id}
                  style={[
                    styles.chip,
                    { borderColor: exhausted ? WunderGrowColors.locked : WunderGrowColors.cardBorder },
                    exhausted && styles.chipDisabled,
                  ]}
                  onPress={() => {
                    if (exhausted) return;
                    onPick(f.id);
                    onClose();
                  }}
                  disabled={exhausted}
                >
                  <ThemedText style={[styles.chipEmoji, exhausted && styles.dimmed]}>
                    {f.emoji}
                  </ThemedText>

                  <ThemedText style={[styles.chipLabel, { color: exhausted ? WunderGrowColors.lockedText : headingColor }]}>
                    {t(`farm_food_${f.id}` as const)}
                  </ThemedText>

                  <ThemedText style={[styles.chipBonus, { color: WunderGrowColors.primary }]}>
                    -{Math.round(f.speedBonus * 100)}%
                  </ThemedText>

                  <View style={[styles.usesPill, { backgroundColor: exhausted ? '#FDEDEC' : '#E6F7EE' }]}>
                    <ThemedText style={[styles.usesText, { color: exhausted ? '#C0392B' : '#1A7A45' }]}>
                      {exhausted ? 'Out of Stock' : `Qty: ${usesLeft}`}
                    </ThemedText>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <ThemedText style={[styles.hint, { color: bodyColor }]}>
            {t('farm_food_hint')}
          </ThemedText>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  title: {
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  chip: {
    width: 96,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: 'rgba(33,181,188,0.06)',
    alignItems: 'center',
    gap: 4,
  },
  chipDisabled: {
    backgroundColor: 'rgba(0,0,0,0.04)',
    opacity: 0.75,
  },
  chipEmoji: {
    fontSize: 32,
  },
  dimmed: {
    opacity: 0.4,
  },
  chipLabel: {
    fontSize: 13,
    fontFamily: 'Nunito_700Bold',
  },
  chipBonus: {
    fontSize: 12,
    fontFamily: 'Nunito_600SemiBold',
  },
  usesPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 2,
  },
  usesText: {
    fontSize: 11,
    fontFamily: 'Nunito_700Bold',
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    color: WunderGrowColors.lockedText,
  },
  limitNote: {
    fontSize: 11,
    textAlign: 'center',
    fontFamily: 'Nunito_600SemiBold',
    opacity: 0.6,
  },
});