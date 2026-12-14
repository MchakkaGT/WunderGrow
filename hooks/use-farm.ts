import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  advanceBugAge,
  EGG_REFILL_INTERVAL_MS,
  isBugReady,
  MAX_EGG_INVENTORY,
  nextStage,
  STAGE_DURATIONS_MS,
  STAGE_ORDER,
  TRAYS,
  trayCapacity,
  hasFlag,
  completedModulesFromUserData,
  upgradeGrowthMultiplier,
  upgradeSellMultiplier,
  GOLDEN_BEETLE_CHANCE,
  GOLDEN_BEETLE_MULT,
  HEALTHY_BONUS_MULT,
  PER_MODULE_SELL_BONUS,
  BEETLE_BASE_COIN_REWARD,
  BEETLE_BASE_XP_REWARD,
  normalizeBugLifecycle,
  type BugStage,
  type FoodId,
  FOODS,
} from '@/constants/farm';
import {
  initFarmState,
  loadFarmState,
  saveFarmState,
} from '@/services/firebase';
import type { BugInstance, FarmState, FoodUsageRecord } from '@/types';

import { useAuth } from './use-auth';
import { useFarmEnvironment } from './use-farm-environment';
import { useUserData } from './use-user-data';

const TICK_INTERVAL_MS = 30 * 1000;

const FOOD_MAX_USES = 5;
const FOOD_WINDOW_MS = 30 * 60 * 1000;

