import { StyleSheet, ScrollView, ActivityIndicator, View, TouchableOpacity, Platform } from 'react-native';
import React, { useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FarmCanvas } from '@/components/farm/FarmCanvas';
import { ThemedText } from '@/components/themed-text';
import { WunderGrowColors } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useUserData } from '@/hooks/use-user-data';
import { useRole } from '@/hooks/use-role';
import { useFarmEnvironment } from '@/hooks/use-farm-environment';
import {
  ENVIRONMENT_CONDITIONS,
  getMultiplierLabel,
  getEnvironmentTip,
  scoreCondition,
  type EnvironmentCondition,
} from '@/constants/farm-environment';
import { useScrollLock } from '@/hooks/use-scroll-lock';

// ── Condition row component ───────────────────────────────────────────────────

interface ConditionRowProps {
  condition: EnvironmentCondition;
  value: number;
  isDark: boolean;
  heading: string;
  body: string;
  onDecrement: () => void;
  onIncrement: () => void;
}

function ConditionRow({
  condition,
  value,
  isDark,
  heading,
  body,
  onDecrement,
  onIncrement,
}: ConditionRowProps) {
  const score = scoreCondition(value, condition);
  const dotColor =
    score === 1.0 ? WunderGrowColors.correctText :
    score === 0.5 ? WunderGrowColors.accentDeep :
                   WunderGrowColors.redDark;

  const dotBg =
    score === 1.0 ? WunderGrowColors.correctSoft :
    score === 0.5 ? WunderGrowColors.accentSoft :
                   WunderGrowColors.incorrectSoft;

  const scoreLabel =
    score === 1.0 ? 'Optimal' :
    score === 0.5 ? 'Acceptable' :
                   'Poor';

  return (
    <View style={condRowStyles.row}>
      <View style={condRowStyles.labelCol}>
        <ThemedText style={[condRowStyles.label, { color: heading }]}>
          {condition.label}
        </ThemedText>
      </View>

      <View style={condRowStyles.controls}>
        <TouchableOpacity
          style={[condRowStyles.btn, isDark && { borderColor: WunderGrowColors.borderDark }]}
          onPress={onDecrement}
          disabled={value <= condition.min}
          activeOpacity={0.7}
        >
          <ThemedText style={condRowStyles.btnText}>−</ThemedText>
        </TouchableOpacity>

        <View style={condRowStyles.valueWrap}>
          <ThemedText style={[condRowStyles.value, { color: heading }]}>
            {value}{condition.unit}
          </ThemedText>
        </View>

        <TouchableOpacity
          style={[condRowStyles.btn, isDark && { borderColor: WunderGrowColors.borderDark }]}
          onPress={onIncrement}
          disabled={value >= condition.max}
          activeOpacity={0.7}
        >
          <ThemedText style={condRowStyles.btnText}>+</ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const condRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  labelCol: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    marginBottom: 4,
  },
  scorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  scoreText: {
    fontSize: 11,
    fontFamily: 'Nunito_600SemiBold',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: WunderGrowColors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.primary,
    lineHeight: 22,
  },
  valueWrap: {
    alignItems: 'center',
    minWidth: 72,
  },
  value: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
  },
  range: {
    fontSize: 10,
    fontFamily: 'Nunito_400Regular',
    marginTop: 1,
  },
});

// ── Main screen ───────────────────────────────────────────────────────────────

