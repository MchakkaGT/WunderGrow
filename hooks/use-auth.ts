import {
  reloadUser as firebaseReloadUser,
  resendVerification as firebaseResendVerification,
  sendPasswordReset as firebaseSendPasswordReset,
  signIn as firebaseSignIn,
  signOut as firebaseSignOut,
  signUp as firebaseSignUp,
  onAuthChange,
} from '@/services/firebase';
import { type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthChange((firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(async (email: string, password: string, expectedRole?: string) => {
    setIsSigningIn(true);
    try {
      const res = await firebaseSignIn(email, password, expectedRole);
      setIsSigningIn(false);
      return res;
    } catch (e) {
      setIsSigningIn(false);
      throw e;
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string, role?: string) => {
    return firebaseSignUp(email, password, role);
  }, []);

  const signOut = useCallback(async () => {
    return firebaseSignOut();
  }, []);

  const reloadUser = useCallback(async () => {
    if (!user) return null;
    const updatedUser = await firebaseReloadUser(user);
    if (updatedUser) {
      setUser(updatedUser);
    }
    return updatedUser;
  }, [user]);

  const sendPasswordReset = useCallback(async (email: string) => {
    return firebaseSendPasswordReset(email);
  }, []);

  const resendVerification = useCallback(async () => {
    if (!user) return;
    return firebaseResendVerification(user);
  }, [user]);

  return { user, loading: loading || isSigningIn, signIn, signUp, signOut, reloadUser, sendPasswordReset, resendVerification };
}
