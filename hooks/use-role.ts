import { useState, useEffect } from 'react';
import { useAuth } from './use-auth';
import { getUserData } from '../services/firebase';

export function useRole() {
  const { user } = useAuth();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRole(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    getUserData(user.uid).then((data) => {
      setRole(data?.role || 'individual');
      setLoading(false);
    });
  }, [user]);

  return { role, loading };
}
