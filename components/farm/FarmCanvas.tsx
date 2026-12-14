import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';

import { ThemedText } from '@/components/themed-text';
import { XPBar } from '@/components/xp-bar';
import { EQUIPMENT, FOODS, TRAYS, hasFlag } from '@/constants/farm';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useFarm } from '@/hooks/use-farm';
import { useFarmEnvironment } from '@/hooks/use-farm-environment';
import { useSoundEnabled } from '@/hooks/use-sound-enabled';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import type { BugInstance } from '@/types';

import { FloatingEmoji } from './FloatingEmoji';
import { HarvestBurst } from './HarvestBurst';
import { InspectModal } from './InspectModal';
import { Tray } from './Tray';

export function FarmCanvas() {
  const { t } = useTranslation();
  const isDark = useColorScheme() === 'dark';
  const soundEnabled = useSoundEnabled();
  const { userData, XP_PER_LEVEL } = useUserData();
  const { conditionScores } = useFarmEnvironment();

  const farm = useFarm();

  const [inspect, setInspect] = useState<{ trayId: string; bugId: string } | null>(null);
  const [burst, setBurst] = useState<{ coins: number; xp: number; golden: boolean } | null>(null);
  const [floats, setFloats] = useState<{ id: number; emoji: string; x: number; y: number }[]>([]);

  // Set of bugIds that <Bug>'s local timer has reported as ready.
  // This is the authoritative source for tap decisions — it matches exactly
  // what the progress bar shows, regardless of Firebase sync lag.
  const locallyReadyRef = useRef<Set<string>>(new Set());

  const handleBugReady = useCallback((bugId: string) => {
    locallyReadyRef.current.add(bugId);
  }, []);

  const headingColor = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const bodyColor    = isDark ? WunderGrowColors.mutedDark : WunderGrowColors.primary;
  const cardBg       = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const cardBorder   = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;

  const envHealthy = conditionScores.every((c) => c.score >= 0.5);
  const showMood   = hasFlag('moodVisuals', farm.completedModules);
  const ownedEquipment = EQUIPMENT.filter((e) => userData?.ownedUpgrades?.[e.id]);

  const StatusBlock = (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
      <View style={styles.row}>
        <ThemedText style={[styles.farmName, { color: headingColor }]} numberOfLines={1}>
          {userData?.farmName || 'My Farm'}
        </ThemedText>
        <ThemedText style={[styles.lvl, { color: bodyColor }]}>
          Lvl {userData?.level || 1}
        </ThemedText>
      </View>

      <XPBar
        currentXP={userData?.xp || 0}
        xpPerLevel={XP_PER_LEVEL}
        style={{ marginTop: 8 }}
      />

      <View style={styles.statsRow}>
        <Stat label={t('farm_eggs')}  value={String(farm.farm?.inventory.eggs ?? 0)} body={bodyColor} heading={headingColor} />
        <Stat label={t('farm_speed')} value={`${farm.effectiveMultiplier.toFixed(2)}×`} body={bodyColor} heading={headingColor} />
        <Stat label={t('farm_coins')} value={String(userData?.coins ?? 0)} body={bodyColor} heading={headingColor} />
        <Stat label={t('farm_sold')}  value={String(farm.farm?.lifetimeBeetlesSold ?? 0)} body={bodyColor} heading={headingColor} />
      </View>

      {ownedEquipment.length > 0 && (
        <View style={styles.equipRow}>
          <ThemedText style={[styles.equipLabel, { color: bodyColor }]}>
            {t('farm_equipment')}:
          </ThemedText>
          {ownedEquipment.map((eq) => {
            const parts: string[] = [];
            if (eq.growthBoost)   parts.push(`+${Math.round(eq.growthBoost * 100)}% ⚡`);
            if (eq.capacityBonus) parts.push(`+${eq.capacityBonus} 🥚`);
            if (eq.sellBonus)     parts.push(`+${Math.round(eq.sellBonus * 100)}% 🪙`);
            return (
              <ThemedText key={eq.id} style={[styles.equipItem, { color: headingColor }]}>
                {eq.emoji} {parts.join(' · ')}
              </ThemedText>
            );
          })}
        </View>
      )}
    </View>
  );

  if (!farm.unlocked) {
    return (
      <View>
        {StatusBlock}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <ThemedText type="subtitle" style={[styles.lockTitle, { color: headingColor }]}>
            {t('farm_locked_title')}
          </ThemedText>
          <ThemedText style={[styles.lockBody, { color: bodyColor }]}>
            {t('farm_locked_body')}
          </ThemedText>
        </View>
      </View>
    );
  }

  if (farm.loading || !farm.farm) {
    return (
      <View>
        {StatusBlock}
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <ThemedText style={{ color: bodyColor }}>{t('farm_loading')}</ThemedText>
        </View>
      </View>
    );
  }

  const inspectBug: BugInstance | null = inspect
    ? farm.farm.trays[inspect.trayId]?.bugs?.[inspect.bugId] ?? null
    : null;

  const handleBugTap = (trayId: string, bugId: string) => {
    const bug = farm.farm?.trays[trayId]?.bugs?.[bugId];
    if (!bug) return;

    if (bug.stage === 'beetle') {
      if (soundEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      farm.harvestBeetle(trayId, bugId).then((res) => {
        if (res) setBurst(res);
      });
      return;
    }

    // Use the local timer's verdict rather than Firebase's stale ageInStageMs.
    // <Bug> calls onReady() the moment localAge hits the stage cap, which is
    // exactly when the progress bar turns full. This eliminates the race
    // between the 1-second local tick and the 30-second Firebase heartbeat.
    const isLocallyReady = locallyReadyRef.current.has(bugId);

    if (isLocallyReady) {
      // Remove from set so a re-planted egg in the same slot starts clean.
      locallyReadyRef.current.delete(bugId);
      if (soundEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const floatId = Date.now() + Math.random();
      setFloats((cur) => [
        ...cur,
        { id: floatId, emoji: '✨', x: 140 + Math.random() * 100, y: 240 + Math.random() * 60 },
      ]);
      farm.upgradeBug(trayId, bugId);
      return;
    }

    setInspect({ trayId, bugId });
    if (soundEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleBugLongPress = (trayId: string, bugId: string) => {
    if (soundEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setInspect({ trayId, bugId });
  };

  const handlePlant = (trayId: string) => {
    if (soundEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    farm.plantEgg(trayId);
  };

  return (
    <View>
      {StatusBlock}

      {farm.visibleTrayIds.map((trayId) => {
        const trayInfo   = TRAYS.find((t) => t.id === trayId);
        const bugsRecord = farm.farm?.trays[trayId]?.bugs ?? {};
        const bugs       = Object.values(bugsRecord);
        return (
          <Tray
            key={trayId}
            trayId={trayId}
            bugs={bugs}
            capacity={farm.capacityFor(trayId)}
            envHealthy={envHealthy}
            showMood={showMood}
            artKind={trayInfo?.artKind ?? 'horizontal'}
            multiplier={farm.effectiveMultiplier}
            onBugTap={(bugId) => handleBugTap(trayId, bugId)}
            onBugLongPress={(bugId) => handleBugLongPress(trayId, bugId)}
            onBugReady={(bugId) => handleBugReady(bugId)}
            onPlantPress={() => handlePlant(trayId)}
            eggsAvailable={farm.farm?.inventory.eggs ?? 0}
          />
        );
      })}

      {farm.visibleTrayIds.length < TRAYS.length && (
        <ThemedText style={[styles.unlockHint, { color: bodyColor }]}>
          {t('farm_unlock_hint')}
        </ThemedText>
      )}

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {floats.map((f) => (
          <FloatingEmoji
            key={f.id}
            emoji={f.emoji}
            x={f.x}
            y={f.y}
            onDone={() => setFloats((cur) => cur.filter((c) => c.id !== f.id))}
          />
        ))}
      </View>

      <InspectModal
        visible={inspect !== null}
        onClose={() => setInspect(null)}
        bug={inspectBug}
        multiplier={farm.effectiveMultiplier}
        envHealthy={envHealthy}
        showMood={showMood}
        canFeed={farm.canFeed}
        foodUsesLeft={farm.foodUsesLeft}
        onFeed={async (foodId) => {
          const currentInspect = inspect;
          if (!currentInspect) return;
          const result = await farm.feedBug(currentInspect.trayId, currentInspect.bugId, foodId);
          if (result.blocked) return;
          const food = FOODS.find((f) => f.id === foodId);
          if (food) {
            const floatId = Date.now() + Math.random();
            setFloats((cur) => [
              ...cur,
              { id: floatId, emoji: food.emoji, x: 120 + Math.random() * 120, y: 200 + Math.random() * 80 },
            ]);
          }
        }}
      />

      <HarvestBurst
        visible={burst !== null}
        coins={burst?.coins ?? 0}
        xp={burst?.xp ?? 0}
        golden={burst?.golden ?? false}
        onDone={() => setBurst(null)}
      />
    </View>
  );
}

function Stat({ label, value, body, heading }: { label: string; value: string; body: string; heading: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText style={[styles.statValue, { color: heading }]}>{value}</ThemedText>
      <ThemedText style={[styles.statLabel, { color: body }]}>{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  farmName: {
    fontSize: 18,
    fontFamily: 'Nunito_700Bold',
    flex: 1,
    marginRight: 8,
  },
  lvl: {
    fontSize: 13,
    fontFamily: 'Nunito_600SemiBold',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontFamily: 'Nunito_700Bold',
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'Nunito_600SemiBold',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  equipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: WunderGrowColors.cardBorder,
  },
  equipLabel: {
    fontSize: 12,
    fontFamily: 'Nunito_600SemiBold',
  },
  equipItem: {
    fontSize: 13,
    fontFamily: 'Nunito_700Bold',
  },
  lockTitle: {
    marginBottom: 6,
  },
  lockBody: {
    fontSize: 13,
    fontFamily: 'Nunito_600SemiBold',
    lineHeight: 18,
  },
  unlockHint: {
    fontSize: 12,
    fontFamily: 'Nunito_600SemiBold',
    textAlign: 'center',
    paddingVertical: 6,
  },
});
