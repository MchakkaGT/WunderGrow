import { useState, useEffect } from 'react';

type Listener = (val: boolean) => void;
let isLocked = false;
const listeners = new Set<Listener>();

export const setScrollLocked = (locked: boolean) => {
  isLocked = locked;
  listeners.forEach((l) => l(locked));
};

export function useScrollLock() {
  const [locked, setLocked] = useState(isLocked);

  useEffect(() => {
    listeners.add(setLocked);
    return () => {
      listeners.delete(setLocked);
    };
  }, []);

  return locked;
}
