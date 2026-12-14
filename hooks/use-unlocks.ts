import { UNLOCK_DEFINITIONS, type UnlockRequirement } from '@/constants/unlocks';
import { useUserData } from '@/hooks/use-user-data';

interface UnlockProgress {
  met: string[];
  unmet: string[];
  percent: number;
}

export function useUnlocks() {
  const { userData, unlockedBadges } = useUserData();

  const evaluateRequirement = (req: UnlockRequirement): UnlockProgress => {
    const met: string[] = [];
    const unmet: string[] = [];

    if (req.requires.completedLevels) {
      for (const levelId of req.requires.completedLevels) {
        if (userData?.completedLevels?.[levelId]) {
          met.push(`Completed ${levelId}`);
        } else {
          unmet.push(`Complete ${levelId}`);
        }
      }
    }

    if (req.requires.minCoins != null) {
      if ((userData?.coins || 0) >= req.requires.minCoins) {
        met.push(`Have ${req.requires.minCoins} coins`);
      } else {
        unmet.push(`Need ${req.requires.minCoins} coins`);
      }
    }

    if (req.requires.minLevel != null) {
      if ((userData?.level || 1) >= req.requires.minLevel) {
        met.push(`Reach level ${req.requires.minLevel}`);
      } else {
        unmet.push(`Reach level ${req.requires.minLevel}`);
      }
    }

    if (req.requires.badges) {
      for (const badgeId of req.requires.badges) {
        if (unlockedBadges.has(badgeId)) {
          met.push(`Badge: ${badgeId}`);
        } else {
          unmet.push(`Unlock badge: ${badgeId}`);
        }
      }
    }

    const total = met.length + unmet.length;
    const percent = total > 0 ? Math.round((met.length / total) * 100) : 0;

    return { met, unmet, percent };
  };

  const isUnlocked = (requirementId: string): boolean => {
    const def = UNLOCK_DEFINITIONS.find((d) => d.id === requirementId);
    if (!def) return true; // no requirement defined = unlocked
    const progress = evaluateRequirement(def);
    return progress.unmet.length === 0;
  };

  const getProgress = (requirementId: string): UnlockProgress => {
    const def = UNLOCK_DEFINITIONS.find((d) => d.id === requirementId);
    if (!def) return { met: [], unmet: [], percent: 100 };
    return evaluateRequirement(def);
  };

  return { isUnlocked, getProgress };
}
