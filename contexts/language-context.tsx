import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

const LANGUAGE_KEY = '@wundergrow/language';

interface LanguageContextValue {
  languageCode: string;
  setLanguage: (code: string) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  languageCode: 'en',
  setLanguage: () => {},
});

export function LanguageContextProvider({ children }: { children: React.ReactNode }) {
  const [languageCode, setLanguageCode] = useState('en');

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY).then((val) => {
      if (val) setLanguageCode(val);
    });
  }, []);

  const setLanguage = (code: string) => {
    setLanguageCode(code);
    AsyncStorage.setItem(LANGUAGE_KEY, code);
  };

  return (
    <LanguageContext.Provider value={{ languageCode, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguageContext() {
  return useContext(LanguageContext);
}
