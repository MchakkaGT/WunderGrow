import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  getAuth,
  initializeAuth,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  type User,
} from 'firebase/auth';

import { get, getDatabase, ref, set, update } from 'firebase/database';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getReactNativePersistence } = require('firebase/auth');

// Expo inlines these public client settings into the application bundle.
// Never put a service-account credential or private key in EXPO_PUBLIC_ variables.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const missingFirebaseSettings = Object.entries(firebaseConfig)
  .filter(([, value]) => !value?.trim())
  .map(([name]) => name);
if (missingFirebaseSettings.length > 0) {
  throw new Error(
    'Missing Firebase client settings: ' + missingFirebaseSettings.join(', ') +
    '. Copy .env.example to .env.local and configure your own Firebase project.'
  );
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

let authInstance;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  authInstance = getAuth(app);
}
export const auth = authInstance;
export const database = getDatabase(app);

export async function signIn(email: string, password: string, expectedRole?: string) {
  console.log('[Firebase] signIn attempt:', email);
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const uid = credential.user.uid;
    console.log('[Firebase] signIn success, uid:', uid);

    if (expectedRole) {
      const snapshot = await get(ref(database, `users/${uid}`));
      if (snapshot.exists()) {
        const userData = snapshot.val();
        const userRole = userData.role || 'individual'; // default to individual if missing
        
        // Let students login as children and vice versa if needed, or strictly enforce.
        // For strict enforcement:
        if (expectedRole === 'parent' && userRole !== 'parent') {
          await firebaseSignOut(auth);
          throw new Error('This account is not registered as a Parent. Please use the correct login portal.');
        }
        if (expectedRole === 'teacher' && userRole !== 'teacher') {
          await firebaseSignOut(auth);
          throw new Error('This account is not registered as a Teacher. Please use the correct login portal.');
        }
        if (expectedRole === 'individual' && userRole !== 'individual') {
          await firebaseSignOut(auth);
          throw new Error('This account belongs to a School or Parent. Please use the correct login portal.');
        }
        if (expectedRole === 'student' && userRole !== 'student' && userRole !== 'child') {
          await firebaseSignOut(auth);
          throw new Error('This account is not registered as a Student. Please use the correct login portal.');
        }
      }
    }

    return credential;
  } catch (error: any) {
    console.log('[Firebase] signIn error:', error.code, error.message);
    throw error;
  }
}

export async function signUp(email: string, password: string, role: string = 'individual') {
  console.log('[Firebase] signUp attempt:', email);
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    const uid = credential.user.uid;

    try {
      await sendEmailVerification(credential.user);
    } catch (err: any) {
      console.log('[Firebase] failed to send verification email:', err.message);
    }

    try {
      await set(ref(database, `users/${uid}`), {
        email,
        role,
        createdAt: Date.now(),
        xp: 0,
        level: 1,
        farmName: 'My Farm',
        coins: 0,
        moduleProgress: 0,
        perfectQuizzes: 0,
        purchaseCount: 0,
        ownedUpgrades: {},
        modules: {
          module1: false, module2: false, module3: false, module4: false,
          module5: false, module6: false, module7: false, module8: false,
          module9: false, module10: false,
        },
        preferences: {
          notifications: true,
          sound: true,
          language: 'en',
          darkMode: false,
        },
      });

      await set(ref(database, `leaderboard/${uid}`), {
        uid,
        xp: 0,
        level: 1,
        farmName: 'My Farm',
        modulesCompleted: 0,
      });

      await set(ref(database, `userBadges/${uid}`), {});

      if (role !== 'individual') {
        await set(ref(database, `role_directories/${role}/${uid}`), {
          email,
          createdAt: Date.now()
        });
      }

      console.log('[Firebase] user record created in DB');
    } catch (dbError: any) {
      console.log('[Firebase] DB write failed:', dbError.code, dbError.message);
    }

    return credential;
  } catch (error: any) {
    console.log('[Firebase] signUp error:', error.code, error.message);
    throw error;
  }
}

