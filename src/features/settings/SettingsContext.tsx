import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_SETTINGS, db } from '../../db/db';
import type { AppSettings } from '../../db/types';
import { scheduleCloudBackup } from '../cloud/cloudBackup';
import { scheduleRtPush } from '../realtime/rtSync';
import type { SettingsPatch } from './types';

/**
 * Settings state — nguồn sự thật là IndexedDB (write-DB-first).
 * State React chỉ là bản sao phản chiếu SAU KHI ghi DB thành công.
 */

interface SettingsContextValue {
  settings: AppSettings;
  ready: boolean;
  updateSettings: (patch: SettingsPatch) => Promise<void>;
}

const DEFAULT_FULL_SETTINGS: AppSettings = {
  ...DEFAULT_SETTINGS,
  id: 'app',
  updatedAt: '',
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

function resolveTheme(theme: AppSettings['theme']): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_FULL_SETTINGS);
  const [ready, setReady] = useState(false);

  // Load từ DB khi khởi động
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const row = await db.settings.get('app');
        if (!cancelled && row) setSettings(row);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Cập nhật thuộc tính <html> theo settings (theme/màu/cỡ chữ)
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = settings.theme;
    html.dataset.primary = settings.primaryColor;
    html.dataset.fontsize = settings.fontSize;
    if (settings.theme === 'system' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (): void => {
        html.dataset.theme = 'system';
        html.style.colorScheme = mq.matches ? 'dark' : 'light';
      };
      onChange();
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    html.style.colorScheme = resolveTheme(settings.theme);
    return undefined;
  }, [settings.theme, settings.primaryColor, settings.fontSize]);

  /** Ghi DB TRƯỚC, rồi mới phản chiếu vào state. */
  const updateSettings = useCallback(
    async (patch: SettingsPatch): Promise<void> => {
      const updated: AppSettings = {
        ...settings,
        ...patch,
        id: 'app',
        updatedAt: new Date().toISOString(),
      };
      await db.settings.put(updated);
      setSettings(updated);
      scheduleCloudBackup();
      scheduleRtPush(); // Phase 7: push cài đặt đa thiết bị
    },
    [settings],
  );

  const value = useMemo(
    () => ({ settings, ready, updateSettings }),
    [settings, ready, updateSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings phải dùng bên trong SettingsProvider');
  return ctx;
}
