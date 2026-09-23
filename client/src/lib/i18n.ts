import { translations } from "./i18nCatalog";

export const SUPPORTED_LOCALES = ["en-US", "pt-BR"] as const;
export type AppLanguage = (typeof SUPPORTED_LOCALES)[number];
export type TranslationKey = keyof typeof translations["en-US"] & string;

const FALLBACK_LOCALE: AppLanguage = "en-US";
let activeLocale: AppLanguage | undefined;

function normalizeLocale(value: string) {
  return value.replace("_", "-").trim().toLowerCase();
}

export function resolveAppLanguage(preferred?: string | string[] | null): AppLanguage {
  const candidates = Array.isArray(preferred) ? preferred : preferred ? [preferred] : typeof navigator !== "undefined" ? [navigator.language, ...navigator.languages] : [];
  for (const candidate of candidates) {
    const normalized = normalizeLocale(candidate);
    const supported = SUPPORTED_LOCALES.find(locale => locale.toLowerCase() === normalized);
    if (supported) return supported;
  }
  return FALLBACK_LOCALE;
}

export function getAppLanguage(language?: string | null): AppLanguage {
  return resolveAppLanguage(language);
}

export function setAppLanguage(language?: string | null) {
  activeLocale = resolveAppLanguage(language);
  if (typeof document !== "undefined") document.documentElement.lang = activeLocale;
  return activeLocale;
}

export function getActiveLanguage() {
  return activeLocale ?? resolveAppLanguage();
}

function interpolate(value: string, variables?: Record<string, string | number>) {
  if (!variables) return value;
  return value.replace(/\{\{(\w+)\}\}/g, (_match: string, key: string) => String(variables[key] ?? `{{${key}}}`));
}

export function translate(source: string, language: AppLanguage, variables?: Record<string, string | number>) {
  const catalog = translations as Record<AppLanguage, Record<string, string>>;
  const translated = catalog[language][source] ?? catalog[FALLBACK_LOCALE][source] ?? source;
  return interpolate(translated, variables);
}

export function t(source: string, variables?: Record<string, string | number>) {
  return translate(source, getActiveLanguage(), variables);
}
