import type { AppSettings } from '../../db/types';

export type { AppSettings };

export type SettingsPatch = Partial<Omit<AppSettings, 'id' | 'updatedAt'>>;

export const PRIMARY_COLOR_OPTIONS = [
  'blue',
  'cobalt',
  'indigo',
  'purple',
  'green',
  'teal',
  'red',
  'neutral',
] as const;

export type PrimaryColorOption = (typeof PRIMARY_COLOR_OPTIONS)[number];

export const PRIMARY_COLOR_SWATCH: Record<PrimaryColorOption, string> = {
  blue: '#2563EB',
  cobalt: '#1D4ED8',
  indigo: '#4F46E5',
  purple: '#7C3AED',
  green: '#059669',
  teal: '#0D9488',
  red: '#DC2626',
  neutral: '#475569',
};
