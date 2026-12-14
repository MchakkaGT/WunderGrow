/**
 * Farm gameplay configuration: lifecycle stages, durations, food, rewards,
 * tray capacities, and the module → unlock map.
 *
 * Designed for K-5 audience: 1-hour base cycle so a kid playing after school
 * can plant eggs and harvest beetles before bed (or sooner with good
 * environment). Tune `STAGE_DURATIONS_MS` if you need shorter/longer.
 */

import type { ImageSourcePropType } from 'react-native';

// ── Lifecycle stages ─────────────────────────────────────────────────────────
export type BugStage = 'egg' | 'larva' | 'pupa' | 'beetle';
export type LegacyBugStage = BugStage | 'baby_larva' | 'mealworm';

export const STAGE_ORDER: BugStage[] = ['egg', 'larva', 'pupa', 'beetle'];

export const STAGE_LABELS: Record<BugStage, string> = {
  egg: 'Egg',
  larva: 'Larva',
  pupa: 'Pupa',
  beetle: 'Adult Beetle',
};

// Milliseconds spent in each stage at base (1.0×) growth multiplier.
// Beetle is terminal — it stays a beetle until harvested, no further timer.
export const STAGE_DURATIONS_MS: Record<BugStage, number> = {
  egg: 6 * 60 * 1000,     // 6 min
  larva: 36 * 60 * 1000,  // 36 min
  pupa: 18 * 60 * 1000,   // 18 min
  beetle: 0,              // terminal — wait for harvest
};

// Total base cycle (egg → beetle): 60 min. With 2.0× optimal env: 30 min.
// With 0.5× poor env: 120 min.
export const TOTAL_CYCLE_MS = STAGE_ORDER.reduce(
  (sum, s) => sum + STAGE_DURATIONS_MS[s],
  0,
);

// Asset paths per stage. These resolve at module load via require().
export const STAGE_IMAGES: Record<BugStage, ImageSourcePropType> = {
  egg: require('@/assets/images/Icons/Eggs.png'),
  larva: require('@/assets/images/Icons/Mealworm.png'),
  pupa: require('@/assets/images/pupae.png'),
  beetle: require('@/assets/images/Icons/Beetle.png'),
};

// ── Tray / capacity ──────────────────────────────────────────────────────────
export const TRAY_BASE_CAPACITY = 3;
export const MAX_TRAYS = 3;

export interface TrayInfo {
  id: string;
  unlockedByModule: number; // 0 = always unlocked
  capacityBonusByModule: Record<number, number>; // module# → +slots
  artKind: 'horizontal' | 'vertical';
}

export const TRAYS: TrayInfo[] = [
  { id: 'tray-1', unlockedByModule: 1, capacityBonusByModule: { 1: 1, 3: 1, 5: 1 }, artKind: 'horizontal' },
  { id: 'tray-2', unlockedByModule: 2, capacityBonusByModule: { 3: 1, 5: 1 }, artKind: 'horizontal' },
  { id: 'tray-3', unlockedByModule: 6, capacityBonusByModule: {},               artKind: 'vertical' },
];

/**
 * How many bugs can a tray hold given the current set of completed modules
 * and any owned shop equipment that grants capacity (e.g. extra-tray crate).
 */
export function trayCapacity(
  trayId: string,
  completedModules: number[],
  ownedUpgrades?: Record<string, unknown>,
): number {
  const info = TRAYS.find((t) => t.id === trayId);
  if (!info) return 0;
  let cap = TRAY_BASE_CAPACITY;
  for (const m of completedModules) {
    cap += info.capacityBonusByModule[m] ?? 0;
  }
  cap += upgradeCapacityBonus(ownedUpgrades);
  return cap;
}

// ── Food / feeding ───────────────────────────────────────────────────────────
export type FoodId = 'wheat_bran' | 'carrot' | 'potato';

export interface FoodInfo {
  id: FoodId;
  emoji: string;
  unlockShopItemId: string; // matches shop.tsx item ids
  speedBonus: number;       // 0.05 = -5% remaining time
}

export const FOODS: FoodInfo[] = [
  { id: 'wheat_bran', emoji: '🌾', unlockShopItemId: 'upgrade_wheat_bran', speedBonus: 0.05 },
  { id: 'carrot',     emoji: '🥕', unlockShopItemId: 'upgrade_carrots',    speedBonus: 0.07 },
  { id: 'potato',     emoji: '🥔', unlockShopItemId: 'upgrade_potatoes',   speedBonus: 0.10 },
];

