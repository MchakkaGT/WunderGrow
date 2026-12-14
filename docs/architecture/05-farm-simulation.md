# Farm Simulation Engine

The virtual farm is the core gameplay loop. It simulates the full mealworm lifecycle in real time, accelerated by environmental conditions and equipment upgrades.

---

## Lifecycle Stages

Each mealworm bug progresses through five sequential stages. The duration listed is the **base** time at a 1.0× growth multiplier.

| Stage | Base Duration | Asset |
|-------|--------------|-------|
| `egg` | 6 minutes | `Eggs.png` |
| `baby_larva` | 12 minutes | `larvae (1).png` |
| `mealworm` | 24 minutes | `Mealworm.png` |
| `pupa` | 18 minutes | `pupae.png` |
| `beetle` | — (terminal) | `Beetle.png` |

Total base cycle: **60 minutes** from egg to harvestable beetle.

At maximum environment quality (2.0× multiplier) the cycle takes 30 minutes. At minimum (0.5×) it takes 120 minutes.

---

## State Shape

Each bug is a `BugInstance` stored in `users/{uid}/farm/trays/{trayId}/bugs/{bugId}`:

```ts
interface BugInstance {
  stage: BugStage
  ageInStageMs: number   // time spent in current stage
  plantedAt: number      // Unix ms, for UI timers
  healthyRun: boolean    // true if all ticks since planting had score >= 0.5
}
```

The entire farm is loaded once and stored in the `use-farm` hook. Mutations are applied locally and persisted to Firebase after each action.

---

## Tick System

`use-farm.ts` runs a `setInterval` every **30 seconds**. On each tick, `fastForward(state, now, multiplier, envHealthyNow)` advances every bug:

```
elapsed = now - lastTickAt
adjustedElapsed = elapsed × effectiveMultiplier

for each bug in each tray:
  ageInStageMs += adjustedElapsed
  if ageInStageMs >= stageDuration → bug is "ready to advance"
  healthyRun = healthyRun && envHealthyNow
```

Bugs do **not** auto-advance to the next stage. The player must manually inspect a tray and tap "Advance" or "Harvest". This matches the real farming model where the farmer decides when to move larvae.

---

## Effective Multiplier

```
effectiveMultiplier = growthMultiplier × equipmentBonus
```

- `growthMultiplier` comes from `use-farm-environment` (0.5–2.0, based on conditions)
- `equipmentBonus`:
  - `upgrade_ventilation_fan`: +0.10
  - `upgrade_heat_lamp`: +0.15
  - Both owned: +0.25 (additive)

---

## Egg Inventory

The player starts with 3 eggs. Eggs auto-refill at 1 per 5 minutes up to a maximum of 10. The refill is computed lazily — no background process runs. Instead, `fastForward` calculates how many refills should have occurred based on `lastEggRefillAt` and the current time.

---

## Planting, Feeding, and Harvesting

### `plantEgg(trayId)`
- Decrements `inventory.eggs` by 1
- Creates a new `BugInstance` with `stage: 'egg'`, `ageInStageMs: 0`, `plantedAt: now`
- Fails silently if no eggs remain or tray is at capacity

### `feedBug(trayId, bugId, foodId)`
- Validates food uses remaining in the 30-minute window
- Applies a one-time speed bonus by reducing `ageInStageMs` by a negative delta:
  - `wheat_bran`: 5% of remaining stage time shaved off
  - `carrot`: 7%
  - `potato`: 10%
- Increments `foodUsage[foodId].usesInWindow`

### `upgradeBug(trayId, bugId)`
- Advances `stage` to the next value in the lifecycle sequence
- Resets `ageInStageMs` to 0
- Called when the player taps "Advance" on a ready bug

### `harvestBeetle(trayId, bugId)`
- Removes the beetle from the tray
- Calculates coins and XP rewards (see Harvest Rewards below)
- Calls `addCoins`, `addXP`, and `bumpBeetlesSold`

---

## Harvest Rewards

```
coins = BEETLE_BASE_COIN_REWARD (5)
      × moduleBonus       (1 + 0.1 × completedModuleCount)
      × healthBonus       (1.5 if healthyRun, else 1.0)
      × moduleSellBonus   (unlocked by module 4: ×1.2)
      × equipSellMult     (×1.2 if upgrade_extra_tray owned)
      × goldenMult        (3.0 if golden beetle, else 1.0)

xp = BEETLE_BASE_XP_REWARD (10) × moduleBonus
```

A **golden beetle** has a 5% chance of spawning when `recyclingEnabled` is true (module 6 completed). It provides a 3× coin multiplier.

A **healthy run** means every 30-second tick since the bug was planted recorded `envHealthyNow = true` (all conditions scored ≥ 0.5). It provides a 1.5× coin bonus.

---

## Tray Configuration

| Tray | Unlock Condition | Base Capacity | Capacity Bonuses |
|------|-----------------|--------------|-----------------|
| tray-1 | Always unlocked | 3 | +1 at modules 1, 3, 5 |
| tray-2 | Module 2 complete | 3 | +1 at modules 3, 5 |
| tray-3 | Module 6 complete | 3 | None |

`upgrade_extra_tray` from the shop adds +1 capacity to all owned trays.

---

## Module Feature Unlocks

Completing modules unlocks farm features. The hook reads `completedModules` from user data to gate behavior:

| Module | Flag | Effect |
|--------|------|--------|
| 1 | `farmUnlocked` | Farm tab becomes interactive |
| 2 | `envEffective` | Environment multiplier applies to growth |
| 3 | `feedingEnabled` | Food items can be used on bugs |
| 4 | `sellBonus` | +20% beetle sell price |
| 5 | `moodVisuals` | Bugs show happy/sad face based on conditions |
| 6 | `recyclingEnabled` | 5% chance of golden beetle (3× reward) |
