/**
 * EventExternalMapping — mapping ổn định giữa event local ↔ Google (§7.3).
 * Idempotency (§7.4): không tạo sự kiện mới khi đã có mapping hợp lệ.
 */

import { db } from '../../db/db';
import type { EventExternalMapping } from '../../db/types';

export const APP_ID = 'lich-viet-pro';

export async function upsertMapping(
  data: Omit<EventExternalMapping, 'id' | 'lastSyncedAt'> & { lastSyncedAt?: string },
): Promise<EventExternalMapping> {
  // Chuỗi âm: N occurrence dùng chung anchor localEventId → khóa trùng theo
  // occurrenceKey thay vì (localEventId, calendarId) để không đè mapping nhau (§9.6).
  const existing = data.lunarOccurrenceKey
    ? await findMappingByOccurrenceKey(data.googleCalendarId, data.lunarOccurrenceKey)
    : await findMapping(data.localEventId, data.googleCalendarId);
  const row: EventExternalMapping = {
    ...data,
    id: existing?.id ?? crypto.randomUUID(),
    lastSyncedAt: data.lastSyncedAt ?? new Date().toISOString(),
  };
  await db.eventExternalMappings.put(row);
  return row;
}

export function findMapping(localEventId: string, googleCalendarId: string): Promise<EventExternalMapping | undefined> {
  return db.eventExternalMappings.where('[localEventId+googleCalendarId]').equals([localEventId, googleCalendarId]).first();
}

export async function findMappingByGoogleEvent(
  googleCalendarId: string,
  googleEventId: string,
): Promise<EventExternalMapping | undefined> {
  return db.eventExternalMappings.where('[googleCalendarId+googleEventId]').equals([googleCalendarId, googleEventId]).first();
}

export async function findMappingByOccurrenceKey(
  googleCalendarId: string,
  lunarOccurrenceKey: string,
): Promise<EventExternalMapping | undefined> {
  // Schema v1 chỉ có index đơn lunarOccurrenceKey → lọc calendarId bằng JS
  return db.eventExternalMappings
    .where('lunarOccurrenceKey')
    .equals(lunarOccurrenceKey)
    .and((m) => m.googleCalendarId === googleCalendarId)
    .first();
}

/** Metadata chống trùng nhúng vào Google Event (§9.6 + LOG #048). */
export function occurrenceExtendedProps(meta: {
  localSeriesId: string;
  occurrenceKey: string;
  ruleVersion: number;
  localEventId?: string;
  lunar?: { day: number; month: number; leap: boolean } | null;
}): { private: Record<string, string> } {
  const priv: Record<string, string> = {
    appId: APP_ID,
    localSeriesId: meta.localSeriesId,
    occurrenceKey: meta.occurrenceKey,
    ruleVersion: String(meta.ruleVersion),
  };
  if (meta.localEventId) priv.appLocalId = meta.localEventId;
  if (meta.lunar) {
    priv.lunarDay = String(meta.lunar.day);
    priv.lunarMonth = String(meta.lunar.month);
    priv.lunarLeap = meta.lunar.leap ? '1' : '0';
  }
  return { private: priv };
}

export function readOccurrenceProps(gEvent: { extendedProperties?: { private?: Record<string, string> } }): {
  appId: string | null;
  appLocalId: string | null;
  localSeriesId: string | null;
  occurrenceKey: string | null;
  ruleVersion: number | null;
} {
  const priv = gEvent.extendedProperties?.private ?? {};
  return {
    appId: priv.appId ?? null,
    appLocalId: priv.appLocalId ?? null,
    localSeriesId: priv.localSeriesId ?? null,
    occurrenceKey: priv.occurrenceKey ?? null,
    ruleVersion: priv.ruleVersion ? Number(priv.ruleVersion) : null,
  };
}

export async function deleteMapping(id: string): Promise<void> {
  await db.eventExternalMappings.delete(id);
}

export async function deleteMappingsForEvent(localEventId: string): Promise<void> {
  const rows = await db.eventExternalMappings.where('localEventId').equals(localEventId).toArray();
  await db.eventExternalMappings.bulkDelete(rows.map((r) => r.id));
}
