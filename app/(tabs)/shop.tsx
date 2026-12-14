import { useState } from 'react';
import { StyleSheet, ScrollView, View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import type { TranslationKey } from '@/i18n/translations';

interface PurchaseRequirements {
  minCoins: number;           // must have at least this many coins (always === cost)
  minLevel: number;           // must have reached this level
  completedLevels?: string[]; // must have completed all of these quiz IDs
}

interface ShopItem {
  id: string;
  nameKey: TranslationKey;
  descKey: TranslationKey;
  cost: number;
  emoji: string;
  minLevel: number;
  requirements: PurchaseRequirements;
  isConsumable?: boolean;
}

const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'upgrade_wheat_bran', nameKey: 'shop_1_name', descKey: 'shop_1_desc', cost: 10, emoji: '🌾', minLevel: 1,
    requirements: { minCoins: 10, minLevel: 1 },
    isConsumable: true,
  },
  {
    id: 'upgrade_carrots', nameKey: 'shop_2_name', descKey: 'shop_2_desc', cost: 15, emoji: '🥕', minLevel: 2,
    requirements: { minCoins: 15, minLevel: 2 },
    isConsumable: true,
  },
  {
    id: 'upgrade_potatoes', nameKey: 'shop_3_name', descKey: 'shop_3_desc', cost: 15, emoji: '🥔', minLevel: 3,
    requirements: { minCoins: 15, minLevel: 3, completedLevels: ['mod1-Q1'] },
    isConsumable: true,
  },
  {
    id: 'upgrade_ventilation_fan', nameKey: 'shop_4_name', descKey: 'shop_4_desc', cost: 50, emoji: '💨', minLevel: 5,
    requirements: { minCoins: 50, minLevel: 5, completedLevels: ['mod1-Q1', 'mod2-Q1'] },
  },
  {
    id: 'upgrade_heat_lamp', nameKey: 'shop_5_name', descKey: 'shop_5_desc', cost: 75, emoji: '🔆', minLevel: 8,
    requirements: { minCoins: 75, minLevel: 8, completedLevels: ['mod1-Q1', 'mod2-Q1', 'mod3-Q1'] },
  },
  {
    id: 'upgrade_extra_tray', nameKey: 'shop_6_name', descKey: 'shop_6_desc', cost: 100, emoji: '📦', minLevel: 12,
    requirements: { minCoins: 100, minLevel: 12, completedLevels: ['mod1-Q1', 'mod2-Q1', 'mod3-Q1', 'mod4-Q1'] },
  },
];