export default function FarmScreen() {
  const { loading } = useUserData();
  const { environment, growthMultiplier, updateCondition, loading: envLoading } = useFarmEnvironment();
  const isDark = useColorScheme() === 'dark';
  const { role, loading: roleLoading } = useRole();

  const isAdmin = role === 'teacher' || role === 'parent';

  const router = useRouter();

  useEffect(() => {
    if (isAdmin && !roleLoading) {
      setTimeout(() => router.replace('/admin'), 0);
    }
  }, [isAdmin, roleLoading, router]);

  if (isAdmin) return null;

  const bgColor    = isDark ? WunderGrowColors.bgDark : WunderGrowColors.pastelBg;
  const cardBg     = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const heading    = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const body       = isDark ? WunderGrowColors.mutedDark : WunderGrowColors.primaryDark;

  const { label: multiplierLabel, color: multiplierColor } = getMultiplierLabel(growthMultiplier);
  const tip = getEnvironmentTip(environment);

  const handleChange = (key: keyof typeof environment, delta: number) => {
    const condition = ENVIRONMENT_CONDITIONS.find((c) => c.key === key)!;
    const next = Math.min(condition.max, Math.max(condition.min, environment[key] + delta));
    updateCondition(key, next);
  };

  const isScrollLocked = useScrollLock();

  if (loading || envLoading) {
    return (
      <SafeAreaView style={[styles.safe, styles.centered, { backgroundColor: bgColor }]}>
        <ActivityIndicator size="large" color={WunderGrowColors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: bgColor }]}>
      <ScrollView
        style={[styles.scrollView, { backgroundColor: bgColor }]}
        contentContainerStyle={[styles.scrollContent, Platform.OS === 'web' ? { userSelect: 'none' } as any : {}]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isScrollLocked}
      >
        {/* ── Interactive Farm ── */}
        <FarmCanvas />

        {/* ── Environment Controls (secondary tools) ── */}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          {/* Header row with multiplier badge */}
          <View style={styles.envHeader}>
            <ThemedText type="subtitle" style={[styles.cardTitle, { color: heading, marginBottom: 0 }]}>
              🌡️ Environment
            </ThemedText>
            <View style={[styles.multiplierBadge, { backgroundColor: multiplierColor + '22', borderColor: multiplierColor + '55' }]}>
              <ThemedText style={[styles.multiplierValue, { color: multiplierColor }]}>
                {growthMultiplier.toFixed(2)}×
              </ThemedText>
              <ThemedText style={[styles.multiplierLabel, { color: multiplierColor }]}>
                {multiplierLabel}
              </ThemedText>
            </View>
          </View>

          <ThemedText style={[styles.multiplierDesc, { color: body }]}>
            Growth rate multiplier
          </ThemedText>

          <View style={styles.divider} />

          {/* Condition rows */}
          {ENVIRONMENT_CONDITIONS.map((condition) => (
            <ConditionRow
              key={condition.key}
              condition={condition}
              value={environment[condition.key]}
              isDark={isDark}
              heading={heading}
              body={body}
              onDecrement={() => handleChange(condition.key, -condition.step)}
              onIncrement={() => handleChange(condition.key, condition.step)}
            />
          ))}

          {/* Tip */}
          <View style={[styles.tipBox, isDark && { backgroundColor: WunderGrowColors.tipBgDark, borderColor: WunderGrowColors.tipBorderDark }]}>
            <ThemedText style={[styles.tipText, { color: body }]}>💡 {tip}</ThemedText>
          </View>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  farmZone: {},  // kept for future use but no longer blocks scroll
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    color: WunderGrowColors.primaryDark,
  },
  subtitle: {
    color: WunderGrowColors.primary,
    marginTop: 4,
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 16,
  },
  card: {
    backgroundColor: WunderGrowColors.cardBg,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: WunderGrowColors.cardBorder,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardTitle: {
    color: WunderGrowColors.primaryDark,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontFamily: 'Nunito_800ExtraBold',
    color: WunderGrowColors.primary,
  },
  statLabel: {
    fontSize: 13,
    color: WunderGrowColors.primaryDark,
    marginTop: 4,
    fontFamily: 'Nunito_600SemiBold',
  },
  // Environment card
  envHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  multiplierBadge: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  multiplierValue: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 18,
    lineHeight: 22,
  },
  multiplierLabel: {
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 10,
  },
  multiplierDesc: {
    fontSize: 12,
    fontFamily: 'Nunito_400Regular',
    marginBottom: 16,
  },
  divider: {
    height: 0.5,
    backgroundColor: WunderGrowColors.cardBorder,
    marginBottom: 16,
  },
  tipBox: {
    backgroundColor: WunderGrowColors.tipBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: WunderGrowColors.tipBorder,
    padding: 12,
    marginTop: 4,
  },
  tipText: {
    fontSize: 12,
    fontFamily: 'Nunito_400Regular',
    lineHeight: 18,
  },
});