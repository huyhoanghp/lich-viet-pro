import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { vi, type TranslationKey } from './vi';
import { en } from './en';
import { useSettings } from '../features/settings/SettingsContext';

export type { TranslationKey };

export type Language = 'vi' | 'en';

const dictionaries: Record<Language, Record<TranslationKey, string>> = {
  vi,
  en,
};

interface I18nContextValue {
  language: Language;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  formatDateLong: (date: Date) => string;
  formatTime: (date: Date) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/** Locale theo ngôn ngữ: vi-VN / en-US. */
function localeOf(language: Language): string {
  return language === 'vi' ? 'vi-VN' : 'en-US';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const language = settings.language;
  const timeFormat = settings.timeFormat;

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>): string => {
      let text = dictionaries[language][key] ?? vi[key] ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          text = text.replaceAll(`{${k}}`, String(v));
        }
      }
      return text;
    },
    [language],
  );

  const formatDateLong = useCallback(
    (date: Date): string =>
      new Intl.DateTimeFormat(localeOf(language), {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(date),
    [language],
  );

  const formatTime = useCallback(
    (date: Date): string =>
      new Intl.DateTimeFormat(localeOf(language), {
        hour: '2-digit',
        minute: '2-digit',
        hour12: timeFormat === '12h',
      }).format(date),
    [language, timeFormat],
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(
    () => ({ language, t, formatDateLong, formatTime }),
    [language, t, formatDateLong, formatTime],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n phải dùng bên trong I18nProvider');
  return ctx;
}
