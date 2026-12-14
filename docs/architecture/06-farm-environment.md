# Farm Environment System

The environment system models temperature, humidity, and food level inside the mealworm tray. Each condition contributes a score that is combined into a single growth multiplier affecting how fast bugs age.

The system is defined in `constants/farm-environment.ts` and managed by `hooks/use-farm-environment.ts`.

---

## Conditions

### Temperature (°C)

| Range | Score |
|-------|-------|
| 25–30 | 1.0 (Optimal) |
| 20–34 | 0.5 (Acceptable) |
| Outside 20–35 | 0.0 (Poor) |

- UI range: 10–40 °C
- Default: 25 °C

### Humidity (%)

| Range | Score |
|-------|-------|
| 50–70 | 1.0 (Optimal) |
| 40–79 | 0.5 (Acceptable) |
| Outside 40–80 | 0.0 (Poor) |

- UI range: 20–90 %
- Default: 60 %

### Food Level (%)

| Range | Score |
|-------|-------|
| 70–100 | 1.0 (Optimal) |
| 40–69 | 0.5 (Acceptable) |
| Below 40 | 0.0 (Poor) |

- UI range: 0–100 %
- Default: 75 %

---

## Growth Multiplier Formula

```
avgScore = (tempScore + humidityScore + foodScore) / 3

growthMultiplier = 0.5 + (avgScore × 1.5)
```

| Scenario | avgScore | Multiplier |
|----------|---------|-----------|
| All optimal | 1.0 | 2.0× |
| All acceptable | 0.5 | 1.25× |
| All poor | 0.0 | 0.5× |
| Two optimal, one poor | 0.667 | 1.5× |

Range: **0.5× to 2.0×**. This is the `growthMultiplier` consumed by `use-farm.ts`.

---

## Multiplier Label Thresholds

The UI renders a colored label above the environment panel:

| Label | Threshold | Color |
|-------|-----------|-------|
| Excellent | ≥ 1.8 | `#0E7C81` (teal) |
| Good | ≥ 1.3 | `#21B5BC` (light teal) |
| Fair | ≥ 0.9 | `#B8860B` (dark goldenrod) |
| Poor | < 0.9 | `#B82329` (red) |

---

## `use-farm-environment` Hook

```ts
// Public interface
const {
  environment,        // { temperature, humidity, food }
  growthMultiplier,   // 0.5–2.0
  conditionScores,    // [{ key, score }, ...]
  loading,
  updateCondition,    // (key: string, value: number) => void
} = useFarmEnvironment(uid)
```

On mount, the hook calls `initFarmEnvironment(uid)` which seeds the defaults if the node does not yet exist, then opens a Firebase `onValue` listener on `users/{uid}/farmEnvironment`.

`updateCondition(key, value)` writes the new value to Firebase. The listener fires, recalculates all scores, and recomputes `growthMultiplier`.

**Firebase path:** `users/{uid}/farmEnvironment/{ temperature, humidity, food, growthMultiplier, lastUpdated }`

---

## Condition Module Gate

Environment effects on growth are only active after the player completes **Module 2** (`envEffective` flag in `use-farm.ts`). Before that, the environment panel is visible but `effectiveMultiplier` is clamped to 1.0 — the player can adjust sliders but they have no effect. This is intentional: the module teaches the science behind environmental conditions before those conditions matter in the game.

---

## Environment UI (`app/(tabs)/index.tsx`)

The farm screen renders a `ConditionRow` for each condition:

```
[Temperature]  [Optimal ●]  25 °C  (20–35)  [-] [+]
[Humidity   ]  [Good    ●]  60 %   (40–80)  [-] [+]
[Food Level ]  [Poor    ●]  30 %   (40–70)  [-] [+]
```

The `scoreCondition()` helper maps a numeric value to 1.0 / 0.5 / 0.0 for display. The `[-]` and `[+]` buttons call `updateCondition` with a step of ±1 for temperature and humidity and ±5 for food level.

A tip banner below the rows shows guidance for the worst-scoring condition, e.g. "Temperature is too low — increase it to 25–30 °C for optimal growth."
