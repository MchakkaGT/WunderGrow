import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

const DARK_MODE_KEY = '@wundergrow/darkMode';

interface ThemeContextValue {
  colorScheme: 'light' | 'dark';
  /** null = following system; true/false = user override */
  darkModeOverride: boolean | null;
  setDarkModeOverride: (value: boolean) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  colorScheme: 'light',
  darkModeOverride: null,
  setDarkModeOverride: async () => {},
});

export function ThemeContextProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme() ?? 'light';
  const [darkModeOverride, setOverride] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(DARK_MODE_KEY).then((val) => {
      if (val === 'true') setOverride(true);
      else if (val === 'false') setOverride(false);
    });
  }, []);

  const setDarkModeOverride = async (value: boolean) => {
    setOverride(value);
    await AsyncStorage.setItem(DARK_MODE_KEY, String(value));
  };

  const colorScheme: 'light' | 'dark' =
    darkModeOverride !== null ? (darkModeOverride ? 'dark' : 'light') : systemScheme;

  return (
    <ThemeContext.Provider value={{ colorScheme, darkModeOverride, setDarkModeOverride }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeContext() {
  return useContext(ThemeContext);
}
