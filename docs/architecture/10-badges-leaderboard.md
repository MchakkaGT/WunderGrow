# Badges & Leaderboard

---

## Badge System

Badges are achievements that unlock automatically when the player satisfies a predefined condition. All badge definitions live in `constants/badges.ts` as plain objects with a `condition` function.

### Badge Definitions

| ID | Name | Condition | Icon |
|----|------|-----------|------|
| `firstSteps` | First Steps | Any lesson completed | 🌱 |
| `quizWhiz` | Quiz Whiz | Score 100% on any quiz | 🧠 |
| `bugScholar` | Bug Scholar | Complete mod1-L1 and mod1-L2 | 📚 |
| `farmBuilder` | Farm Builder | Farm name changed from "My Farm" | 🏗️ |
| `greenThumb` | Green Thumb | Reach level 5 (2000 XP) | 🌿 |
| `mealwormMaster` | Mealworm Master | Complete all 4 module quizzes | 🏆 |
| `shopaholic` | Shopaholic | Make 10 purchases | 🛒 |
| `sustainabilityStar` | Sustainability Star | Complete mod4-L1 and mod4-L2 | ⭐ |

### Auto-Unlock Mechanism

`useUserData` evaluates all badge conditions on every user data state change:

```ts
BADGE_DEFINITIONS.forEach(badge => {
  if (!unlockedBadges.has(badge.id) && badge.condition(userData)) {
    unlockBadge(uid, badge.id)   // writes to userBadges/{uid}/{badgeId}
  }
})
```

`unlockedBadges` is a `Set<string>` loaded from `userBadges/{uid}` in Firebase at session start. `unlockBadge` writes `{ unlockedAt: ISO timestamp }` and adds the ID to the local set, preventing duplicate writes.

### Condition Function Shape

```ts
interface BadgeDefinition {
  id: string
  name: string
  description: string
  icon: string
  condition: (userData: UserData) => boolean
}
```

Example:
```ts
{
  id: 'quizWhiz',
  condition: (u) => u.perfectQuizzes > 0
}
```

Conditions are pure functions with no side effects. They are called frequently and must be cheap.

### Badge Storage

**Firebase path:** `userBadges/{uid}/{badgeId}/unlockedAt: ISO timestamp`

This node is separate from `users/{uid}` so it can have looser read rules — a future leaderboard feature could display others' badges without granting full profile read access.

### Badges Screen (`app/(tabs)/badges.tsx`)

Renders a grid of all badge cards. Locked badges are shown in grayscale. Unlocked badges show the unlock date. A progress bar below each locked badge shows how close the player is (e.g., "3 / 4 quizzes complete").

---

## Leaderboard

### Data Structure

Each user has a mirror entry at `leaderboard/{uid}`:

```ts
{
  uid: string
  xp: number
  level: number
  farmName: string
  modulesCompleted: number   // quiz completions (0–4)
  teacherId?: string
  groupId?: string
  lastActive: ISO timestamp
}
```

This node is publicly readable by all authenticated users. The main `users/{uid}` node is restricted to the owner.

### Ranking

`getLeaderboardData()` returns all entries sorted by `xp` descending. `getLeaderboardByModules()` sorts by `modulesCompleted` descending, then `xp` as a tiebreaker. The screen toggles between both views.

### Sync

`syncLeaderboardEntry(uid, data)` is called:
- After any XP gain (`addXP`)
- After quiz completion (`markLevelComplete`)
- On user data load, to create the entry if it is missing

The sync is fire-and-forget. Stale leaderboard data by a few seconds is acceptable.

### Leaderboard Screen

The leaderboard is presented as a modal overlay launched from `badges.tsx`. It shows:
- Rank number
- Farm name
- XP or modules completed (depending on selected sort)
- Level badge

The current user's row is highlighted. The leaderboard does not auto-refresh; the player taps a refresh button to fetch the latest data.

### Role-Based Filtering

Teachers see all students in their groups. Students see classmates in the same group. Individual players see the global leaderboard. Parents see their children's entries. Filtering is done client-side after fetching all entries the user is permitted to read via Firebase Security Rules.
