/**
 * Vật hóa occurrences (P4-04, ADR-006, §9.6).
 * Chuỗi ÂM lịch Google không hiểu recurrence → PWA tự bung ngày dương trong
 * cửa sổ [now - 1 tháng, now + 24 tháng] thành EventOccurrence + sync từng
 * occurrence lên Google như sự kiện riêng, gắn metadata nhận diện.
 * Chuỗi dương lặp RRULE chuẩn → sync 1 sự kiện recurring (không vật hóa);
 * chỉ vật hóa chuỗi dương có rule không map được RRULE (google-raw) hoặc có
 * exceptions.
 */

import { db } from '../../db/db';
import type { EventSeries, EventOccurrence } from '../../db/types';
import {
  parseLunarRule,
  expandLunarRule,
  type LunarOccurrence,
} from '../../engines/recurrence/lunar';

export const SYNC_WINDOW_MONTHS_BACK = 1;
export const SYNC_WINDOW_MONTHS_FORWARD = 24;

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function windowStart(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth() - SYNC_WINDOW_MONTHS_BACK, 1);
}

function windowEnd(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth() + SYNC_WINDOW_MONTHS_FORWARD + 1, 0);
}

interface SeriesDates {
  dates: Array<{ iso: string; occurrenceKey: string; lunar: LunarOccurrence | null }>;
}

async function expandSeries(series: EventSeries, start: Date, end: Date): Promise<SeriesDates> {
  // Chuỗi dương: RRULE chuẩn → sync 1 sự kiện recurring, không vật hóa;
  // google-raw (RRULE ngoài subset) → sync engine mở qua events.instances.
  if (series.ruleType !== 'lunar') return { dates: [] };
  const rule = parseLunarRule(series.rule);
  if (!rule) return { dates: [] };
  const occ = expandLunarRule(rule, start, end);
  return {
    dates: occ.map((o) => ({ iso: o.solarDate, occurrenceKey: o.occurrenceKey, lunar: o })),
  };
}

/** Bung occurrences của 1 chuỗi trong cửa sổ sync, upsert vào DB (idempotent). */
export async function materializeSeries(series: EventSeries, now = new Date()): Promise<EventOccurrence[]> {
  const start = windowStart(now);
  const end = windowEnd(now);
  const { dates } = await expandSeries(series, start, end);
  if (dates.length === 0) return [];

  const rows: EventOccurrence[] = dates.map((d) => ({
    id: `${series.id}:${d.occurrenceKey}`,
    seriesId: series.id,
    date: d.iso,
    eventId: null,
    occurrenceKey: d.occurrenceKey,
    status: 'planned',
    ruleVersion: series.ruleVersion,
  }));

  // Đánh dấu cancelled theo exceptions
  const exceptions = await db.eventExceptions.where('seriesId').equals(series.id).toArray();
  for (const row of rows) {
    if (exceptions.some((ex) => ex.occurrenceDate === row.date && ex.type === 'cancelled')) {
      row.status = 'cancelled';
    }
  }

  // Idempotent: giữ status 'synced' nếu đã sync và không bị hủy mới
  const existing = await db.eventOccurrences.where('seriesId').equals(series.id).toArray();
  const existingByKey = new Map(existing.map((r) => [r.occurrenceKey, r]));
  for (const row of rows) {
    const prev = existingByKey.get(row.occurrenceKey);
    if (prev?.status === 'synced' && row.status === 'planned') row.status = 'synced';
  }

  await db.eventOccurrences.bulkPut(rows);
  return rows;
}

/** Vật hóa mọi chuỗi active (gọi khi kết nối Google hoặc trước push chuỗi). */
export async function materializeAllSeries(now = new Date()): Promise<number> {
  const series = await db.eventSeries.where('active').equals(1).toArray();
  let count = 0;
  for (const s of series) {
    const rows = await materializeSeries(s, now);
    count += rows.length;
  }
  return count;
}