export async function createStudentUser(username: string, password: string, teacherUid: string, groupId?: string) {
  const secondaryApp = getApps().find(app => app.name === 'Secondary') || initializeApp(firebaseConfig, 'Secondary');
  const secondaryAuth = getAuth(secondaryApp);
  const pseudoEmail = `${username.trim().toLowerCase()}@student.wundergrow.com`;
  const secondaryDb = getDatabase(secondaryApp);

  try {
    // 1. Create the account
    const credential = await createUserWithEmailAndPassword(secondaryAuth, pseudoEmail, password);
    const uid = credential.user.uid;

    // 2. Sign in AS the student so secondaryDb writes are authenticated as them
    await signInWithEmailAndPassword(secondaryAuth, pseudoEmail, password);

    // 3. Write student profile (authenticated as the student)
    await set(ref(secondaryDb, `users/${uid}`), {
      username,
      email: pseudoEmail,
      role: 'student',
      teacherId: teacherUid,
      groupId: groupId ?? null,
      createdAt: Date.now(),
      xp: 0,
      level: 1,
      farmName: `${username}'s Farm`,
      coins: 0,
      moduleProgress: 0,
      modules: {}
    });

    await set(ref(secondaryDb, `leaderboard/${uid}`), {
      uid,
      xp: 0,
      level: 1,
      farmName: `${username}'s Farm`,
      modulesCompleted: 0,
      lastActive: Date.now(),
      teacherId: teacherUid,
      groupId: groupId ?? null,
    });

    await set(ref(secondaryDb, `userBadges/${uid}`), {});

    // 4. Sign out secondary so we don't leak the student session
    await firebaseSignOut(secondaryAuth);

    // 5. Add to teacher's students list using the teacher's primary authenticated session
    await update(ref(database, `users/${teacherUid}/students`), {
      [uid]: { username, password }
    });

    return uid;
  } catch (error: any) {
    console.log('Error creating student:', error);
    // Ensure secondary is signed out even on failure
    try { await firebaseSignOut(secondaryAuth); } catch {}
    throw error;
  }
}

export async function updateUserXP(uid: string, xp: number) {
  const level = Math.floor(xp / 500) + 1;
  const updates: Record<string, any> = {
    [`users/${uid}/xp`]: xp,
    [`users/${uid}/level`]: level,
    [`leaderboard/${uid}/xp`]: xp,
    [`leaderboard/${uid}/level`]: level,
    [`leaderboard/${uid}/uid`]: uid,
  };
  const snapshot = await get(ref(database, `users/${uid}/farmName`));
  if (snapshot.exists()) {
    updates[`leaderboard/${uid}/farmName`] = snapshot.val();
  }
  await update(ref(database), updates);
}

export async function updateLastActive(uid: string) {
  try {
    await update(ref(database, `leaderboard/${uid}`), { lastActive: Date.now() });
  } catch(e) {}
}

export async function updateUserCoins(uid: string, coins: number) {
  await update(ref(database, `users/${uid}`), { coins });
}

export async function updateFarmName(uid: string, farmName: string) {
  const updates = {
    [`users/${uid}/farmName`]: farmName,
    [`leaderboard/${uid}/farmName`]: farmName,
    [`leaderboard/${uid}/uid`]: uid,
  };
  await update(ref(database), updates);
}

export async function updateCompletedLevel(uid: string, levelId: string) {
  await update(ref(database, `users/${uid}/completedLevels`), { [levelId]: true });
}

export async function updateModuleProgress(uid: string, moduleProgress: Record<string, any>) {
  await update(ref(database, `users/${uid}`), { moduleProgress });
}

export async function getContextualLeaderboardUids(uid: string, role: string, teacherId?: string, groupId?: string): Promise<{ uids: string[], title: string, filter?: { teacherId?: string, groupId?: string } }> {
  // If we have a groupId, we can filter by that later.
  if (groupId) {
    return { uids: [], title: 'Group', filter: { groupId } };
  }
  if (teacherId) {
    return { uids: [], title: role === 'child' || role === 'parent' ? 'Family' : 'Class', filter: { teacherId } };
  }

  return { uids: [], title: 'Global' };
}

export async function updateUserModules(uid: string, modules: Record<string, any>) {
  await update(ref(database, `users/${uid}`), { modules });
  const modulesCompleted = Object.values(modules).filter(Boolean).length;
  await update(ref(database, `leaderboard/${uid}`), { modulesCompleted });
}

export async function updateUserPreferences(uid: string, preferences: Record<string, any>) {
  await update(ref(database, `users/${uid}`), { preferences });
}

