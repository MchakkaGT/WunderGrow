# Architecture Overview

WunderGrow is a cross-platform educational app built with Expo / React Native. It targets Android, iOS, and web from a single TypeScript codebase. The backend is entirely Firebase (Authentication + Realtime Database); there is no custom server.

---

## High-Level Layers

```
┌─────────────────────────────────────────────────────┐
│                   Expo / React Native                │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │  app/ pages │  │  components/ │  │  hooks/    │  │
│  │ (expo-router│  │  (UI)        │  │  (logic)   │  │
│  │  file-based)│  └──────────────┘  └────────────┘  │
│  └─────────────┘                                    │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │  contexts/  │  │  constants/  │  │  services/ │  │
│  │  (global    │  │  (game rules)│  │  firebase  │  │
│  │   state)    │  └──────────────┘  └─────┬──────┘  │
│  └─────────────┘                          │         │
└───────────────────────────────────────────┼─────────┘
                                            │ HTTPS / WebSocket
┌───────────────────────────────────────────▼─────────┐
│                     Firebase                         │
│  ┌──────────────────┐   ┌──────────────────────────┐ │
│  │  Authentication  │   │   Realtime Database       │ │
│  │  email/password  │   │   users/, leaderboard/,   │ │
│  └──────────────────┘   │   userBadges/, modules/   │ │
│                         └──────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

---

## Directory Map

| Directory | Purpose |
|-----------|---------|
| `app/` | Screen definitions; expo-router turns filenames into routes |
| `app/(auth)/` | Login, register, student-login, email-verify screens |
| `app/(tabs)/` | Main app tabs: farm, modules, shop, badges, admin, settings |
| `components/` | Reusable UI elements (farm canvas, quiz, interactive activities) |
| `hooks/` | Business logic extracted into custom React hooks |
| `services/firebase.ts` | All Firebase calls — single file, no leakage elsewhere |
| `contexts/` | React Context providers for theme and language |
| `constants/` | Pure data: game rules, badge definitions, environment config |
| `data/modules.json` | Static lesson/quiz content loaded at startup |
| `types/index.ts` | Shared TypeScript interfaces |
| `i18n/` | Translation strings keyed by locale |
| `assets/` | Images, 3D models, fonts |
| `docs/` | This documentation tree |

---

## Tech Stack

| Concern | Choice | Version |
|---------|--------|---------|
| Framework | Expo | 54 |
| UI runtime | React Native | 0.81.5 |
| Language | TypeScript | 5.9 |
| Routing | expo-router (file-based) | 6 |
| Backend auth | Firebase Authentication | 12 |
| Backend data | Firebase Realtime Database | 12 |
| Animations | react-native-reanimated | 4 |
| 3D graphics | three.js + @react-three/fiber | 0.184 / 9.6 |
| Local storage | @react-native-async-storage | — |
| Web deployment | Vercel (static SPA export) | — |

---

## Key Architectural Decisions

**No custom server.** All auth and data goes through Firebase SDKs. This removes deployment complexity but means all authorization logic lives in Firebase Security Rules.

**Single services file.** `services/firebase.ts` is the only file that imports the Firebase SDK. Screens and hooks call functions from this module; they never touch Firebase directly. This keeps the Firebase surface area auditable in one place.

**Hooks own all game logic.** The farm simulation (`use-farm.ts`), environment system (`use-farm-environment.ts`), and user progression (`use-user-data.ts`) are hooks. Components are kept thin — they render what hooks provide and call hook functions on user actions.

**File-based routing.** expo-router maps the `app/` directory structure to routes. The `(auth)` and `(tabs)` folder names are route groups (parentheses are stripped from the URL), which allows shared layouts without affecting the visible path.

**Constants are pure data.** `constants/farm.ts`, `constants/badges.ts`, and `constants/farm-environment.ts` contain only plain objects and arrays — no imports from React or Firebase. This makes game balance values easy to find and edit without touching any logic.
