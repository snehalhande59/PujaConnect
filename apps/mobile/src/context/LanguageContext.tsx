import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  AppLanguageCode,
  APP_LANGUAGE_META,
  TranslationKey,
  translations,
} from '../i18n/translations';

const LANG_STORAGE_KEY = 'devsutra_app_language';
let memoryLanguage: AppLanguageCode = 'en';

export function normalizeLanguageCode(input?: string | null): AppLanguageCode {
  const val = (input || '').trim().toLowerCase();
  if (val === 'hi' || val === 'hindi' || val.includes('हिन्दी') || val.includes('हिंदी')) return 'hi';
  if (val === 'mr' || val === 'marathi' || val.includes('मराठी')) return 'mr';
  if (val === 'gu' || val === 'gujarati' || val.includes('ગુજરાતી')) return 'gu';
  return 'en';
}

interface LanguageContextValue {
  language: AppLanguageCode;
  languageName: string;
  nativeLanguageName: string;
  setLanguage: (codeOrName: string) => Promise<void>;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  languageName: 'English',
  nativeLanguageName: 'English',
  setLanguage: async () => {},
  t: (key) => translations.en[key],
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguageCode>(memoryLanguage);

  useEffect(() => {
    (async () => {
      try {
        let saved: string | null = null;
        if (Platform.OS !== 'web') {
          saved = await SecureStore.getItemAsync(LANG_STORAGE_KEY);
        } else if (typeof window !== 'undefined' && window.localStorage) {
          saved = window.localStorage.getItem(LANG_STORAGE_KEY);
        }
        if (saved) {
          const norm = normalizeLanguageCode(saved);
          memoryLanguage = norm;
          setLanguageState(norm);
        }
      } catch {
        // Fallback to in-memory default
      }
    })();
  }, []);

  const setLanguage = useCallback(async (codeOrName: string) => {
    const norm = normalizeLanguageCode(codeOrName);
    memoryLanguage = norm;
    setLanguageState(norm);
    try {
      if (Platform.OS !== 'web') {
        await SecureStore.setItemAsync(LANG_STORAGE_KEY, norm);
      } else if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LANG_STORAGE_KEY, norm);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const dict = translations[language] || translations.en;
      let str: string = (dict[key] || translations.en[key] || String(key)) as string;
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        });
      }
      return str;
    },
    [language],
  );

  const meta = APP_LANGUAGE_META[language] || APP_LANGUAGE_META.en;

  return (
    <LanguageContext.Provider
      value={{
        language,
        languageName: meta.name,
        nativeLanguageName: meta.nativeName,
        setLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
