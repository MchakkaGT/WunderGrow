import { useEffect, useState, useRef } from 'react';
import { ref, onValue, get, update } from 'firebase/database';
import {
  database,
  updateUserXP,
  updateUserCoins,
  updateFarmName,
  syncLeaderboardEntry,
  updateCompletedLevel,
  loadUnlockedBadges,
  unlockBadge,
  purchaseUpgrade,
  consumeInventoryItem,
} from '@/services/firebase';
import { BADGE_DEFINITIONS } from '@/constants/badges';
import { useAuth } from './use-auth';

export interface UserData {
  uid: string;
  email: string | null;
  role?: string;
  teacherId?: string;
  groupId?: string;
  xp: number;
  coins: number;
  level: number;
  farmName: string;
  completedLevels: Record<string, boolean>;
  modulesCompleted?: number;
  perfectQuizzes?: number;
  purchaseCount?: number;
  ownedUpgrades?: Record<string, { purchasedAt: number; cost: number }>;
  inventory?: Record<string, number>;
  createdAt: number;
}

const XP_PER_LEVEL = 500;
const QUIZ_LEVEL_IDS = ['mod1-Q1', 'mod2-Q1', 'mod3-Q1', 'mod4-Q1'];

export function useUserData() {
  const { user } = useAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [unlockedBadges, setUnlockedBadges] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  // Keep a ref to unlockedBadges so the Firebase listener can read the latest
  // value without needing it as a dependency (avoids re-subscribing on every unlock)
  const unlockedBadgesRef = useRef<Set<string>>(new Set());

  // Load persisted badges from Firebase on login
  useEffect(() => {
    if (!user?.uid) return;
    loadUnlockedBadges(user.uid).then((stored) => {
      unlockedBadgesRef.current = stored;
      setUnlockedBadges(new Set(stored));
    });
  }, [user?.uid]);

  // Subscribe to user data and evaluate badge conditions on every update
  useEffect(() => {
    if (!user?.uid) {
      setUserData(null);
      setLoading(false);
      return;
    }

    const userRef = ref(database, `users/${user.uid}`);
    const unsubscribe = onValue(userRef, async (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const xp = data.xp || 0;
        const level = Math.floor(xp / XP_PER_LEVEL) + 1;
        const completedLevels: Record<string, boolean> = data.completedLevels || {};
        const modulesCompleted = QUIZ_LEVEL_IDS.filter((id) => completedLevels[id]).length;

        const currentData: UserData = {
          ...data,
          uid: user.uid,
          xp,
          coins: data.coins || 0,
          level,
          farmName: data.farmName || 'My Farm',
          completedLevels,
          modulesCompleted,
          perfectQuizzes: data.perfectQuizzes || 0,
          purchaseCount: data.purchaseCount || 0,
          ownedUpgrades: data.ownedUpgrades || {},
          inventory: data.inventory || {},
        };

        setUserData(currentData);
        syncLeaderboardEntry(user.uid, currentData);

        // Evaluate every badge condition — unlock any newly earned ones in Firebase
        for (const badge of BADGE_DEFINITIONS) {
          if (
            !unlockedBadgesRef.current.has(badge.id) &&
            badge.condition(currentData)
          ) {
            await unlockBadge(user.uid, badge.id);
            unlockedBadgesRef.current = new Set([...unlockedBadgesRef.current, badge.id]);
            setUnlockedBadges(new Set(unlockedBadgesRef.current));
          }
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const addXP = async (amount: number, levelId?: string) => {
    if (!user?.uid || !userData) return;
    if (levelId && userData.completedLevels?.[levelId]) return;
    const newXP = userData.xp + amount;
    await updateUserXP(user.uid, newXP);
  };

  const addCoins = async (amount: number, levelId?: string) => {
    if (!user?.uid || !userData) return;
    if (levelId && userData.completedLevels?.[levelId]) return;
    const newCoins = userData.coins + amount;
    await updateUserCoins(user.uid, newCoins);
  };

  const setFarmName = async (name: string) => {
    if (!user?.uid) return;
    await updateFarmName(user.uid, name);
  };

  const markLevelComplete = async (levelId: string) => {
    if (!user?.uid) return;
    if (userData?.completedLevels?.[levelId]) return;

    await updateCompletedLevel(user.uid, levelId);

    if (QUIZ_LEVEL_IDS.includes(levelId)) {
      const existingCompleted: Record<string, boolean> = {
        ...(userData?.completedLevels || {}),
        [levelId]: true,
      };
      const modulesCompleted = QUIZ_LEVEL_IDS.filter((id) => existingCompleted[id]).length;
      await update(ref(database, `leaderboard/${user.uid}`), { modulesCompleted });
    }
  };

  const recordPerfectQuiz = async (levelId: string) => {
    if (!user?.uid || !userData) return;
    if (userData.completedLevels?.[levelId]) return;
    const current = userData.perfectQuizzes || 0;
    await update(ref(database, `users/${user.uid}`), { perfectQuizzes: current + 1 });
  };

  const completeQuiz = async (levelId: string, earnedXP: number, isPerfect: boolean) => {
    if (!user?.uid || !userData) return;

    // Check if already completed to avoid double counting
    const alreadyCompleted = userData.completedLevels?.[levelId];
    if (alreadyCompleted) return;

    // 1. Mark level complete
    await updateCompletedLevel(user.uid, levelId);

    // 2. Add XP
    const newXP = (userData.xp || 0) + earnedXP;
    await updateUserXP(user.uid, newXP);

    // 3. Record perfect quiz if applicable
    if (isPerfect) {
      const currentPerfect = userData.perfectQuizzes || 0;
      await update(ref(database, `users/${user.uid}`), { perfectQuizzes: currentPerfect + 1 });
    }

    // 4. Update leaderboard modules count
    if (QUIZ_LEVEL_IDS.includes(levelId)) {
      const existingCompleted: Record<string, boolean> = {
        ...(userData?.completedLevels || {}),
        [levelId]: true,
      };
      const modulesCompleted = QUIZ_LEVEL_IDS.filter((id) => existingCompleted[id]).length;
      await update(ref(database, `leaderboard/${user.uid}`), { modulesCompleted });
    }
  };

  const buyUpgrade = async (
    upgradeId: string,
    cost: number,
    requirements?: {
      minLevel?: number;
      completedLevels?: string[];
    },
    isConsumable?: boolean,
  ): Promise<{ success: boolean; reason?: string }> => {
    if (!user?.uid || !userData) return { success: false, reason: 'not_logged_in' };

    const result = await purchaseUpgrade(user.uid, upgradeId, cost, userData.coins, requirements, isConsumable);
    return result;
  };

  const consumeItem = async (itemId: string) => {
    if (!user?.uid) return;
    await consumeInventoryItem(user.uid, itemId);
  };

  return {
    userData,
    unlockedBadges,
    loading,
    addXP,
    addCoins,
    setFarmName,
    markLevelComplete,
    recordPerfectQuiz,
    completeQuiz,
    buyUpgrade,
    consumeItem,
    XP_PER_LEVEL,
  };
}