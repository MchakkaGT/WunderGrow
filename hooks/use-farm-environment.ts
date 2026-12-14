/**
 * Hook that syncs farm environment state with Firebase Realtime DB.
 *
 * Reads from:  users/<uid>/farmEnvironment/{ temperature, humidity, food }
 * Writes to:   same path, plus recalculates and stores growthMultiplier
 *
 * Also exposes the calculated multiplier and per-condition scores so
 * the UI can react without re-deriving them.
 */

import { useEffect, useState, useCallback } from 'react';
import { ref, onValue, update } from 'firebase/database';
import { database } from '@/services/firebase';
import { useAuth } from './use-auth';
import {
  DEFAULT_ENVIRONMENT,
  ENVIRONMENT_CONDITIONS,
  FarmEnvironmentState,
  calculateGrowthMultiplier,
  scoreCondition,
} from '@/constants/farm-environment';

export interface ConditionScore {
  key: string;
  score: number; // 0 | 0.5 | 1
}

export interface UseFarmEnvironmentReturn {
  environment: FarmEnvironmentState;
  growthMultiplier: number;
  conditionScores: ConditionScore[];
  loading: boolean;
  updateCondition: (
    key: keyof FarmEnvironmentState,
    value: number,
  ) => Promise<void>;
}

export function useFarmEnvironment(): UseFarmEnvironmentReturn {
  const { user } = useAuth();
  const [environment, setEnvironment] = useState<FarmEnvironmentState>(DEFAULT_ENVIRONMENT);
  const [loading, setLoading] = useState(true);

  // Subscribe to Firebase environment node
  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    const envRef = ref(database, `users/${user.uid}/farmEnvironment`);
    const unsubscribe = onValue(envRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setEnvironment({
          temperature: data.temperature ?? DEFAULT_ENVIRONMENT.temperature,
          humidity:    data.humidity    ?? DEFAULT_ENVIRONMENT.humidity,
          food:        data.food        ?? DEFAULT_ENVIRONMENT.food,
        });
      } else {
        // First load — seed with defaults
        setEnvironment(DEFAULT_ENVIRONMENT);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  /**
   * Writes an updated condition value to Firebase.
   * Also recalculates and stores the growthMultiplier so it's
   * queryable server-side without re-deriving it.
   */
  const updateCondition = useCallback(
    async (key: keyof FarmEnvironmentState, value: number) => {
      if (!user?.uid) return;

      const updated: FarmEnvironmentState = { ...environment, [key]: value };
      const multiplier = calculateGrowthMultiplier(updated);

      await update(ref(database, `users/${user.uid}/farmEnvironment`), {
        [key]: value,
        growthMultiplier: multiplier,
        lastUpdated: Date.now(),
      });
    },
    [user?.uid, environment],
  );

  const growthMultiplier = calculateGrowthMultiplier(environment);

  const conditionScores: ConditionScore[] = ENVIRONMENT_CONDITIONS.map((c) => ({
    key: c.key,
    score: scoreCondition(environment[c.key], c),
  }));

  return {
    environment,
    growthMultiplier,
    conditionScores,
    loading,
    updateCondition,
  };
}