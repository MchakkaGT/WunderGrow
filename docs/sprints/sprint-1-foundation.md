# Sprint 1: Foundation & Auth

**Status: COMPLETE**

## Goal
Set up the core app structure with Firebase authentication, navigation, data models, and content loading. This sprint establishes the foundation that all other features build on.

## Stories
- US-AUTH-01: Register with email/password
- US-AUTH-02: Login with email/password
- US-AUTH-03: Logout from settings
- US-AUTH-04: Navigate between login/register
- US-SET-01: Settings in main navigation

## Tasks

### 1. Data Models & Types
- [x] Create `types/index.ts` with TypeScript interfaces for all entities from ERD
- [x] Entities: User, Module, Level, LessonContent, QuizContent, Exercise, UserProgress, Farm, MealwormBatch, ShopItem, UserInventory, Achievement, UserAchievement, LeaderboardEntry

### 2. Firebase Setup
- [x] Create `services/firebase.ts` with Firebase initialization
- [x] Implement auth helpers: signIn, signUp, signOut, onAuthStateChanged listener
- [x] Configure Firebase Realtime Database reference
- [x] Create user record in DB on registration
- **Note:** Firebase config has placeholder values — replace with real credentials

### 3. Auth Hook
- [x] Create `hooks/use-auth.ts` with auth state management
- [x] Expose: user, loading, signIn, signUp, signOut
- [x] Auto-listen for auth state changes

### 4. Navigation Structure
- [x] Update `app/_layout.tsx` for auth/main flow switching
- [x] Create `app/(auth)/_layout.tsx` — auth stack layout
- [x] Create `app/(auth)/login.tsx` — login screen with email/password
- [x] Create `app/(auth)/register.tsx` — register screen with confirm password
- [x] Update `app/(tabs)/_layout.tsx` — 5 tabs: Farm, Modules, Shop, Badges, Settings
- [x] Remove old `explore.tsx` and `modal.tsx`

### 5. Tab Screens
- [x] `app/(tabs)/index.tsx` — Farm tab with status cards and mealworm batch display
- [x] `app/(tabs)/modules.tsx` — Module roadmap with zigzag layout and level locking
- [x] `app/(tabs)/shop.tsx` — Shop with item cards and coin display
- [x] `app/(tabs)/badges.tsx` — Badge grid with locked/unlocked states
- [x] `app/(tabs)/settings.tsx` — Settings with account info and logout button

### 6. Theme Updates
- [x] Update `constants/theme.ts` with WunderGrow green color scheme
- [x] Primary: #4CAF50, Dark: #2E7D32, Light: #81C784
- [x] Added `WunderGrowColors` object with accent, locked, correct, incorrect colors

### 7. Content Loading
- [x] Create `data/modules.json` with mealworm farming curriculum
- [x] 4 modules: Biology & Lifecycle, Farm Setup, Feeding & Care, Products & Uses
- [x] 10 lessons + 4 quizzes with real educational content from mealworm_farming.md

### 8. Lesson & Quiz Screens (pulled forward from Sprint 2)
- [x] `app/lesson.tsx` — Multi-page lesson viewer with page navigation and completion marking
- [x] `app/quiz.tsx` — Multiple-choice quiz with answer feedback, scoring, and results screen
- [x] AsyncStorage-based progress persistence

## Definition of Done
- [x] App launches without errors (`npx expo start` works)
- [x] TypeScript compiles with zero errors
- [x] ESLint passes with zero errors
- [x] Auth flow navigates between login/register and main tabs
- [x] All 5 tabs render with content
- [x] Firebase auth structure in place (needs real credentials)
- [x] Module data loads from JSON
- [x] Lessons and quizzes are functional
