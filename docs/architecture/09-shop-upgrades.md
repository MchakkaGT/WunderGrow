# Shop & Upgrades System

The shop lets players spend in-game coins on food items and equipment upgrades. Purchases are validated against the player's current coins, level, and completed modules before being written to Firebase.

---

## Shop Items

### Food Items

Food items are consumed on individual bugs to accelerate growth. Each use reduces the remaining stage time by a percentage.

| Item | Speed Bonus | Unlock Level |
|------|------------|-------------|
| `wheat_bran` | 5% remaining time removed | Level 1 (default) |
| `carrot` | 7% remaining time removed | Level 2 |
| `potato` | 10% remaining time removed | Level 3 |

**Usage limit:** 5 uses per food type per 30-minute window, per bug. This is enforced by `FoodUsageRecord` in `users/{uid}/farm/foodUsage/{foodId}`.

Food usage is unlocked only after Module 3 (`feedingEnabled` flag in `use-farm.ts`).

### Equipment Upgrades

Equipment upgrades are permanent, one-time purchases stored in `users/{uid}/ownedUpgrades`.

| Upgrade | Effect | Coin Cost | Module Requirement |
|---------|--------|----------|--------------------|
| `upgrade_ventilation_fan` | +10% growth multiplier | 50 | Module 2 complete |
| `upgrade_heat_lamp` | +15% growth multiplier | 75 | Module 3 complete |
| `upgrade_extra_tray` | +1 tray capacity (all trays) + 20% sell price | 100 | Module 4 complete |

Equipment bonuses are additive to the environment multiplier:

```
effectiveMultiplier = growthMultiplier + fanBonus + lampBonus
```

---

## Purchase Flow

`buyUpgrade(upgradeId, cost, requirements?)` in `hooks/use-user-data.ts`:

1. Checks `userData.coins >= cost` — rejects if insufficient
2. If `requirements` provided, checks `userData.level >= requirements.level` and all required module IDs are in `completedLevels`
3. Calls `purchaseUpgrade(uid, upgradeId, cost, currentCoins, requirements)` in `services/firebase.ts`
4. Firebase function:
   - Verifies coins again server-side
   - Writes `users/{uid}/ownedUpgrades/{upgradeId}: { purchasedAt, cost }`
   - Deducts cost from `users/{uid}/coins`
   - Increments `users/{uid}/purchaseCount` (used by Shopaholic badge condition)

Purchases are **not** refundable. Each upgrade ID can only be purchased once; the shop UI hides already-owned items.

---

## Coin Sources and Sinks

### Sources
- Completing a lesson: 10 coins
- Completing a quiz (perfect): 25 coins
- Harvesting a beetle: 5+ coins (scaled by bonuses)
- Completing an interactive activity: 15 coins

### Sinks
- Food purchases (per use)
- Equipment upgrades (one-time)

---

## Shop Screen (`app/(tabs)/shop.tsx`)

The shop screen groups items into two sections: **Food** and **Equipment**. Each card shows:
- Item name and description
- Cost in coins
- A lock icon if the player does not meet level or module requirements
- An "Owned" badge if the upgrade has already been purchased
- A "Buy" button that calls `buyUpgrade`

A coin balance display at the top of the screen updates reactively from `useUserData`.

---

## Level Gating

The shop enforces two types of gates:

**Level gate** — the player's `level` (derived from XP as `floor(xp / 500) + 1`) must meet or exceed a minimum. This prevents new players from bypassing the learning curve by saving up coins.

**Module gate** — specific module quiz completions are required. Module gates are semantically meaningful: the heat lamp requires understanding temperature control (Module 3), and the extra tray requires sustainability knowledge (Module 4).

The UI displays the specific unlock condition to the player rather than a generic "locked" message, e.g. "Complete Module 3 to unlock."