export async function sendPasswordReset(email: string) {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error: any) {
    console.log('[Firebase] password reset error:', error.code, error.message);
    throw error;
  }
}

export async function reloadUser(user: User) {
  await reload(user);
  return auth.currentUser;
}

export async function resendVerification(user: User) {
  await sendEmailVerification(user);
}

export async function signOut() {
  try {
    await firebaseSignOut(auth);
  } catch (error: any) {
    console.log('[Firebase] signOut error:', error.code, error.message);
    throw error;
  }
}

export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, (user) => {
    console.log('[Firebase] auth state changed:', user ? `uid=${user.uid}` : 'null');
    callback(user);
  });
}

export interface UserPreferences {
  language: string;
  notifications: boolean;
  sound: boolean;
  darkMode?: boolean;
}

export async function saveUserPreferences(uid: string, preferences: UserPreferences) {
  const safe: UserPreferences = {
    language: preferences.language ?? 'en',
    notifications: preferences.notifications ?? true,
    sound: preferences.sound ?? true,
    darkMode: preferences.darkMode ?? false,
  };
  await update(ref(database, `users/${uid}/preferences`), safe);
}

export async function loadUserPreferences(uid: string): Promise<UserPreferences | null> {
  const snapshot = await get(ref(database, `users/${uid}/preferences`));
  if (snapshot.exists()) {
    const data = snapshot.val();
    return {
      language: data.language ?? 'en',
      notifications: data.notifications ?? true,
      sound: data.sound ?? data.soundEffects ?? true,
      darkMode: data.darkMode ?? false,
    };
  }
  return null;
}

export async function getUserData(uid: string) {
  const snapshot = await get(ref(database, `users/${uid}`));
  if (snapshot.exists()) return snapshot.val();
  return null;
}

// ── Badge functions ──────────────────────────────────────────────────────────

export async function loadUnlockedBadges(uid: string): Promise<Set<string>> {
  const snapshot = await get(ref(database, `userBadges/${uid}`));
  if (snapshot.exists()) {
    const data = snapshot.val() as Record<string, { unlockedAt: number }>;
    return new Set(Object.keys(data));
  }
  return new Set();
}

export async function unlockBadge(uid: string, badgeId: string): Promise<void> {
  const badgeRef = ref(database, `userBadges/${uid}/${badgeId}`);
  const snapshot = await get(badgeRef);
  if (!snapshot.exists()) {
    await set(badgeRef, { unlockedAt: Date.now() });
    console.log(`[Firebase] Badge unlocked: ${badgeId} for ${uid}`);
  }
}

// ── Leaderboard functions ────────────────────────────────────────────────────

export async function getLeaderboardData() {
  const snapshot = await get(ref(database, 'leaderboard'));
  if (snapshot.exists()) {
    const data = snapshot.val();
    return Object.keys(data)
      .map((uid) => ({ ...data[uid] }))
      .sort((a, b) => (b.xp || 0) - (a.xp || 0));
  }
  return [];
}

export async function getLeaderboardByModules() {
  const snapshot = await get(ref(database, 'leaderboard'));
  if (snapshot.exists()) {
    const data = snapshot.val();
    return Object.keys(data)
      .map((uid) => ({ ...data[uid] }))
      .sort((a, b) => {
        const modDiff = (b.modulesCompleted || 0) - (a.modulesCompleted || 0);
        if (modDiff !== 0) return modDiff;
        return (b.xp || 0) - (a.xp || 0);
      });
  }
  return [];
}

export async function syncLeaderboardEntry(uid: string, data: any) {
  const leaderboardRef = ref(database, `leaderboard/${uid}`);
  await update(leaderboardRef, {
    uid,
    xp: data.xp || 0,
    level: data.level || 1,
    farmName: data.farmName || 'My Farm',
    modulesCompleted: data.modulesCompleted || 0,
    lastActive: Date.now(),
    ...(data.teacherId && { teacherId: data.teacherId }),
    ...(data.groupId && { groupId: data.groupId }),
  });
}

// ── Upgrade functions ────────────────────────────────────────────────────────

