import type { UserData } from '@/hooks/use-user-data';

export interface BadgeDefinition {
  id: string;           // matches Firebase key e.g. 'firstSteps'
  name: string;
  description: string;
  emoji: string;
  // Returns true if this badge should be unlocked given current user data
  condition: (data: UserData) => boolean;
}

const QUIZ_LEVEL_IDS = ['mod1-Q1', 'mod2-Q1', 'mod3-Q1', 'mod4-Q1'];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'firstSteps',
    name: 'First Steps',
    description: 'Complete your first lesson',
    emoji: '🌱',
    condition: (data) =>
      ['mod1-L1', 'mod1-L2', 'mod2-L1', 'mod2-L2', 'mod3-L1', 'mod3-L2', 'mod4-L1', 'mod4-L2']
        .some((id) => !!data.completedLevels?.[id]),
  },
  {
    id: 'quizWhiz',
    name: 'Quiz Whiz',
    description: 'Score 100% on a quiz',
    emoji: '🧠',
    condition: (data) => (data.perfectQuizzes || 0) > 0,
  },
  {
    id: 'bugScholar',
    name: 'Bug Scholar',
    description: 'Complete all Biology lessons',
    emoji: '📚',
    condition: (data) =>
      !!data.completedLevels?.['mod1-L1'] && !!data.completedLevels?.['mod1-L2'],
  },
  {
    id: 'farmBuilder',
    name: 'Farm Builder',
    description: 'Set up your first farm',
    emoji: '🏗️',
    condition: (data) => !!(data.farmName && data.farmName !== 'My Farm'),
  },
  {
    id: 'greenThumb',
    name: 'Green Thumb',
    description: 'Reach farm level 5',
    emoji: '🌿',
    condition: (data) => data.level >= 5,
  },
  {
    id: 'mealwormMaster',
    name: 'Mealworm Master',
    description: 'Complete all modules',
    emoji: '🏆',
    condition: (data) => QUIZ_LEVEL_IDS.every((id) => !!data.completedLevels?.[id]),
  },
  {
    id: 'shopaholic',
    name: 'Shopaholic',
    description: 'Purchase 10 items',
    emoji: '🛒',
    condition: (data) => (data.purchaseCount || 0) >= 10,
  },
  {
    id: 'sustainabilityStar',
    name: 'Sustainability Star',
    description: 'Learn about all products',
    emoji: '⭐',
    condition: (data) =>
      !!data.completedLevels?.['mod4-L1'] && !!data.completedLevels?.['mod4-L2'],
  },
];

// Lookup by id
export function getBadgeById(id: string): BadgeDefinition | undefined {
  return BADGE_DEFINITIONS.find((b) => b.id === id);
}