// ── Equipment upgrades (passive farm-wide effects) ──────────────────────────
// Bought from the shop. Stack multiplicatively with env multiplier.
export interface EquipmentInfo {
  id: string;
  emoji: string;
  /** Permanent growth-rate boost while owned (0.10 = +10%). */
  growthBoost?: number;
  /** Capacity bonus added to every owned tray. */
  capacityBonus?: number;
  /** Multiplicative bonus to coins earned per beetle sold (0.20 = +20%). */
  sellBonus?: number;
}

export const EQUIPMENT: EquipmentInfo[] = [
  { id: 'upgrade_ventilation_fan', emoji: '🌬️', growthBoost: 0.10 },
  { id: 'upgrade_heat_lamp',       emoji: '🔆', growthBoost: 0.15 },
  // Extra tray: more capacity AND more coins per beetle (bigger operation = bulk price)
  { id: 'upgrade_extra_tray',      emoji: '📦', capacityBonus: 1, sellBonus: 0.20 },
];

/**
 * Multiplier contribution from owned shop equipment.
 * Returns 1.0 if nothing owned.
 */
export function upgradeGrowthMultiplier(
  ownedUpgrades: Record<string, unknown> | undefined,
): number {
  if (!ownedUpgrades) return 1;
  let mult = 1;
  for (const eq of EQUIPMENT) {
    if (eq.growthBoost && ownedUpgrades[eq.id]) {
      mult *= 1 + eq.growthBoost;
    }
  }
  return mult;
}

/**
 * Sell-price bonus contribution from owned shop equipment.
 * Returns 1.0 if nothing owned. Stacks multiplicatively with module/health
 * bonuses inside harvestBeetle.
 */
export function upgradeSellMultiplier(
  ownedUpgrades: Record<string, unknown> | undefined,
): number {
  if (!ownedUpgrades) return 1;
  let mult = 1;
  for (const eq of EQUIPMENT) {
    if (eq.sellBonus && ownedUpgrades[eq.id]) {
      mult *= 1 + eq.sellBonus;
    }
  }
  return mult;
}

/**
 * Extra slots-per-tray contributed by owned equipment.
 */
export function upgradeCapacityBonus(
  ownedUpgrades: Record<string, unknown> | undefined,
): number {
  if (!ownedUpgrades) return 0;
  let bonus = 0;
  for (const eq of EQUIPMENT) {
    if (eq.capacityBonus && ownedUpgrades[eq.id]) {
      bonus += eq.capacityBonus;
    }
  }
  return bonus;
}

// ── Rewards ──────────────────────────────────────────────────────────────────
export const BEETLE_BASE_COIN_REWARD = 5;
export const BEETLE_BASE_XP_REWARD = 10;
export const HEALTHY_BONUS_MULT = 1.5;     // +50% if env stayed ≥ 0.5 throughout
export const PER_MODULE_SELL_BONUS = 0.1;  // +10% per completed module
export const GOLDEN_BEETLE_CHANCE = 0.05;  // 5% drop, mod-6+ only
export const GOLDEN_BEETLE_MULT = 3;       // 3× sell value

// ── Egg auto-refill ──────────────────────────────────────────────────────────
export const EGG_REFILL_INTERVAL_MS = 5 * 60 * 1000; // 1 free egg every 5 min
export const MAX_EGG_INVENTORY = 10;
export const STARTING_EGGS = 4;

// ── Module → farm unlock map ────────────────────────────────────────────────
// Each completed module unlocks one farm feature thematically tied to the
// module's lesson content.
export interface ModuleUnlock {
  module: number;
  flag: 'farmUnlocked' | 'envEffective' | 'feedingEnabled' | 'sellBonus' | 'moodVisuals' | 'recyclingEnabled';
  blurb: string; // Shown in farm UI when unlock fires
}

export const MODULE_UNLOCKS: ModuleUnlock[] = [
  { module: 1, flag: 'farmUnlocked',     blurb: 'Your farm is ready! Tap an egg to plant it.' },
  { module: 2, flag: 'envEffective',     blurb: 'Tray 2 unlocked! Environment now changes growth speed.' },
  { module: 3, flag: 'feedingEnabled',   blurb: 'You can feed bugs and clean trays now!' },
  { module: 4, flag: 'sellBonus',        blurb: 'Beetles now sell for more coins (+20%)!' },
  { module: 5, flag: 'moodVisuals',      blurb: 'Bugs now show happy and sad faces.' },
  { module: 6, flag: 'recyclingEnabled', blurb: 'Tray 3 unlocked + golden beetles can appear!' },
];

export type FarmFlag = ModuleUnlock['flag'];

/**
 * Counts the player's completed modules (1..6) by checking quiz completion.
 * A module is "complete" when its terminal quiz `mod{N}-Q1` is in
 * completedLevels. Mirrors the leaderboard rule in use-user-data.ts.
 */
