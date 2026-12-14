# Firebase Database Schema

All persistent data lives in Firebase Realtime Database. There is no SQL layer. The schema below documents every node path the application reads or writes.

---

## Node Map

```
(root)
├── users/
│   └── {uid}/
│       ├── email: string
│       ├── role: 'individual' | 'teacher' | 'parent' | 'student'
│       ├── teacherId?: string          ← students only
│       ├── groupId?: string            ← students only
│       ├── createdAt: ISO timestamp
│       ├── xp: number
│       ├── level: number               ← floor(xp / 500) + 1
│       ├── farmName: string
│       ├── coins: number
│       ├── moduleProgress: number
│       ├── modulesCompleted: number    ← quiz completion count (0–4)
│       ├── perfectQuizzes: number
│       ├── purchaseCount: number
│       ├── ownedUpgrades/
│       │   └── {upgradeId}/
│       │       ├── purchasedAt: ISO timestamp
│       │       └── cost: number
│       ├── modules/
│       │   ├── module1: boolean
│       │   ├── module2: boolean
│       │   └── ... module10: boolean
│       ├── completedLevels/
│       │   └── {levelId}: boolean      ← e.g. 'mod1-L1', 'mod1-Q1'
│       ├── preferences/
│       │   ├── notifications: boolean
│       │   ├── sound: boolean
│       │   ├── language: string        ← locale code, e.g. 'en'
│       │   └── darkMode: boolean
│       └── farm/                       ← see FarmState below
│           ├── trays/
│           │   └── {trayId}/
│           │       └── bugs/
│           │           └── {bugId}/
│           │               ├── stage: BugStage
│           │               ├── ageInStageMs: number
│           │               ├── plantedAt: number   ← Unix ms
│           │               └── healthyRun: boolean
│           ├── inventory/
│           │   └── eggs: number
│           ├── lastEggRefillAt: number
│           ├── lifetimeBeetlesSold: number
│           ├── foodUsage/
│           │   └── {foodId}/
│           │       ├── usesInWindow: number
│           │       └── windowStartAt: number
│           └── streak/
│               ├── days: number
│               └── lastLoginAt: ISO timestamp
│
├── leaderboard/
│   └── {uid}/
│       ├── uid: string
│       ├── xp: number
│       ├── level: number
│       ├── farmName: string
│       ├── modulesCompleted: number
│       ├── teacherId?: string
│       ├── groupId?: string
│       └── lastActive: ISO timestamp
│
├── userBadges/
│   └── {uid}/
│       └── {badgeId}/
│           └── unlockedAt: ISO timestamp
│
├── role_directories/
│   └── {role}/
│       └── {uid}/
│           ├── email: string
│           └── createdAt: ISO timestamp
│
└── modules/
    └── {moduleId}/
        └── {levelId}/
            └── (lesson / quiz / interactive content)
```

---

## Key Types

### BugStage

```
'egg' | 'baby_larva' | 'mealworm' | 'pupa' | 'beetle'
```

### FarmState (flattened Firebase path `users/{uid}/farm/`)

| Field | Type | Description |
|-------|------|-------------|
| `trays` | Record\<trayId, TrayState\> | All tray data |
| `inventory.eggs` | number | Current egg count (0–10) |
| `lastEggRefillAt` | number | Unix ms of last refill tick |
| `lifetimeBeetlesSold` | number | Running total for badges |
| `foodUsage` | Record\<foodId, FoodUsageRecord\> | Rate-limiting per food type |
| `streak.days` | number | Consecutive login days |
| `streak.lastLoginAt` | string | ISO timestamp |

### FoodUsageRecord

```ts
{ usesInWindow: number, windowStartAt: number }
```

The window is 30 minutes. Up to 5 uses allowed per window per food type.

---

## Leaderboard vs. Users Node

User progression data is stored in `users/{uid}` and **also** mirrored to `leaderboard/{uid}`. The duplication exists because Firebase Security Rules restrict `users/{uid}` reads to the owning user, but the leaderboard must be readable by all authenticated users. `syncLeaderboardEntry` is called after XP updates and quiz completions to keep the mirror current.

---

## Module Content Node

Lesson and quiz content is stored server-side in `modules/{moduleId}/{levelId}` rather than shipped as part of the app bundle. `getModules()` in `services/firebase.ts` fetches and deserializes the full tree on startup. The local `data/modules.json` file serves as a development fallback but is not used in production.
