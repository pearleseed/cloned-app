/* eslint-disable react/only-export-components */
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import {
  LanguageCode,
  LANGUAGE_LABELS,
  LANG_ATTRIBUTE_MAP,
  UI_SUPPORTED_LANGUAGES,
} from "@/lib/localization";
import i18n from "@/i18n";

export interface LanguageContextValue {
  currentLanguage: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  availableLanguages: { code: LanguageCode; label: string }[];
}

export const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const STORAGE_KEY = "strategy-academy-language";

/** Validates if a stored language is a supported UI language (en or jp) */
function isValidUILanguage(code: string): code is LanguageCode {
  return UI_SUPPORTED_LANGUAGES.includes(code as LanguageCode);
}

interface LanguageProviderProps {
  children: ReactNode;
}

/**
 * Provider component for language context.
 * Manages current language state and persists selection to localStorage.
 * UI language switcher offers only English and Japanese.
 * Syncs with i18next for UI translation.
 */
export function LanguageProvider({ children }: LanguageProviderProps) {
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>(() =>
    isValidUILanguage(i18n.language) ? i18n.language : "en",
  );

  // Restore language from localStorage on mount; migrate cn/tw/kr to en; sync i18next
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && isValidUILanguage(stored)) {
      setCurrentLanguage(stored);
      i18n.changeLanguage(stored);
    } else if (stored) {
      // Migrate deprecated UI languages (cn, tw, kr) to en
      localStorage.setItem(STORAGE_KEY, "en");
      setCurrentLanguage("en");
      i18n.changeLanguage("en");
    }
  }, []);

  // Sync HTML lang attribute when language changes
  useEffect(() => {
    document.documentElement.lang = LANG_ATTRIBUTE_MAP[currentLanguage];
  }, [currentLanguage]);

  // Listen to i18next language changes (e.g. from other code)
  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      if (isValidUILanguage(lng)) setCurrentLanguage(lng);
    };
    i18n.on("languageChanged", handleLanguageChange);
    return () => i18n.off("languageChanged", handleLanguageChange);
  }, []);

  // Update state and persist to localStorage (only en or jp); sync i18next
  const setLanguage = (lang: LanguageCode) => {
    if (isValidUILanguage(lang)) {
      setCurrentLanguage(lang);
      localStorage.setItem(STORAGE_KEY, lang);
      i18n.changeLanguage(lang);
    }
  };

  // Available languages for the switcher (en and jp only)
  const availableLanguages: { code: LanguageCode; label: string }[] = UI_SUPPORTED_LANGUAGES.map(
    (code) => ({
      code,
      label: LANGUAGE_LABELS[code],
    }),
  );

  return (
    <LanguageContext.Provider value={{ currentLanguage, setLanguage, availableLanguages }}>
      {children}
    </LanguageContext.Provider>
  );
}

/**
 * Hook for consuming the language context.
 * Must be used within a LanguageProvider.
 */
export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