export default function ShopScreen() {
  const { t } = useTranslation();
  const { userData, buyUpgrade } = useUserData();
  const userLevel = userData?.level || 1;
  const isDark = useColorScheme() === 'dark';

  // Track which item is currently mid-purchase to show a spinner
  const [purchasing, setPurchasing] = useState<string | null>(null);
  // Track per-item feedback message ('owned' | 'no_coins' | 'error')
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const bgColor   = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg    = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading   = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;

  const isOwned = (id: string) =>
    !!userData?.ownedUpgrades?.[id];

  const validateRequirements = (item: ShopItem): string | null => {
    const coins = userData?.coins || 0;
    const level = userData?.level || 1;
    const completed = userData?.completedLevels || {};

    if (coins < item.requirements.minCoins) return 'no_coins';
    if (level < item.requirements.minLevel) return 'level_required';

    if (item.requirements.completedLevels) {
      const missing = item.requirements.completedLevels.filter((id) => !completed[id]);
      if (missing.length > 0) return 'module_required';
    }

    return null;
  };

  const canPurchase = (item: ShopItem) => validateRequirements(item) === null;

  const handleBuy = async (item: ShopItem) => {
    if (purchasing) return;

    const validationError = validateRequirements(item);
    if (validationError) {
      setFeedback((prev) => ({ ...prev, [item.id]: validationError }));
      return;
    }

    setPurchasing(item.id);
    setFeedback((prev) => ({ ...prev, [item.id]: '' }));

    // Server-side validation also runs inside buyUpgrade (double-guard)
    const result = await buyUpgrade(item.id, item.cost, {
      minLevel: item.requirements.minLevel,
      completedLevels: item.requirements.completedLevels,
    }, item.isConsumable);

    if (!result.success) {
      const msg = result.reason === 'insufficient_coins' ? 'no_coins'
                : result.reason === 'already_owned'      ? 'owned'
                : 'error';
      setFeedback((prev) => ({ ...prev, [item.id]: msg }));
    }

    setPurchasing(null);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgColor }]}>
      <ScrollView
        style={[styles.scrollView, { backgroundColor: bgColor }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <ThemedText type="title" style={[styles.title, { color: heading }]}>
            🛒 {t('tab_shop')}
          </ThemedText>
          <View style={[styles.coinBadge, isDark && { backgroundColor: WunderGrowColors.accentBgDark, borderColor: WunderGrowColors.accentBorderDark }]}>
            <ThemedText style={[styles.coinText, { color: heading }]}>
              🪙 {userData?.coins || 0} {t('shop_coins')}
            </ThemedText>
          </View>
        </View>

        <ThemedText style={styles.subtitle}>{t('shop_subtitle')}</ThemedText>

        {SHOP_ITEMS.map((item) => {
          const isLocked    = userLevel < item.minLevel;
          const owned       = !item.isConsumable && isOwned(item.id);
          const quantity    = item.isConsumable ? (userData?.inventory?.[item.id] || 0) : 0;
          const purchasable = canPurchase(item);
          const isBuying    = purchasing === item.id;
          const itemFeedback = feedback[item.id];

          return (
            <View
              key={item.id}
              style={[
                styles.itemCard,
                { backgroundColor: cardBg, borderColor: cardBorder },
                isLocked && styles.itemCardLocked,
                isLocked && isDark && { backgroundColor: WunderGrowColors.cardBgDark, borderColor: WunderGrowColors.borderDark },
                owned && styles.itemCardOwned,
                owned && isDark && { backgroundColor: WunderGrowColors.correctBgDark, borderColor: WunderGrowColors.correctBorderDark },
              ]}
            >
              <View style={[styles.itemLeft, (isLocked || owned) && styles.dimmed]}>
                <View style={[styles.emojiWrap, isDark && { backgroundColor: WunderGrowColors.borderDark }]}>
                  <ThemedText style={styles.itemEmoji}>{item.emoji}</ThemedText>
                </View>
                <View style={styles.itemInfo}>
                  <ThemedText style={[styles.itemName, { color: heading }]}>
                    {t(item.nameKey)}
                    {item.isConsumable && (
                      <ThemedText style={[styles.quantityText, { color: WunderGrowColors.primary }]}>
                        {` (Own: ${quantity})`}
                      </ThemedText>
                    )}
                  </ThemedText>
                  <ThemedText style={styles.itemDesc}>{t(item.descKey)}</ThemedText>
                  {itemFeedback === 'no_coins' && (
                    <ThemedText style={styles.feedbackError}>Not enough coins</ThemedText>
                  )}
                  {itemFeedback === 'module_required' && (
                    <ThemedText style={styles.feedbackError}>Complete required modules first</ThemedText>
                  )}
                  {itemFeedback === 'level_required' && (
                    <ThemedText style={styles.feedbackError}>Reach the required level first</ThemedText>
                  )}
                  {itemFeedback === 'error' && (
                    <ThemedText style={styles.feedbackError}>Purchase failed, try again</ThemedText>
                  )}
                </View>
              </View>

              {/* Right-side badge / button */}
              {isLocked ? (
                <View style={styles.lockBadge}>
                  <ThemedText style={styles.lockText}>🔒 LVL {item.minLevel}</ThemedText>
                </View>
              ) : owned ? (
                <View style={[styles.ownedBadge, isDark && { backgroundColor: WunderGrowColors.correctBorderDark, borderColor: WunderGrowColors.primary }]}>
                  <ThemedText style={styles.ownedText}>✓ Owned</ThemedText>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.priceTag,
                    isDark && { backgroundColor: WunderGrowColors.accentBgDark, borderColor: WunderGrowColors.accentBorderDark },
                    !purchasable && styles.priceTagDisabled,
                    !purchasable && isDark && { backgroundColor: WunderGrowColors.cardBgDark, borderColor: WunderGrowColors.borderDark },
                  ]}
                  onPress={() => handleBuy(item)}
                  disabled={!purchasable || isBuying}
                  activeOpacity={0.7}
                >
                  {isBuying ? (
                    <ActivityIndicator size="small" color={heading} />
                  ) : (
                    <ThemedText
                      style={[
                        styles.priceText,
                        { color: purchasable ? heading : WunderGrowColors.lockedText },
                      ]}
                    >
                      🪙 {item.cost}
                    </ThemedText>
                  )}
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: WunderGrowColors.pastelBg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: WunderGrowColors.primaryDark,
    flex: 1,
  },
  coinBadge: {
    backgroundColor: WunderGrowColors.accentSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: WunderGrowColors.accent,
  },
  coinText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: WunderGrowColors.primaryDark,
  },
  subtitle: {
    color: WunderGrowColors.primary,
    marginTop: 4,
    marginBottom: 24,
    fontFamily: 'Nunito_600SemiBold',
  },
  itemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: WunderGrowColors.cardBorder,
    backgroundColor: WunderGrowColors.cardBg,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  itemCardLocked: {
    backgroundColor: WunderGrowColors.pastelLight,
    borderColor: WunderGrowColors.locked,
    borderStyle: 'dashed',
  },
  itemCardOwned: {
    backgroundColor: WunderGrowColors.correctSoft,
    borderColor: WunderGrowColors.tipBorder,
  },
  dimmed: {
    opacity: 0.5,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  emojiWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: WunderGrowColors.pastelLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'visible',
  },
  itemEmoji: {
    fontSize: 28,
    lineHeight: 38,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
    color: WunderGrowColors.primaryDark,
  },
  itemDesc: {
    color: WunderGrowColors.primary,
    fontSize: 13,
    marginTop: 2,
    fontFamily: 'Nunito_400Regular',
  },
  quantityText: {
    fontSize: 14,
    fontFamily: 'Nunito_600SemiBold',
  },
  feedbackError: {
    color: WunderGrowColors.redDark,
    fontSize: 11,
    marginTop: 4,
    fontFamily: 'Nunito_600SemiBold',
  },
  priceTag: {
    backgroundColor: WunderGrowColors.accentSoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: WunderGrowColors.accent,
    minWidth: 68,
    alignItems: 'center',
  },
  priceTagDisabled: {
    backgroundColor: WunderGrowColors.pastelLight,
    borderColor: WunderGrowColors.locked,
  },
  priceText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: WunderGrowColors.primaryDark,
  },
  lockBadge: {
    backgroundColor: WunderGrowColors.pastelLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  lockText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    color: WunderGrowColors.lockedText,
  },
  ownedBadge: {
    backgroundColor: WunderGrowColors.correctSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: WunderGrowColors.tipBorder,
  },
  ownedText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: WunderGrowColors.correctText,
  },
});