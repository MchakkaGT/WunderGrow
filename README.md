# WunderGrow

**Version 1.0** | April 2026

WunderGrow is a Duolingo-style educational mobile application that teaches K-12 students and small-scale farmers about mealworm farming through gamified lessons, quizzes, a virtual farm simulator, an in-game shop, and a badge and achievement system.

**Client:** Akissi Stokes-Nelson (WunderGrubs)

This standalone source snapshot uses a separately configured Firebase project.
Copy `.env.example` to `.env.local` and follow [the setup guide](INSTALL.md).
The original backend credentials, compiled Android outputs, private design PDFs,
and inherited Git history are excluded. See [security notes](SECURITY.md) before
connecting real users or data.

---

## Quick Links

- [Installation Guide](INSTALL.md)
- [Architecture Notes](docs/architecture/README.md)
- [Security Notes](SECURITY.md)

---

## Release Notes — Version 1.0

### New Features

#### Learning System
- **6 educational modules** covering the full mealworm farming lifecycle, from biology and housing to harvesting and sustainability
- Multi-page lessons with text, images, and annotated definitions (tap any highlighted term for an inline glossary entry)
- **Multiple-choice quizzes** with immediate right/wrong feedback after each module
- **Interactive activities** including drag-and-drop and term-matching exercises
- Coin rewards granted upon completing lessons and quizzes

#### Virtual Farm Simulator
- Manage up to **3 separate trays**, unlocked progressively through modules and shop purchases
- Five-stage mealworm lifecycle: **Egg → Baby Larva → Mealworm → Pupa → Beetle**
- Environmental controls for **temperature, humidity, lighting, and food quality** that affect growth speed (optimal conditions yield 1.0× growth; poor conditions reduce it)
- Base grow cycle of approximately 60 minutes from egg to harvest
- **Auto-replenishing egg inventory**: 1 free egg every 5 minutes, up to a maximum of 10 stored
- Inspect any tray to view bug health, mood indicators, and current growth stage
- Harvest mechanics with coin payouts influenced by equipment upgrades

#### Shop & Progression
- Earn **coins** by completing lessons and harvesting mealworms
- Purchasable **food items**: wheat bran, carrots, and potatoes (each with different growth speed bonuses; up to 5 uses per 30-minute window)
- Purchasable **equipment upgrades**: ventilation fan, heat lamp, and extra tray crate
- Purchases are **level-gated**: certain items require completing specific modules first

#### Badges & Achievements
- **8 badge types**: First Steps, Quiz Whiz, Bug Scholar, Farm Builder, Green Thumb, Mealworm Master, Shopaholic, and Sustainability Star
- Unlock conditions tied to lesson completions, quiz scores, farm milestones, and purchases
- Badge progress display and integration with the leaderboard

#### Leaderboard
- XP-based global ranking displayed as a modal overlay
- Filtered by user role so students see school-appropriate comparisons

#### Role-Based Access
- **Individual Players**: standalone gameplay with full access to all features
- **Students**: join a school group managed by a teacher; progress is visible to the teacher
- **Teachers / Instructors**: admin dashboard for creating class groups, managing students, and monitoring individual and group progress
- **Parents**: child account management with progress tracking

#### Settings & Accessibility
- **Dark / light theme** toggle with persistent preference
- Multi-language support framework with English locale and extensible translation structure
- Haptic feedback on interactions
- Sound and notification toggles

---

### Bugs Fixed During Development

| # | Description | Resolution |
|---|-------------|------------|
| 1 | Collapsed tray displayed a broken 3D model | Fixed rendering condition so collapsed trays show the correct collapsed state |
| 2 | Farm name changes did not persist on the web build | Corrected async storage write path for web platform |
| 3 | False-positive "permission denied" alerts appeared during student account creation | Suppressed misleading alerts; underlying Firebase rules were correct |
| 4 | Student records were not visible to their assigned teacher | Fixed Realtime Database node reference used for teacher reads |
| 5 | Leaderboard queries triggered Firebase permission errors | Moved leaderboard data to a dedicated, publicly-readable database node |
| 6 | App crashed on startup with an ExpoRoot navigation error | Resolved layout hierarchy conflict introduced by a routing refactor |
| 7 | Login and registration forms showed unhelpful generic error messages | Added specific error handling for common Firebase auth error codes |
| 8 | iOS password auto-suggest sheet opened on auth screens unexpectedly | Disabled strong-password suggestions on all authentication inputs |

---

### Known Bugs and Defects

| # | Description | Impact |
|---|-------------|--------|
| 1 | Full-screen image modal does not close via the Android back gesture on some devices | Minor — the on-screen close button works correctly |
| 2 | Farm environment controls (temperature, humidity, lighting) can appear reset to defaults after a full app restart on web | Minor — values are saved correctly after one adjustment |
| 3 | Leaderboard does not update in real time; a manual refresh is required to see the latest standings | Minor UX friction |
| 4 | Module 6 interactive drag-and-drop activity is not yet implemented | The module's lesson and quiz are fully functional; only the interactive activity is absent |

---

### Planned Features Not Yet Delivered

- **Push notifications** to remind users when mealworms are ready to harvest
- **In-app messaging** between teachers and students
- Spanish and additional locale translations (translation keys are in place; content has not been translated)
- Exportable progress reports for teachers

---

## Feature Summary

| Area | Status |
|------|--------|
| 6 learning modules with lessons and quizzes | Complete |
| Interactive drag-and-drop and matching activities | Partial (Module 6 activity missing) |
| Virtual farm with 3 trays and lifecycle simulation | Complete |
| Environmental controls affecting growth | Complete |
| Shop with food and equipment purchases | Complete |
| 8-badge achievement system | Complete |
| XP leaderboard | Complete |
| Role-based access (student / teacher / parent / individual) | Complete |
| Teacher admin dashboard | Complete |
| Dark / light theme | Complete |
| i18n framework (English) | Complete |
| Push notifications | Not delivered |
| Teacher–student messaging | Not delivered |
| Additional language translations | Not delivered |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Expo 54 / React Native 0.81.5 |
| Language | TypeScript 5.9 |
| Navigation | expo-router v6 |
| Backend | Firebase Authentication + Realtime Database |
| Animations | react-native-reanimated 4 |
| 3D Graphics | three.js / @react-three/fiber |
| Local Storage | AsyncStorage |
| Deployment (web) | Vercel |

---

## License

This project was developed for WunderGrubs as a capstone project. All rights reserved by the client.
