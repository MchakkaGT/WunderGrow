# Modules & Content System

The learning system is organized into modules, each containing a sequence of levels. A level is one of three types: Lesson, Quiz, or Interactive Activity.

---

## Content Structure

```
Module
├── id: string              (e.g. 'module1')
├── title: string
├── topic: string
├── orderIndex: number
└── levels: Level[]
    ├── Lesson
    │   ├── id: string      (e.g. 'mod1-L1')
    │   ├── type: 'lesson'
    │   ├── title: string
    │   └── pages: LessonPage[]
    │       ├── text: string
    │       ├── imageUrl?: string
    │       └── annotatedTerms?: string[]
    ├── Quiz
    │   ├── id: string      (e.g. 'mod1-Q1')
    │   ├── type: 'quiz'
    │   ├── title: string
    │   └── questions: QuizQuestion[]
    │       ├── prompt: string
    │       ├── options: string[]
    │       └── correctIndex: number
    └── Interactive
        ├── id: string
        ├── type: 'dragdrop' | 'matching'
        └── (activity-specific data)
```

---

## Six Modules

| Module | Topic |
|--------|-------|
| 1 | Mealworm biology and lifecycle stages |
| 2 | Housing, environmental requirements |
| 3 | Diet, feeding practices |
| 4 | Sustainability and environmental impact |
| 5 | Harvesting and post-harvest handling |
| 6 | Scaling up — industrial and commercial farming |

Each module contains 2 lessons, 1 quiz, and 1 interactive activity (Module 6's interactive activity is not yet implemented).

---

## Content Loading

`getModules()` in `services/firebase.ts` reads from `modules/{moduleId}/{levelId}` in Firebase Realtime Database and returns a sorted `Module[]`. Levels within each module are sorted by `orderIndex`.

The content was authored in `data/modules.json` and uploaded to Firebase. The local JSON file remains in the repository as a reference but the app reads from Firebase at runtime.

---

## Lesson Viewer (`app/lesson.tsx`)

The lesson screen is a modal stack screen. It receives `moduleId` and `levelId` as route params and renders `LessonBody` with the matching level data.

`LessonBody` renders each page sequentially with a "Next" button. The final page shows a "Complete" button that triggers:

1. `addXP(LESSON_XP_REWARD)` via `useUserData`
2. `addCoins(LESSON_COIN_REWARD)` via `useUserData`
3. `markLevelComplete(levelId)` — idempotent; XP and coins are only awarded once

Annotated terms in lesson text are detected by `AnnotatedText`, which wraps highlighted words in a `TouchableOpacity`. Tapping a term shows an inline definition drawn from `constants/definitions.ts`.

---

## Quiz Viewer (`app/quiz.tsx`)

The quiz screen renders one `QuizQuestion` at a time. After each answer the correct answer is revealed and the player taps "Next". After the final question:

- `completeQuiz(levelId, earnedXP, isPerfect)` is called on `useUserData`
  - Marks the quiz level complete
  - Awards XP proportional to correct answers
  - Increments `perfectQuizzes` if all answers were correct
  - Updates `leaderboard/{uid}/modulesCompleted`
- A `CoinRewardModal` overlays the result screen

XP scaling: each correct answer contributes `QUIZ_XP_PER_QUESTION`; a perfect score awards a bonus multiplier.

---

## Interactive Activities (`app/interactive.tsx`)

Two activity types are supported:

**Drag-and-Drop** — The player drags labeled cards into target drop zones. Implemented with `react-native-gesture-handler` and `react-native-reanimated`. A card snaps back if dropped in the wrong zone; correct placements lock in place.

**Matching** — Two columns of items; tapping one item in each column selects a pair. Correct pairs highlight green and are removed from the pool; incorrect pairs flash red and reset selection.

Both activities award coins on completion via `addCoins`.

---

## Progress Tracking

Completed level IDs are stored in `users/{uid}/completedLevels/{levelId}: true`. The modules screen reads this map to render:

- A checkmark on completed lessons and quizzes
- A lock icon on levels whose prerequisite has not been completed
- A star icon on quiz levels completed with a perfect score

The level unlock rule is sequential: `mod1-L2` requires `mod1-L1`, `mod1-Q1` requires `mod1-L2`, etc.

---

## Coin & XP Rewards Summary

| Action | XP | Coins |
|--------|----|-------|
| Complete a lesson | 20 | 10 |
| Complete a quiz (per correct answer) | 5 | — |
| Perfect quiz bonus | ×1.5 XP | 25 |
| Complete an interactive activity | 10 | 15 |
| Harvest a beetle (base) | 10 | 5 |

All rewards are idempotent — replaying a completed level grants no additional XP or coins.
