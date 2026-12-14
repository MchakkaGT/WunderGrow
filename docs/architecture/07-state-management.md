# State Management

WunderGrow uses React's built-in primitives for all state: `useState`, `useEffect`, `useContext`, and custom hooks. There is no third-party state library (no Redux, Zustand, MobX, etc.).

---

## State Layers

```
┌──────────────────────────────────────────────────────────┐
│ Global (React Context — survives navigation)              │
│   ThemeContextProvider      dark/light override + scheme  │
│   LanguageContextProvider   active locale code            │
└──────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────┐
│ Per-screen / session (custom hooks — unmount on leave)    │
│   useAuth          Firebase user object + loading         │
│   useUserData      XP, coins, level, badges, upgrades     │
│   useFarm          Farm state, tick engine, actions       │
│   useFarmEnvironment  Conditions, growth multiplier       │
└──────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────┐
│ Local (AsyncStorage — persists across sessions)           │
│   @wundergrow/darkMode    boolean string                  │
│   @wundergrow/language    locale code string              │
│   @wundergrow/notifications  boolean string               │
│   @wundergrow/sound          boolean string               │
└──────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────┐
│ Remote (Firebase Realtime Database — authoritative)       │
│   users/{uid}/...          profile, progress, farm        │
│   leaderboard/{uid}/...    public-readable mirror         │
│   userBadges/{uid}/...     unlocked achievements          │
└──────────────────────────────────────────────────────────┘
```

---

## `useAuth` Hook

Source: `hooks/use-auth.ts`

Subscribes to Firebase auth state via `onAuthChange`. Returns the current `User | null` and a `loading` flag that is `true` until the initial auth state resolves. All auth operations (sign in, sign up, sign out, etc.) are thin wrappers delegating to `services/firebase.ts`.

```ts
const { user, loading, signIn, signUp, signOut, reloadUser } = useAuth()
```

Used only in `app/_layout.tsx` to drive routing decisions. Individual screens read the user uid via a passed prop or via context.

---

## `useUserData` Hook

Source: `hooks/use-user-data.ts`

Opens a Firebase `onValue` listener on `users/{uid}` when the uid changes. Keeps a local `userData` mirror in state. Every write (add XP, add coins, mark level complete) immediately updates Firebase; the listener echo confirms the write, but the optimistic local state is not rolled back on failure.

Badge evaluation runs on every state update:

```ts
useEffect(() => {
  if (!userData) return
  BADGE_DEFINITIONS.forEach(badge => {
    if (!unlockedBadges.has(badge.id) && badge.condition(userData)) {
      unlockBadge(uid, badge.id)
    }
  })
}, [userData])
```

Public write functions:
- `addXP(amount, levelId?)` — idempotent; skips if levelId already in completedLevels
- `addCoins(amount, levelId?)` — same guard
- `markLevelComplete(levelId)` — writes to completedLevels + updates leaderboard
- `recordPerfectQuiz(levelId)` — increments perfectQuizzes
- `completeQuiz(levelId, earnedXP, isPerfect)` — orchestrates all quiz completion writes
- `buyUpgrade(upgradeId, cost, requirements?)` — validates, deducts coins, writes upgrade

---

## `useFarm` Hook

Source: `hooks/use-farm.ts`

Owns the entire farm simulation. On mount it calls `loadFarmState(uid)` and stores the result. A `setInterval` fires every 30 seconds and calls `fastForward` to advance bug ages.

All user actions are synchronous local mutations followed by a debounced `saveFarmState(uid, state)` call. The farm screen never waits for a Firebase round-trip before updating the UI.

Key exported values:
```ts
const {
  farm,                  // FarmState | null
  loading,               // initial load
  effectiveMultiplier,   // growthMultiplier × equipment
  plantEgg,
  feedBug,
  upgradeBug,
  harvestBeetle,
} = useFarm(uid, userData, growthMultiplier)
```

The hook receives `growthMultiplier` from `useFarmEnvironment` (passed down from the farm screen), creating a one-way data flow: environment → farm.

---

## `useFarmEnvironment` Hook

Source: `hooks/use-farm-environment.ts`

Opens a Firebase `onValue` listener on `users/{uid}/farmEnvironment`. Recalculates `growthMultiplier` and `conditionScores` whenever the listener fires. `updateCondition` writes directly to Firebase; the listener handles the state update.

---

## Context Providers

### `ThemeContextProvider` (`contexts/theme-context.tsx`)

Reads `@wundergrow/darkMode` from AsyncStorage on mount. Exposes:
- `colorScheme: 'light' | 'dark'` — follows system unless `darkModeOverride` is set
- `setDarkModeOverride(bool)` — writes to AsyncStorage and updates context

### `LanguageContextProvider` (`contexts/language-context.tsx`)

Reads `@wundergrow/language` from AsyncStorage on mount. Exposes:
- `languageCode: string` — defaults to `'en'`
- `setLanguage(code)` — writes to AsyncStorage and triggers re-render of all translated strings

---

## Data Flow Summary

```
Firebase Realtime DB
  │ onValue listener
  ▼
useUserData / useFarm / useFarmEnvironment
  │ state
  ▼
(tabs)/index.tsx, modules.tsx, shop.tsx, badges.tsx
  │ callbacks (addXP, plantEgg, buyUpgrade, ...)
  ▼
services/firebase.ts write functions
  │ set / update
  ▼
Firebase Realtime DB  (round-trip; listener confirms)
```

Theme and language flow through React Context and never touch Firebase after the initial preference load.
