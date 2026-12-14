// Core data entities from the WunderGrow ERD

export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: number;
}

export interface Module {
  id: string;
  title: string;
  topic: string;
  orderIndex: number;
  levels: Level[];
}

export interface Level {
  id: string;
  title: string;
  type: 'lesson' | 'quiz' | 'drag_drop' | 'matching';
  coins: number;
  content: LessonContent | QuizContent | DragDropContent | MatchingContent;
}

export interface DragDropContent {
  instruction: string;
  items: { id: string; text: string; image?: string }[];
  targets: { id: string; label: string }[];
  correctMapping: Record<string, string>;
}

export interface MatchingContent {
  instruction: string;
  pairs: {
    id: string;
    left: string;
    right: string;
    leftImage?: string;
    rightImage?: string;
    reviewLevelId?: string;
    reviewPageIndex?: number;
  }[];
}

export interface LessonContent {
  pages: LessonPage[];
}

export interface LessonPage {
  title: string;
  body: string;
  image?: string;
}

export interface QuizContent {
  questions: QuizQuestion[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  reviewLevelId?: string;
  reviewPageIndex?: number;
}

export interface Exercise {
  id: string;
  moduleId: string;
  type: string;
  data: LessonContent | QuizContent;
}

export interface UserProgress {
  id: string;
  userId: string;
  moduleId: string;
  starRating: number;
  xpEarned: number;
}

export interface Farm {
  id: string;
  userId: string;
  farmName: string;
  level: number;
  healthScore: number;
}

export interface MealwormBatch {
  id: string;
  farmId: string;
  stage: 'egg' | 'larva' | 'pupa' | 'beetle';
  count: number;
  health: number;
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  coinCost: number;
  category: string;
}

export interface UserInventory {
  id: string;
  userId: string;
  itemId: string;
  quantity: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  category: string;
  xpReward: number;
  coinReward: number;
}

export interface UserAchievement {
  id: string;
  userId: string;
  achievementId: string;
  progress: number;
  isUnlocked: boolean;
}

export interface LeaderboardEntry {
  id: string;
  userId: string;
  scope: string;
  weeklyXp: number;
  rank: number;
}

// Module data as loaded from modules.json
export interface ModulesData {
  modules: Module[];
}

// ── Live farm state (interactive farm screen) ────────────────────────────────
export type BugStage = 'egg' | 'larva' | 'pupa' | 'beetle';

export interface BugInstance {
  id: string;
  stage: BugStage;
  ageInStageMs: number;
  plantedAt: number;
  healthyRun: boolean; // false once env score ever drops below "Acceptable"
  golden?: boolean;    // rare drop after Mod 6
}

export interface TrayState {
  bugs: Record<string, BugInstance>;
}

export interface FarmStreak {
  days: number;
  lastLoginAt: number;
}

/**
 * Tracks how many times a food item has been used within the current
 * 30-minute window, and when that window started.
 */
export interface FoodUsageRecord {
  /** Number of uses in the current window. Resets when window expires. */
  usesInWindow: number;
  /** Timestamp (ms) when the current window started. */
  windowStartAt: number;
}

export interface FarmState {
  lastUpdated: number;
  trays: Record<string, TrayState>;
  inventory: { eggs: number; lastEggSpawnAt: number };
  streak: FarmStreak;
  lifetimeBeetlesSold: number;
  /**
   * Per-food usage tracking. Key is FoodId (e.g. 'wheat_bran').
   * Missing key = never used = full uses available.
   */
  foodUsage: Record<string, FoodUsageRecord>;
}
