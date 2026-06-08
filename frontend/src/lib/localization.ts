export type LanguageCode = "en" | "jp" | "cn" | "tw" | "kr" | "vi";

export const SUPPORTED_LANGUAGES: readonly LanguageCode[] = [
  "jp",
  "en",
  "cn",
  "tw",
  "kr",
  "vi",
] as const;

export const UI_SUPPORTED_LANGUAGES: readonly LanguageCode[] = ["en", "jp", "vi"] as const;

export const LANG_ATTRIBUTE_MAP: Record<LanguageCode, string> = {
  en: "en",
  jp: "ja",
  cn: "zh-CN",
  tw: "zh-TW",
  kr: "ko",
  vi: "vi",
};

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: "English",
  jp: "日本語",
  cn: "简体中文",
  tw: "繁體中文",
  kr: "한국어",
  vi: "Tiếng Việt",
};

export interface LocalizedString {
  en: string;
  jp: string;
  cn?: string;
  tw?: string;
  kr?: string;
  vi?: string;
}

function ensureString(value: unknown): string {
  if (typeof value === "string") return value;
  return "";
}

export function getLocalizedValue(localized: LocalizedString, language: LanguageCode): string {
  const value = localized[language];

  if (value !== undefined && value !== "") {
    return ensureString(value);
  }

  return ensureString(localized.en);
}

export function getAllTranslations(
  localized: LocalizedString,
): { code: LanguageCode; label: string; value: string }[] {
  return SUPPORTED_LANGUAGES.map((code) => ({
    code,
    label: LANGUAGE_LABELS[code],
    value: localized[code] ?? localized.en,
  }));
}

export function isValidLanguageCode(code: string): code is LanguageCode {
  return SUPPORTED_LANGUAGES.includes(code as LanguageCode);
}