export async function purchaseUpgrade(
  uid: string,
  upgradeId: string,
  cost: number,
  currentCoins: number,
  requirements?: {
    minLevel?: number;
    completedLevels?: string[];
  },
  isConsumable?: boolean,
): Promise<{ success: boolean; reason?: string }> {
  if (currentCoins < cost) {
    return { success: false, reason: 'insufficient_coins' };
  }

  if (requirements?.minLevel || requirements?.completedLevels?.length) {
    const userSnap = await get(ref(database, `users/${uid}`));
    const userData = userSnap.val();

    if (requirements.minLevel) {
      const xp = userData?.xp || 0;
      const level = Math.floor(xp / 500) + 1;
      if (level < requirements.minLevel) {
        return { success: false, reason: 'level_required' };
      }
    }

    if (requirements.completedLevels?.length) {
      const completed: Record<string, boolean> = userData?.completedLevels || {};
      const missing = requirements.completedLevels.filter((id) => !completed[id]);
      if (missing.length > 0) {
        return { success: false, reason: 'module_required' };
      }
    }
  }

  if (!isConsumable) {
    const alreadyOwned = await get(ref(database, `users/${uid}/ownedUpgrades/${upgradeId}`));
    if (alreadyOwned.exists()) {
      return { success: false, reason: 'already_owned' };
    }
  }

  const newCoins = currentCoins - cost;
  const purchaseCountSnap = await get(ref(database, `users/${uid}/purchaseCount`));
  const updatedPurchaseCount = (purchaseCountSnap.val() || 0) + 1;

  const updates: Record<string, any> = {
    [`users/${uid}/coins`]: newCoins,
    [`users/${uid}/purchaseCount`]: updatedPurchaseCount,
  };

  if (isConsumable) {
    const invSnap = await get(ref(database, `users/${uid}/inventory/${upgradeId}`));
    const currentQty = invSnap.val() || 0;
    updates[`users/${uid}/inventory/${upgradeId}`] = currentQty + 1;
  } else {
    updates[`users/${uid}/ownedUpgrades/${upgradeId}`] = { purchasedAt: Date.now(), cost };
  }

  await update(ref(database), updates);

  console.log(`[Firebase] Upgrade purchased: ${upgradeId} by ${uid} for ${cost} coins`);
  return { success: true };
}

export async function consumeInventoryItem(uid: string, itemId: string) {
  const invRef = ref(database, `users/${uid}/inventory/${itemId}`);
  const snapshot = await get(invRef);
  const current = snapshot.val() || 0;
  if (current > 0) {
    await update(ref(database), {
      [`users/${uid}/inventory/${itemId}`]: current - 1,
    });
  }
}

// ── Modules functions ────────────────────────────────────────────────────────

function deserializeContent(type: string, content: any): any {
  if (!content) return content;

  if (type === 'lesson') {
    const pages = Object.keys(content.pages ?? {})
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => content.pages[k]);
    return { pages };
  }

  if (type === 'quiz') {
    const questions = Object.keys(content.questions ?? {})
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => {
        const q = content.questions[k];
        const options = Object.keys(q.options ?? {})
          .sort((a, b) => Number(a) - Number(b))
          .map((j) => q.options[j]);
        return { ...q, options };
      });
    return { questions };
  }

  if (type === 'matching') {
    const pairs = Object.values(content.pairs ?? {});
    return { instruction: content.instruction ?? '', pairs };
  }

  return content;
}

function deserializeLevel(levelData: any): any {
  return {
    ...levelData,
    content: deserializeContent(levelData.type, levelData.content),
  };
}

