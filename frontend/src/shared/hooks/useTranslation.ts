import { useTranslation as useReactI18next } from "react-i18next";
import { useLanguage } from "@/shared/contexts/LanguageContext";

/**
 * Translation hook - uses react-i18next for UI strings.
 * Returns t() and currentLanguage for compatibility with existing usage.
 * For interpolation, use t('key', { count: 5 }) instead of t('key').replace('{count}', '5').
 */
export function useTranslation() {
  const { t } = useReactI18next();
  const { currentLanguage } = useLanguage();
  return { t, currentLanguage };
}
