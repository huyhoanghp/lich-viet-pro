import { beforeEach, describe, expect, it } from 'vitest';
import { db, DEFAULT_SETTINGS, ensureSchemaVersionMarked, getSchemaVersion, DEFAULT_CATEGORIES } from './db';
import { APP_METADATA_KEYS } from './types';

/**
 * DB-TEST-01..04: schema v1 mở đúng, seed populate, CRUD cơ bản,
 * reload (open lại) giữ nguyên dữ liệu.
 */

describe('Dexie schema v1', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('DB-TEST-01: mở DB v6 với đủ 28 bảng (v2/v3/v4/v5 + v6 milestones — 8.9/8.10/D/E/H)', () => {
    const tableNames = db.tables.map((t) => t.name).sort();
    expect(db.verno).toBe(6);
    expect(tableNames).toHaveLength(28);
    for (const expected of [
      'activityLog',
      'appMetadata',
      'backupHistory',
      'calendarSources',
      'docMaintenances',
      'docProfiles',
      'docRenewals',
      'eventCategories',
      'eventExceptions',
      'eventExternalMappings',
      'eventOccurrences',
      'eventSeries',
      'eventTemplates',
      'events',
      'googleAccounts',
      'googleSyncStates',
      'lunarRules',
      'milestones',
      'notebooks',
      'notes',
      'notificationHistory',
      'reminderJobs',
      'reminderRules',
      'settings',
      'syncConflicts',
      'syncQueue',
      'tasks',
      'userProfile',
    ]) {
      expect(tableNames).toContain(expected);
    }
  });

  it('DB-TEST-02: populate seed settings + categories + calendar local + schemaVersion', async () => {
    const settings = await db.settings.get('app');
    expect(settings).toBeTruthy();
    expect(settings?.language).toBe(DEFAULT_SETTINGS.language);
    expect(settings?.timezone).toBe('Asia/Ho_Chi_Minh');

    const cats = await db.eventCategories.toArray();
    expect(cats.length).toBe(DEFAULT_CATEGORIES.length);

    const sources = await db.calendarSources.toArray();
    expect(sources).toHaveLength(1);
    expect(sources[0]?.type).toBe('local');

    expect(await getSchemaVersion()).toBe(3);
  });

  it('DB-TEST-03: CRUD sự kiện trong events table', async () => {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.events.put({
      id,
      calendarId: 'local',
      seriesId: null,
      title: 'Họp test',
      start: '2026-12-08T09:00',
      end: '2026-12-08T09:30',
      allDay: false,
      timezone: 'Asia/Ho_Chi_Minh',
      recurrenceRule: null,
      lunarRuleId: null,
      categoryId: null,
      color: null,
      location: null,
      notes: null,
      reminders: [15],
      source: 'local',
      syncStatus: 'local_only',
      dirty: false,
      deleted: false,
      createdAt: now,
      updatedAt: now,
    });
    const got = await db.events.get(id);
    expect(got?.title).toBe('Họp test');

    await db.events.update(id, { title: 'Họp test (đã sửa)', dirty: true });
    expect((await db.events.get(id))?.title).toBe('Họp test (đã sửa)');

    await db.events.delete(id);
    expect(await db.events.get(id)).toBeUndefined();
  });

  it('DB-TEST-04: mở lại DB (reload) không mất dữ liệu + ensureSchemaVersionMarked', async () => {
    await db.settings.put({
      ...DEFAULT_SETTINGS,
      id: 'app',
      language: 'en',
      updatedAt: new Date().toISOString(),
    });
    db.close();
    await db.open();
    const settings = await db.settings.get('app');
    expect(settings?.language).toBe('en');

    await db.appMetadata.delete(APP_METADATA_KEYS.schemaVersion);
    await ensureSchemaVersionMarked();
    expect(await getSchemaVersion()).toBe(3);
  });
});