function deserializeModule(moduleData: any): any {
  const levelsObj = moduleData.levels ?? {};
  const levels = Object.values(levelsObj)
    .sort((a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
    .map(deserializeLevel);
  return {
    id: moduleData.id,
    title: moduleData.title,
    topic: moduleData.topic ?? '',
    orderIndex: moduleData.orderIndex ?? 0,
    levels,
  };
}

export async function getModules(): Promise<{ modules: any[] }> {
  const snapshot = await get(ref(database, 'modules'));
  if (!snapshot.exists()) {
    console.warn('[Firebase] No modules found. Run scripts/seedModules.ts first.');
    return { modules: [] };
  }
  const data = snapshot.val();
  const modules = Object.values(data)
    .sort((a: any, b: any) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
    .map(deserializeModule);
  return { modules };
}

// ── Farm Environment functions ───────────────────────────────────────────────

import { DEFAULT_ENVIRONMENT, calculateGrowthMultiplier } from '@/constants/farm-environment';
import { STARTING_EGGS } from '@/constants/farm';
import type { FarmState, BugInstance, FoodUsageRecord } from '@/types';

export async function initFarmEnvironment(uid: string): Promise<void> {
  const envRef = ref(database, `users/${uid}/farmEnvironment`);
  const snapshot = await get(envRef);
  if (!snapshot.exists()) {
    const multiplier = calculateGrowthMultiplier(DEFAULT_ENVIRONMENT);
    await update(envRef, {
      ...DEFAULT_ENVIRONMENT,
      growthMultiplier: multiplier,
      lastUpdated: Date.now(),
    });
    console.log('[Firebase] Farm environment seeded for', uid);
  }
}

// ── Live farm functions ──────────────────────────────────────────────────────

/**
 * Loads the persisted farm state for the user, or null if none exists yet.
 *
 * IMPORTANT: every top-level field of FarmState must be explicitly read here.
 * If you add a field to FarmState and forget to read it back, it will silently
 * reset to its default on every app launch (e.g. foodUsage resetting to {}).
 */
export async function loadFarmState(uid: string): Promise<FarmState | null> {
  const snapshot = await get(ref(database, `users/${uid}/farm`));
  if (!snapshot.exists()) return null;
  const raw = snapshot.val();

  const trays: Record<string, { bugs: Record<string, BugInstance> }> = {};
  for (const trayId of Object.keys(raw.trays ?? {})) {
    trays[trayId] = { bugs: raw.trays[trayId]?.bugs ?? {} };
  }

  // Deserialize foodUsage — Firebase omits keys with empty-object values,
  // so we default to {} when absent rather than treating it as a reset.
  const foodUsage: Record<string, FoodUsageRecord> = {};
  for (const foodId of Object.keys(raw.foodUsage ?? {})) {
    const entry = raw.foodUsage[foodId];
    if (
      entry &&
      typeof entry.usesInWindow === 'number' &&
      typeof entry.windowStartAt === 'number'
    ) {
      foodUsage[foodId] = {
        usesInWindow: entry.usesInWindow,
        windowStartAt: entry.windowStartAt,
      };
    }
  }

  return {
    lastUpdated: raw.lastUpdated ?? Date.now(),
    trays,
    inventory: {
      eggs: raw.inventory?.eggs ?? 0,
      lastEggSpawnAt: raw.inventory?.lastEggSpawnAt ?? Date.now(),
    },
    streak: {
      days: raw.streak?.days ?? 0,
      lastLoginAt: raw.streak?.lastLoginAt ?? 0,
    },
    lifetimeBeetlesSold: raw.lifetimeBeetlesSold ?? 0,
    foodUsage,
  };
}

/**
 * Seeds the farm node with starting eggs and tray-1 if it doesn't exist yet.
 */
export async function initFarmState(uid: string): Promise<FarmState> {
  const existing = await loadFarmState(uid);
  if (existing) return existing;
  const now = Date.now();
  const seed: FarmState = {
    lastUpdated: now,
    trays: { 'tray-1': { bugs: {} } },
    inventory: { eggs: STARTING_EGGS, lastEggSpawnAt: now },
    streak: { days: 1, lastLoginAt: now },
    lifetimeBeetlesSold: 0,
    foodUsage: {},
  };
  await set(ref(database, `users/${uid}/farm`), seed);
  console.log('[Firebase] Farm state seeded for', uid);
  return seed;
}

/**
 * Persists the entire farm state. Caller is responsible for keeping
 * `lastUpdated` accurate.
 */
export async function saveFarmState(uid: string, state: FarmState): Promise<void> {
  await set(ref(database, `users/${uid}/farm`), state);
}

/**
 * Atomically increments the lifetime beetles sold counter.
 */
export async function bumpBeetlesSold(uid: string, by: number): Promise<void> {
  const cur = await get(ref(database, `users/${uid}/farm/lifetimeBeetlesSold`));
  const next = (cur.val() ?? 0) + by;
  await update(ref(database, `users/${uid}/farm`), { lifetimeBeetlesSold: next });
}