export function completedModulesFromUserData(
  completedLevels: Record<string, boolean>,
): number[] {
  const out: number[] = [];
  for (let n = 1; n <= 6; n++) {
    if (completedLevels[`mod${n}-Q1`]) out.push(n);
  }
  return out;
}

/**
 * True if the given farm flag is unlocked by the player's progress.
 */
export function hasFlag(flag: FarmFlag, completedModules: number[]): boolean {
  const required = MODULE_UNLOCKS.find((u) => u.flag === flag)?.module;
  if (required === undefined) return false;
  return completedModules.includes(required);
}

// ── Online boosts (stack multiplicatively with env multiplier) ──────────────
export const DAILY_LOGIN_BOOST = 0.1;       // +10% for 24h after login
export const STREAK_3_DAY_BOOST = 0.2;      // +20% with 3-day streak
export const STREAK_7_DAY_BOOST = 0.3;      // +30% with 7-day streak
export const QUIZ_COMPLETION_INSTANT_ADVANCE = true; // skip one stage of one bug

// ── Helpers ──────────────────────────────────────────────────────────────────
/**
 * Pure function: given a bug's current stage and accumulated age in that
 * stage, clamp the age at the stage duration. Bugs do NOT auto-advance —
 * they sit at 100% waiting for the user to tap and manually upgrade. This
 * is the "check in to progress" mechanic; encourages daily engagement.
 */
export function advanceBugAge(
  stage: LegacyBugStage,
  ageInStageMs: number,
): { stage: BugStage; ageInStageMs: number } {
  const normalizedStage = normalizeBugStage(stage);
  if (normalizedStage === 'beetle') return { stage: normalizedStage, ageInStageMs: 0 };
  const dur = STAGE_DURATIONS_MS[normalizedStage];
  return { stage: normalizedStage, ageInStageMs: Math.min(Math.max(0, ageInStageMs), dur) };
}

/**
 * Returns the stage that follows the given one (or 'beetle' if already at end).
 */
export function nextStage(stage: LegacyBugStage): BugStage {
  const normalizedStage = normalizeBugStage(stage);
  const idx = STAGE_ORDER.indexOf(normalizedStage);
  return STAGE_ORDER[idx + 1] ?? 'beetle';
}

/**
 * True when a bug is "ready" to interact:
 *   - non-beetle bugs at 100% of their stage → tap to upgrade
 *   - beetle bugs → tap to harvest
 */
export function isBugReady(stage: BugStage, ageInStageMs: number): boolean {
  if (stage === 'beetle') return true;
  return ageInStageMs >= STAGE_DURATIONS_MS[stage];
}

/**
 * Progress within current stage as 0..1. Beetles report 1.
 */
export function stageProgress(stage: BugStage, ageInStageMs: number): number {
  if (stage === 'beetle') return 1;
  const dur = STAGE_DURATIONS_MS[stage];
  if (dur <= 0) return 0;
  return Math.min(1, Math.max(0, ageInStageMs / dur));
}

/**
 * Time (ms) until this bug is ready to upgrade to the next stage at the
 * given multiplier. Returns 0 if already ready or already a beetle.
 */
export function timeUntilReadyMs(
  stage: BugStage,
  ageInStageMs: number,
  multiplier: number,
): number {
  if (stage === 'beetle' || multiplier <= 0) return 0;
  const remaining = STAGE_DURATIONS_MS[stage] - ageInStageMs;
  return Math.max(0, remaining / multiplier);
}

export function formatEta(ms: number): string {
  if (ms <= 0) return 'Ready!';
  const minutes = Math.ceil(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return remMinutes ? `${hours}h ${remMinutes}m` : `${hours}h`;
}

export function normalizeBugStage(stage: LegacyBugStage): BugStage {
  if (stage === 'baby_larva' || stage === 'mealworm') return 'larva';
  return stage;
}

export function normalizeBugLifecycle(
  stage: LegacyBugStage,
  ageInStageMs: number,
): { stage: BugStage; ageInStageMs: number } {
  if (stage === 'baby_larva') {
    return {
      stage: 'larva',
      ageInStageMs: Math.min(Math.max(0, ageInStageMs), STAGE_DURATIONS_MS.larva),
    };
  }

  if (stage === 'mealworm') {
    const migratedAge = 12 * 60 * 1000 + Math.max(0, ageInStageMs);
    return {
      stage: 'larva',
      ageInStageMs: Math.min(migratedAge, STAGE_DURATIONS_MS.larva),
    };
  }

  return advanceBugAge(stage, ageInStageMs);
}
