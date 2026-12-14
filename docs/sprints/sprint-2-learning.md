# Sprint 2: Learning System

**Status: MOSTLY COMPLETE** (core features done in Sprint 1, refinements remain)

## Goal
Port the Android learning system to React Native: module roadmap with zigzag level map, multi-page lesson viewer, multiple-choice quiz with scoring, and progress persistence.

## Stories
- US-LEARN-01: Browse available learning modules
- US-LEARN-02: Visual roadmap of levels
- US-LEARN-03: Complete multi-page lessons
- US-LEARN-04: Take multiple-choice quizzes
- US-LEARN-05: Immediate feedback on quiz answers
- US-LEARN-06: Quiz score display
- US-LEARN-07: Sequential level unlocking
- US-LEARN-08: Visual completion markers
- US-LEARN-09: Progress persistence

## Tasks

### 1. Module Roadmap (ported from ModuleFragment)
- [x] Implement zigzag level map layout in `app/(tabs)/modules.tsx`
- [x] Show module headers with level buttons
- [x] Color coding: green (unlocked), dark green (completed), gray (locked)
- [x] Level type indicators (lesson 📖 vs quiz 📝 icons)
- [x] Navigate to lesson or quiz on tap via router params

### 2. Lesson Viewer (ported from LessonActivity)
- [x] Create `app/lesson.tsx` as a modal stack screen
- [x] Multi-page navigation with page counter
- [x] Title and body display for each page
- [x] Next/Finish button progression
- [x] Mark level complete on finish via AsyncStorage

### 3. Quiz Viewer (ported from QuizActivity)
- [x] Create `app/quiz.tsx` as a modal stack screen
- [x] Multiple-choice questions with selectable options
- [x] Submit answer and show correct/incorrect feedback with colors
- [x] Next Question / See Results progression
- [x] Score display at end with performance message
- [x] Mark level complete on finish via AsyncStorage

### 4. Progress Persistence
- [x] Store completed levels in AsyncStorage (key: `wundergrow_completed_levels`, format: JSON array)
- [x] Load completion state on module roadmap mount
- [x] Refresh roadmap when returning from lesson/quiz (currently polls every 1s)

### 5. Remaining Refinements
- [ ] Replace polling-based refresh with a shared context or event emitter for completion state
- [ ] Add animations to level button transitions (lock → unlock → complete)
- [ ] Add progress bar or completion percentage per module
- [ ] Consider syncing progress to Firebase for cross-device persistence
- [ ] Add XP/coin rewards when completing lessons and quizzes

### 6. Content Expansion (if needed)
- [x] Module 1: Mealworm Biology & Lifecycle (2 lessons + 1 quiz)
- [x] Module 2: Farm Setup & Housing (2 lessons + 1 quiz)
- [x] Module 3: Feeding & Care (2 lessons + 1 quiz)
- [x] Module 4: Products & Uses (2 lessons + 1 quiz)
- [ ] Optional: Add more lessons per module for deeper content
- [ ] Optional: Add image support to lesson pages

## Definition of Done
- [x] Module roadmap displays all modules with zigzag level layout
- [x] Lessons display multi-page content and mark complete
- [x] Quizzes display questions, show feedback, and display scores
- [x] Levels unlock sequentially based on completion
- [x] Progress persists across app restarts (via AsyncStorage)
