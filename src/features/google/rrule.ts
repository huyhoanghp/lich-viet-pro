/**
 * RRULE ↔ SolarRule (P4-05).
 * Google RRULE subset được hỗ trợ: FREQ, INTERVAL, BYDAY (thường + thứ-N-của-tháng
 * cho MONTHLY), UNTIL, COUNT. Ngoài subset → exact=false (series google-raw,
 * mở rộng occurrences qua events.instances).
 */

import type { SolarRule } from '../../engines/recurrence/solar';

const DOW_GOOGLE: Record<string, number> = { MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6, SU: 0 };
const DOW_TO_GOOGLE: Record<number, string> = { 0: 'SU', 1: 'MO', 2: 'TU', 3: 'WE', 4: 'TH', 5: 'FR', 6: 'SA' };

const FREQ_MAP = { DAILY: 'daily', WEEKLY: 'weekly', MONTHLY: 'monthly', YEARLY: 'yearly' } as const;

export interface RruleParseResult {
  rule: SolarRule;
  /** true = map đầy đủ sang LVP-SOLAR-RULE; false = có phần chưa hỗ trợ */
  exact: boolean;
  unsupported: string[];
}

export function parseRrule(recurrence: string[] | undefined): RruleParseResult | null {
  const line = recurrence?.find((r) => r.startsWith('RRULE:'));
  if (!line) return null;
  const parts = new Map<string, string>();
  for (const seg of line.slice('RRULE:'.length).split(';')) {
    const idx = seg.indexOf('=');
    if (idx > 0) parts.set(seg.slice(0, idx).toUpperCase(), seg.slice(idx + 1));
  }
  const freqRaw = parts.get('FREQ');
  const freq = freqRaw ? FREQ_MAP[freqRaw as keyof typeof FREQ_MAP] : undefined;
  if (!freq) return null;

  const unsupported: string[] = [];
  for (const key of parts.keys()) {
    if (!['FREQ', 'INTERVAL', 'BYDAY', 'UNTIL', 'COUNT', 'WKST'].includes(key)) unsupported.push(key);
  }

  const interval = Math.max(1, Number(parts.get('INTERVAL') ?? '1') || 1);
  let byDay: number[] | undefined;
  let monthlyMode: SolarRule['monthlyMode'];
  let nthWeek: number | undefined;

  const byDayRaw = parts.get('BYDAY');
  if (byDayRaw) {
    const tokens = byDayRaw.split(',').map((t) => t.trim().toUpperCase());
    const ordinals: number[] = [];
    const ordinalDows: number[] = [];
    const plain: number[] = [];
    for (const tk of tokens) {
      const m = tk.match(/^(-?\d+)?([A-Z]{2})$/);
      if (!m || !(m[2] in DOW_GOOGLE)) {
        unsupported.push('BYDAY');
        continue;
      }
      const dow = DOW_GOOGLE[m[2]];
      if (m[1]) {
        const ord = Number(m[1]);
        if (freq !== 'monthly' || ord < 1 || ord > 5) unsupported.push('BYDAY');
        else {
          ordinals.push(ord);
          ordinalDows.push(dow);
        }
      } else {
        plain.push(dow);
      }
    }
    if (freq === 'monthly' && ordinals.length === 1 && plain.length === 0) {
      // "2MO" → thứ Hai tuần 2 (SolarRule monthlyMode nthWeekday)
      monthlyMode = 'nthWeekday';
      nthWeek = ordinals[0];
      byDay = ordinalDows;
    } else if (ordinals.length > 0) {
      unsupported.push('BYDAY');
      byDay = plain.length > 0 ? plain : undefined;
    } else if (plain.length > 0) {
      if (freq === 'monthly') {
        // MONTHLY + BYDAY thường ("mỗi thứ Tư của tháng") — ngoài mô hình SolarRule
        unsupported.push('BYDAY');
      } else {
        byDay = plain;
      }
    }
  }

  let until: string | null = null;
  const untilRaw = parts.get('UNTIL');
  if (untilRaw) {
    const m = untilRaw.match(/^(\d{4})(\d{2})(\d{2})/);
    if (m) until = `${m[1]}-${m[2]}-${m[3]}`;
    else unsupported.push('UNTIL');
  }

  const countRaw = parts.get('COUNT');
  const count = countRaw ? Math.max(1, Number(countRaw) || 1) : null;
  if (until && count) unsupported.push('COUNT');

  const rule: SolarRule = {
    freq,
    interval,
    ...(byDay && byDay.length > 0 ? { byDay } : {}),
    ...(monthlyMode ? { monthlyMode } : {}),
    ...(nthWeek ? { nthWeek } : {}),
    until,
    count: until ? null : count,
  };
  return { rule, exact: unsupported.length === 0, unsupported };
}

/** SolarRule → chuỗi RRULE (local → Google). */
export function buildRrule(rule: SolarRule): string[] {
  const segs: string[] = [`FREQ=${rule.freq.toUpperCase()}`];
  if (rule.interval > 1) segs.push(`INTERVAL=${rule.interval}`);
  if (rule.byDay && rule.byDay.length > 0) {
    if (rule.monthlyMode === 'nthWeekday' && rule.byDay.length === 1 && rule.nthWeek) {
      segs.push(`BYDAY=${rule.nthWeek}${DOW_TO_GOOGLE[rule.byDay[0]]}`);
    } else {
      segs.push(`BYDAY=${rule.byDay.map((d) => DOW_TO_GOOGLE[d]).join(',')}`);
    }
  }
  if (rule.until) {
    const m = rule.until.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) segs.push(`UNTIL=${m[1]}${m[2]}${m[3]}T235959Z`);
  }
  if (rule.count) segs.push(`COUNT=${rule.count}`);
  return [`RRULE:${segs.join(';')}`];
}
