import type { ImageSourcePropType } from 'react-native';

// ── Module visual themes ─────────────────────────────────────────────────────
export interface ModuleTheme {
  color: string;   // primary accent (used on header strips, buttons)
  bg: string;      // light tint background
}

const MODULE_THEMES: Record<string, ModuleTheme> = {
  mod1: { color: '#7B1FA2', bg: '#F3E5F5' }, // biology   → purple
  mod2: { color: '#00897B', bg: '#E0F2F1' }, // setup     → teal
  mod3: { color: '#E64A19', bg: '#FBE9E7' }, // care      → orange-red
  mod4: { color: '#1565C0', bg: '#E3F2FD' }, // products  → blue
};

/** Derive module theme from any levelId (e.g. "mod1-L1", "mod3-Q1"). */
export function getModuleTheme(levelId: string): ModuleTheme {
  const key = levelId.slice(0, 4); // 'mod1' … 'mod4'
  return MODULE_THEMES[key] ?? { color: '#4CAF50', bg: '#E8F5E9' };
}

// ── Lesson page hero images ──────────────────────────────────────────────────
// Key format: `${levelId}-${pageIndex}`
const LESSON_IMAGES: Record<string, ImageSourcePropType> = {
  // Module 1 – Biology & Lifecycle
  // L1: What Are Mealworms?
  'mod1-L1-0': require('@/assets/images/larvae.png'),            // Meet the Mealworm
  'mod1-L1-1': require('@/assets/images/more larvae.png'),       // Why Farm Mealworms?
  'mod1-L1-2': require('@/assets/images/another mealworm.png'), // Species Overview

  // L2: The Four Life Stages
  'mod1-L2-0': require('@/assets/images/Lifecycle.png'),                    // Complete Metamorphosis
  'mod1-L2-1': require('@/assets/images/Darkling Beetle Lifecyle.jpg'),     // Egg Stage
  'mod1-L2-2': require('@/assets/images/larvae (1).png'),                   // Larval Stage
  'mod1-L2-3': require('@/assets/images/pupae.png'),                        // Pupa & Adult Stages

  // Module 2 – Farm Setup & Housing
  // L1: Housing Systems
  'mod2-L1-0': require('@/assets/images/Container Profile.png'), // Stacked Tray Systems
  'mod2-L1-1': require('@/assets/images/Container Profile.png'), // Container Options
  'mod2-L1-2': require('@/assets/images/tabletop.png'),          // Scaling Up

  // L2: Environment & Climate
  'mod2-L2-0': require('@/assets/images/tabletop.png'),          // Temperature
  'mod2-L2-1': require('@/assets/images/Container Profile.png'), // Humidity & Ventilation

  // Module 3 – Feeding & Care
  // L1: Diet & Nutrition
  'mod3-L1-0': require('@/assets/images/more larvae.png'),        // What Mealworms Eat
  'mod3-L1-1': require('@/assets/images/another mealworm.png'),  // Moisture Sources (larva on fruit)
  'mod3-L1-2': require('@/assets/images/larvae.png'),             // Feeding Schedule

  // L2: Maintenance & Health
  'mod3-L2-0': require('@/assets/images/larvae (1).png'),  // Cleaning & Sifting
  'mod3-L2-1': require('@/assets/images/pupae 2.jpg'),     // Disease & Pest Control

  // Module 4 – Products & Uses
  // L1: Mealworm Products
  'mod4-L1-0': require('@/assets/images/more larvae.png'),  // Protein for Humans
  'mod4-L1-1': require('@/assets/images/larvae.png'),       // Animal Feed
  'mod4-L1-2': require('@/assets/images/Adult Beetle.png'), // Other Products

  // L2: Sustainability
  'mod4-L2-0': require('@/assets/images/tabletop.png'),          // Environmental Benefits
  'mod4-L2-1': require('@/assets/images/Container Profile.png'), // Challenges & Future
};

export function getLessonPageImage(levelId: string, pageIndex: number): ImageSourcePropType | null {
  return LESSON_IMAGES[`${levelId}-${pageIndex}`] ?? null;
}

// ── Quiz header images ───────────────────────────────────────────────────────
const QUIZ_IMAGES: Record<string, ImageSourcePropType> = {
  'mod1-Q1': require('@/assets/images/ANATOMY WORKSHEET (BACK).png'), // anatomy diagram
  'mod2-Q1': require('@/assets/images/Container Profile.png'),
  'mod3-Q1': require('@/assets/images/another mealworm.png'),
  'mod4-Q1': require('@/assets/images/Adult Beetle.png'),
};

export function getQuizHeaderImage(levelId: string): ImageSourcePropType | null {
  return QUIZ_IMAGES[levelId] ?? null;
}

// ── Level title lookup ───────────────────────────────────────────────────────
import modulesData from '@/data/modules.json';
import type { ModulesData } from '@/types';

export function getLevelTitle(levelId: string): string {
  const data = modulesData as ModulesData;
  for (const mod of data.modules) {
    for (const level of mod.levels) {
      if (level.id === levelId) return level.title;
    }
  }
  return '';
}
