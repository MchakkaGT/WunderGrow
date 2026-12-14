import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { ThemedText } from './themed-text';
import { WunderGrowColors } from '@/constants/theme';

interface XPBarProps {
  currentXP: number;
  xpPerLevel: number;
  showLabels?: boolean;
  style?: ViewStyle;
}

export function XPBar({ currentXP, xpPerLevel, showLabels = true, style }: XPBarProps) {
  const progress = Math.min(Math.max((currentXP % xpPerLevel) / xpPerLevel, 0), 1);
  const xpInCurrentLevel = currentXP % xpPerLevel;
  const xpToNextLevel = xpPerLevel - xpInCurrentLevel;

  return (
    <View style={[styles.container, style]}>
      {showLabels && (
        <View style={styles.header}>
          <ThemedText style={styles.label}>⭐ XP Progress</ThemedText>
          <ThemedText style={styles.value}>
            {xpInCurrentLevel} / {xpPerLevel} XP
          </ThemedText>
        </View>
      )}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      {showLabels && (
        <ThemedText style={styles.hint}>
          {xpToNextLevel} XP to Next Level
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Nunito_700Bold',
    color: WunderGrowColors.primaryDark,
  },
  value: {
    fontSize: 13,
    fontFamily: 'Nunito_600SemiBold',
    color: WunderGrowColors.primary,
  },
  track: {
    height: 12,
    borderRadius: 6,
    backgroundColor: WunderGrowColors.pastelLight,
    overflow: 'hidden',
    marginBottom: 6,
  },
  fill: {
    height: '100%',
    borderRadius: 6,
    backgroundColor: WunderGrowColors.primary,
  },
  hint: {
    fontSize: 12,
    color: WunderGrowColors.primary,
    textAlign: 'right',
    fontFamily: 'Nunito_600SemiBold',
  },
});
