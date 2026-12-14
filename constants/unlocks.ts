export interface UnlockRequirement {
  id: string;
  type: 'module' | 'building' | 'achievement';
  name: string;
  requires: {
    completedLevels?: string[];
    minCoins?: number;
    minLevel?: number;
    badges?: string[];
  };
}

export const UNLOCK_DEFINITIONS: UnlockRequirement[] = [
  {
    id: 'mod-2',
    type: 'module',
    name: 'Farm Setup & Housing',
    requires: {
      completedLevels: ['mod1-Q1'],
    },
  },
  {
    id: 'mod-3',
    type: 'module',
    name: 'Feeding & Care',
    requires: {
      completedLevels: ['mod2-Q1'],
    },
  },
  {
    id: 'mod-4',
    type: 'module',
    name: 'Products & Uses',
    requires: {
      completedLevels: ['mod3-Q1'],
    },
  },
  {
    id: 'building-greenhouse',
    type: 'building',
    name: 'Greenhouse',
    requires: {
      minCoins: 100,
      completedLevels: ['mod2-Q1'],
    },
  },
  {
    id: 'building-lab',
    type: 'building',
    name: 'Research Lab',
    requires: {
      minLevel: 5,
      badges: ['bugScholar'],
    },
  },
  {
    id: 'achievement-master-farmer',
    type: 'achievement',
    name: 'Master Farmer',
    requires: {
      completedLevels: ['mod1-Q1', 'mod2-Q1', 'mod3-Q1', 'mod4-Q1'],
      minLevel: 3,
    },
  },
];
