import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import resourcesToBackend from "i18next-resources-to-backend";

const STORAGE_KEY = "strategy-academy-language";

// Use glob for Vite compatibility (dynamic import with variables does not bundle correctly)
const loaders = import.meta.glob<{ default: Record<string, string> }>("./locales/*/*.json", {
  eager: false,
});

i18n
  .use(
    resourcesToBackend((language: string, namespace: string) => {
      const path = `./locales/${language}/${namespace}.json`;
      const loader = loaders[path];
      if (loader) return loader().then((m) => m.default);
      return Promise.reject(new Error(`Missing: ${path}`));
    }),
  )
  .use(initReactI18next)
  .init({
    lng: "en",
    fallbackLng: "en",
    supportedLngs: ["en", "jp", "vi"],
    ns: ["translation"],
    defaultNS: "translation",
    interpolation: {
      escapeValue: false,
      prefix: "{",
      suffix: "}",
    },
    react: {
      useSuspense: true,
    },
  });

// Sync initial language from localStorage (before first render)
const stored = localStorage.getItem(STORAGE_KEY);
if (stored === "en" || stored === "jp" || stored === "vi") {
  i18n.changeLanguage(stored);
}

export default i18n;
