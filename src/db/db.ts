import Dexie, { type Table } from 'dexie';
import {
  APP_METADATA_KEYS,
  type AppMetadata,
  type AppSettings,
  type BackupHistory,
  type CalendarEvent,
  type CalendarSource,
  type EventCategory,
  type EventException,
  type EventExternalMapping,
  type EventOccurrence,
  type EventSeries,
  type GoogleAccount,
  type GoogleSyncState,
  type LunarRule,
  type NotificationHistory,
  type ReminderJob,
  type ReminderRule,
  type SyncConflict,
  type SyncQueueItem,
  type Task,
  type UserProfile,
  type EventTemplate,
  type ActivityEntry,
} from './types';

export const CURRENT_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: Omit<AppSettings, 'id' | 'updatedAt'> = {
  language: 'vi',
  theme: 'system',
  primaryColor: 'blue',
  fontSize: 'medium',
  weekStart: 'monday',
  timeFormat: '24h',
  timezone: 'Asia/Ho_Chi_Minh',
  showLunar: true,
  showCanChi: true,
  showTietKhi: true,
  showHolidays: true,
  showWeekNumbers: false,
  defaultCalendarView: 'month',
  googleClientId: null,
  googleAccountEmail: null,
  workStartMin: 480,
  workEndMin: 1020,
  dimOutsideWork: true,
  pomodoroWorkMin: 25,
  pomodoroBreakMin: 5,
  pomodoroAutoEvent: false,
  dashboardHidden: [],
  firebaseConfig: null,
  cloudAutoBackup: true,
};

/**
 * Seed danh mục mặc định — ID CỐ ĐỊNH (9A, LOG #045): hai thiết bị seed cùng
 * bộ id để RT put last-write-wins gộp thành một bộ thay vì nhân đôi UUID.
 * Migration dedupeCategories() xử lý thiết bị cũ đã seed UUID random.
 */
export const DEFAULT_CATEGORIES: Array<Omit<EventCategory, 'id'> & { seedId: string }> = [
  { seedId: 'cat-viec', name: 'Việc', color: '#2563EB', sortOrder: 0, system: true },
  { seedId: 'cat-ca-nhan', name: 'Cá nhân', color: '#059669', sortOrder: 1, system: true },
  { seedId: 'cat-gia-dinh', name: 'Gia đình', color: '#EA580C', sortOrder: 2, system: true },
  { seedId: 'cat-hoc-tap', name: 'Học tập', color: '#7C3AED', sortOrder: 3, system: true },
  { seedId: 'cat-nghi-ngoi', name: 'Nghỉ ngơi', color: '#0D9488', sortOrder: 4, system: true },
];

/**
 * Lớp DB chính. Version 1 — lần đầu triển khai.
 * Mọi thay đổi schema PHẢI tạo version mới kèm callback upgrade
 * gọi auto-backup (xem migrations.ts) — KHÔNG sửa version cũ.
 */
export class LichVietDB extends Dexie {
  userProfile!: Table<UserProfile, string>;
  settings!: Table<AppSettings, string>;
  calendarSources!: Table<CalendarSource, string>;
  googleAccounts!: Table<GoogleAccount, string>;
  events!: Table<CalendarEvent, string>;
  eventSeries!: Table<EventSeries, string>;
  eventOccurrences!: Table<EventOccurrence, string>;
  eventExceptions!: Table<EventException, string>;
  lunarRules!: Table<LunarRule, string>;
  reminderRules!: Table<ReminderRule, string>;
  reminderJobs!: Table<ReminderJob, string>;
  notificationHistory!: Table<NotificationHistory, string>;
  eventCategories!: Table<EventCategory, string>;
  googleSyncStates!: Table<GoogleSyncState, string>;
  syncQueue!: Table<SyncQueueItem, number>;
  syncConflicts!: Table<SyncConflict, string>;
  eventExternalMappings!: Table<EventExternalMapping, string>;
  backupHistory!: Table<BackupHistory, string>;
  tasks!: Table<Task, string>;
  eventTemplates!: Table<EventTemplate, string>;
  activityLog!: Table<ActivityEntry, string>;
  appMetadata!: Table<AppMetadata, string>;