function uid8(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function foodUsesRemaining(
  record: FoodUsageRecord | undefined,
  now: number,
): number {
  if (!record) return FOOD_MAX_USES;
  const windowExpired = now - record.windowStartAt >= FOOD_WINDOW_MS;
  if (windowExpired) return FOOD_MAX_USES;
  return Math.max(0, FOOD_MAX_USES - record.usesInWindow);
}

export function foodWindowResetsInMs(
  record: FoodUsageRecord | undefined,
  now: number,
): number {
  if (!record) return 0;
  const elapsed = now - record.windowStartAt;
  if (elapsed >= FOOD_WINDOW_MS) return 0;
  return FOOD_WINDOW_MS - elapsed;
}

function fastForward(
  state: FarmState,
  now: number,
  multiplier: number,
  envHealthyNow: boolean,
): FarmState {
  const elapsed = Math.max(0, now - state.lastUpdated);
  const scaled = elapsed * Math.max(0.1, multiplier);

  const trays: FarmState['trays'] = {};
  for (const trayId of Object.keys(state.trays)) {
    const bugsIn = state.trays[trayId]?.bugs ?? {};
    const bugsOut: Record<string, BugInstance> = {};
    for (const bugId of Object.keys(bugsIn)) {
      const b = bugsIn[bugId];
      const normalized = normalizeBugLifecycle(b.stage as BugStage, b.ageInStageMs);
      const advanced = advanceBugAge(normalized.stage, normalized.ageInStageMs + scaled);
      bugsOut[bugId] = {
        ...b,
        stage: advanced.stage,
        ageInStageMs: advanced.ageInStageMs,
        healthyRun: b.healthyRun && envHealthyNow,
      };
    }
    trays[trayId] = { bugs: bugsOut };
  }

  let eggs = state.inventory.eggs;
  let lastEggSpawnAt = state.inventory.lastEggSpawnAt || now;
  const eggElapsed = Math.max(0, now - lastEggSpawnAt);
  const newEggsRaw = Math.floor(eggElapsed / EGG_REFILL_INTERVAL_MS);
  if (newEggsRaw > 0 && eggs < MAX_EGG_INVENTORY) {
    const added = Math.min(newEggsRaw, MAX_EGG_INVENTORY - eggs);
    eggs += added;
    lastEggSpawnAt += added * EGG_REFILL_INTERVAL_MS;
  } else if (eggs >= MAX_EGG_INVENTORY) {
    lastEggSpawnAt = now;
  }

  return {
    ...state,
    lastUpdated: now,
    trays,
    inventory: { eggs, lastEggSpawnAt },
    foodUsage: state.foodUsage ?? {},
  };
}

function normalizeFarmState(state: FarmState): FarmState {
  const trays: FarmState['trays'] = {};
  for (const trayId of Object.keys(state.trays)) {
    const bugsIn = state.trays[trayId]?.bugs ?? {};
    const bugsOut: Record<string, BugInstance> = {};
    for (const bugId of Object.keys(bugsIn)) {
      const bug = bugsIn[bugId];
      const normalized = normalizeBugLifecycle(bug.stage as BugStage, bug.ageInStageMs ?? 0);
      const ageCap = normalized.stage === 'beetle' ? 0 : STAGE_DURATIONS_MS[normalized.stage];
      bugsOut[bugId] = {
        ...bug,
        stage: normalized.stage,
        ageInStageMs: Math.min(Math.max(0, normalized.ageInStageMs), ageCap),
      };
    }
    trays[trayId] = { bugs: bugsOut };
  }

  return {
    ...state,
    trays,
    foodUsage: state.foodUsage ?? {},
  };
}

export interface UseFarmReturn {
  farm: FarmState | null;
  loading: boolean;
  completedModules: number[];
  visibleTrayIds: string[];
  capacityFor: (trayId: string) => number;
  unlocked: boolean;
  effectiveMultiplier: number;
  canFeed: boolean;
  readyCount: number;
  foodUsesLeft: Record<string, number>;
  foodWindowResetsIn: (foodId: string) => number;
  plantEgg: (trayId: string) => Promise<void>;
  feedBug: (trayId: string, bugId: string, foodId: FoodId) => Promise<{ blocked: boolean }>;
  upgradeBug: (trayId: string, bugId: string) => Promise<void>;
  harvestBeetle: (trayId: string, bugId: string) => Promise<{ coins: number; xp: number; golden: boolean } | null>;
}

export function useFarm(): UseFarmReturn {
  const { user } = useAuth();
  const { userData, addCoins, addXP, consumeItem } = useUserData();
  const XP_PER_UPGRADE = 5;
  const { growthMultiplier, conditionScores } = useFarmEnvironment();

  const [farm, setFarm] = useState<FarmState | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setNowTick] = useState(0);
  const farmRef = useRef<FarmState | null>(null);

  const completedModules = useMemo(
    () => completedModulesFromUserData(userData?.completedLevels ?? {}),
    [userData?.completedLevels],
  );
  const unlocked = hasFlag('farmUnlocked', completedModules);
  const envEffective = hasFlag('envEffective', completedModules);
  const canFeed = hasFlag('feedingEnabled', completedModules);
  const sellBonus = hasFlag('sellBonus', completedModules);
  const recyclingEnabled = hasFlag('recyclingEnabled', completedModules);

  const baseMultiplier = envEffective ? growthMultiplier : 1;
  const equipmentBoost = upgradeGrowthMultiplier(userData?.ownedUpgrades);
  const effectiveMultiplier = baseMultiplier * equipmentBoost;

  const envHealthyNow = conditionScores.every((c) => c.score >= 0.5);

  // Initial load
  useEffect(() => {
    if (!user?.uid || !unlocked) {
      setLoading(false);
      setFarm(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const existing = (await loadFarmState(user.uid)) ?? (await initFarmState(user.uid));
      const now = Date.now();
      const normalized = normalizeFarmState(existing);
      const next = fastForward(normalized, now, effectiveMultiplier, envHealthyNow);
      if (!cancelled) {
        setFarm(next);
        farmRef.current = next;
        setLoading(false);
        saveFarmState(user.uid, next).catch(() => {});
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, unlocked]);

  // Heartbeat tick
  useEffect(() => {
    if (!unlocked || !farmRef.current) return;
    const id = setInterval(() => {
      const cur = farmRef.current;
      if (!cur) return;
      const now = Date.now();
      const next = fastForward(cur, now, effectiveMultiplier, envHealthyNow);
      farmRef.current = next;
      setFarm(next);
      setNowTick((n) => n + 1);
    }, TICK_INTERVAL_MS);
    return () => clearInterval(id);
  }, [unlocked, effectiveMultiplier, envHealthyNow]);

  const visibleTrayIds = useMemo(
    () => TRAYS.filter((t) => completedModules.includes(t.unlockedByModule)).map((t) => t.id),
    [completedModules],
  );

  const capacityFor = useCallback(
    (trayId: string) => trayCapacity(trayId, completedModules, userData?.ownedUpgrades),
    [completedModules, userData?.ownedUpgrades],
  );

  const commit = useCallback(
    async (mutator: (s: FarmState) => FarmState) => {
      if (!user?.uid || !farmRef.current) return;
      const cur = farmRef.current;
      const ff = fastForward(cur, Date.now(), effectiveMultiplier, envHealthyNow);
      const next = mutator(ff);
      const safe: FarmState = { ...next, foodUsage: next.foodUsage ?? {} };
      farmRef.current = safe;
      setFarm(safe);
      try {
        await saveFarmState(user.uid, safe);
      } catch (err) {
        console.log('[useFarm] save failed:', err);
      }
    },
    [user?.uid, effectiveMultiplier, envHealthyNow],
  );

  const plantEgg = useCallback(
    async (trayId: string) => {
      await commit((s) => {
        if (s.inventory.eggs <= 0) return s;
        const tray = s.trays[trayId] ?? { bugs: {} };
        const cap = trayCapacity(trayId, completedModules, userData?.ownedUpgrades);
        if (Object.keys(tray.bugs).length >= cap) return s;
        const bugId = uid8();
        const bug: BugInstance = {
          id: bugId,
          stage: 'egg',
          ageInStageMs: 0,
          plantedAt: Date.now(),
          healthyRun: envHealthyNow,
        };
        return {
          ...s,
          trays: { ...s.trays, [trayId]: { bugs: { ...tray.bugs, [bugId]: bug } } },
          inventory: { ...s.inventory, eggs: s.inventory.eggs - 1 },
        };
      });
    },
    [commit, completedModules, envHealthyNow, userData?.ownedUpgrades],
  );

  const feedBug = useCallback(
    async (trayId: string, bugId: string, foodId: FoodId): Promise<{ blocked: boolean }> => {
      if (!canFeed) return { blocked: true };
      const food = FOODS.find((f) => f.id === foodId);
      if (!food) return { blocked: true };

      const inventoryCount = userData?.inventory?.[food.unlockShopItemId] || 0;
      if (inventoryCount <= 0) {
        return { blocked: true };
      }

      await consumeItem(food.unlockShopItemId);

      await commit((s) => {
        const tray = s.trays[trayId];
        if (!tray) return s;
        const bug = tray.bugs[bugId];
        if (!bug || bug.stage === 'beetle') return s;
        const food = FOODS.find((f) => f.id === foodId);
        if (!food) return s;

        const dur = STAGE_DURATIONS_MS[bug.stage];
        const remaining_time = Math.max(0, dur - bug.ageInStageMs);
        const skip = remaining_time * food.speedBonus;
        const advanced = advanceBugAge(bug.stage, bug.ageInStageMs + skip);

        return {
          ...s,
          trays: {
            ...s.trays,
            [trayId]: {
              bugs: {
                ...tray.bugs,
                [bugId]: { ...bug, stage: advanced.stage, ageInStageMs: advanced.ageInStageMs },
              },
            },
          },
        };
      });

      return { blocked: false };
    },
    [commit, canFeed, consumeItem, userData?.inventory],
  );

  const upgradeBug = useCallback(
    async (trayId: string, bugId: string) => {
      await commit((s) => {
        const tray = s.trays[trayId];
        if (!tray) return s;
        const bug = tray.bugs[bugId];
        // Only guard against beetles (terminal) — readiness was already
        // verified by FarmCanvas via the <Bug> onReady callback, which fires
        // exactly when localAge hits the stage cap. We don't re-check
        // isBugReady here because fastForward's clamped ageInStageMs can be
        // behind localAge by up to the full heartbeat interval (30 s).
        if (!bug || bug.stage === 'beetle') return s;
        const advanced = nextStage(bug.stage);
        return {
          ...s,
          trays: {
            ...s.trays,
            [trayId]: {
              bugs: {
                ...tray.bugs,
                [bugId]: { ...bug, stage: advanced, ageInStageMs: 0 },
              },
            },
          },
        };
      });
      await addXP(XP_PER_UPGRADE);
    },
    [commit, addXP],
  );

  const harvestBeetle = useCallback(
    async (trayId: string, bugId: string) => {
      if (!user?.uid || !farmRef.current) return null;
      const tray = farmRef.current.trays[trayId];
      const bug = tray?.bugs?.[bugId];
      if (!bug || bug.stage !== 'beetle') return null;

      const isGolden = recyclingEnabled && Math.random() < GOLDEN_BEETLE_CHANCE;
      const moduleBonus = 1 + completedModules.length * PER_MODULE_SELL_BONUS;
      const healthBonus = bug.healthyRun ? HEALTHY_BONUS_MULT : 1;
      const moduleSellBonusMult = sellBonus ? 1.2 : 1;
      const equipSellMult = upgradeSellMultiplier(userData?.ownedUpgrades);
      const goldenMult = isGolden ? GOLDEN_BEETLE_MULT : 1;

      const coins = Math.round(
        BEETLE_BASE_COIN_REWARD * moduleBonus * healthBonus * moduleSellBonusMult * equipSellMult * goldenMult,
      );
      const xp = Math.round(BEETLE_BASE_XP_REWARD * moduleBonus);

      await commit((s) => {
        const t = s.trays[trayId];
        if (!t) return s;
        const { [bugId]: _removed, ...rest } = t.bugs;
        return {
          ...s,
          trays: { ...s.trays, [trayId]: { bugs: rest } },
          lifetimeBeetlesSold: (s.lifetimeBeetlesSold ?? 0) + 1,
        };
      });
      await addCoins(coins);
      await addXP(xp);
      return { coins, xp, golden: isGolden };
    },
    [user?.uid, completedModules.length, sellBonus, recyclingEnabled, addCoins, addXP, commit, userData?.ownedUpgrades],
  );

  const readyCount = useMemo(() => {
    if (!farm) return 0;
    let count = 0;
    for (const trayId of Object.keys(farm.trays)) {
      const bugs = farm.trays[trayId]?.bugs ?? {};
      for (const bugId of Object.keys(bugs)) {
        const b = bugs[bugId];
        if (isBugReady(b.stage, b.ageInStageMs)) count++;
      }
    }
    return count;
  }, [farm]);

  const foodUsesLeft = useMemo(() => {
    return Object.fromEntries(
      FOODS.map((f) => [f.id, userData?.inventory?.[f.unlockShopItemId] || 0]),
    );
  }, [userData?.inventory]);

  const foodWindowResetsIn = useCallback(
    (foodId: string): number => {
      return foodWindowResetsInMs(farm?.foodUsage?.[foodId], Date.now());
    },
    [farm],
  );

  return {
    farm,
    loading,
    completedModules,
    visibleTrayIds,
    capacityFor,
    unlocked,
    effectiveMultiplier,
    canFeed,
    readyCount,
    foodUsesLeft,
    foodWindowResetsIn,
    plantEgg,
    feedBug,
    upgradeBug,
    harvestBeetle,
  };
}

export { STAGE_ORDER, type BugStage };