  constructor() {
    super('lich-viet-pro');
    this.version(1).stores({
      userProfile: 'id',
      settings: 'id',
      calendarSources: 'id, type, sortOrder, externalId',
      googleAccounts: 'id, email',
      events:
        'id, calendarId, seriesId, categoryId, start, end, allDay, syncStatus, dirty, source, deleted, updatedAt',
      eventSeries: 'id, ruleType, active',
      eventOccurrences: 'id, seriesId, date, eventId, [seriesId+date], [seriesId+occurrenceKey]',
      eventExceptions: 'id, seriesId, occurrenceDate, [seriesId+occurrenceDate]',
      lunarRules: 'id, seriesId',
      reminderRules: 'id, eventId, seriesId',
      reminderJobs: 'id, eventId, ruleId, fireAt, state, [eventId+state]',
      notificationHistory: 'id, reminderJobId, eventId, firedAt, seen',
      eventCategories: 'id, name, sortOrder',
      googleSyncStates: 'calendarId, accountId',
      syncQueue: '++seq, entityType, entityId, createdAt, attempts',
      syncConflicts: 'id, localEventId, state, createdAt',
      eventExternalMappings:
        'id, localEventId, googleCalendarId, googleEventId, [localEventId+googleCalendarId], [googleCalendarId+googleEventId], lunarOccurrenceKey',
      backupHistory: 'id, createdAt, reason, schemaVersion',
      tasks: 'id, title, dueAt, priority, categoryId, done, createdAt',
      appMetadata: 'key',
    });
    // v2 (8.9): thêm bảng mẫu sự kiện — chỉ thêm store mới, không đụng bảng cũ
    this.version(2).stores({
      eventTemplates: 'id, title, sortOrder',
    });
    // v3 (8.10): lịch sử thao tác + hoàn tác
    this.version(3).stores({
      activityLog: 'id, createdAt, undoneAt',
    });
  }
}

export const db = new LichVietDB();

/** Seed dữ liệu mặc định khi tạo DB lần đầu (populate chỉ chạy 1 lần). */
db.on('populate', async (tx) => {
  const now = new Date().toISOString();
  await tx.table('settings').put({
    ...DEFAULT_SETTINGS,
    id: 'app',
    updatedAt: now,
  } satisfies AppSettings);
  await tx.table('eventCategories').bulkAdd(
    DEFAULT_CATEGORIES.map((c) => ({
      id: c.seedId,
      name: c.name,
      color: c.color,
      sortOrder: c.sortOrder,
      system: c.system,
      updatedAt: now,
    })),
  );
  await tx.table('calendarSources').add({
    id: crypto.randomUUID(),
    type: 'local',
    externalId: null,
    name: 'Lịch của tôi',
    color: '#2563EB',
    visible: true,
    sortOrder: 0,
    createdAt: now,
  });
  await tx
    .table('appMetadata')
    .put({ key: APP_METADATA_KEYS.schemaVersion, value: CURRENT_SCHEMA_VERSION });
});

/** Đảm bảo schemaVersion được ghi (cho DB tạo trước khi có metadata). */
export async function ensureSchemaVersionMarked(): Promise<void> {
  const exists = await db.appMetadata.get(APP_METADATA_KEYS.schemaVersion);
  if (!exists) {
    await db.appMetadata.put({
      key: APP_METADATA_KEYS.schemaVersion,
      value: CURRENT_SCHEMA_VERSION,
    });
  }
}

export async function getSchemaVersion(): Promise<number> {
  const row = await db.appMetadata.get(APP_METADATA_KEYS.schemaVersion);
  return typeof row?.value === 'number' ? row.value : 0;
}
