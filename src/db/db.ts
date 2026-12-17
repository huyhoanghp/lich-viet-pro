import Dexie, { type Table } from 'dexie';
import {
  APP_METADATA_KEYS,
  type AppMetadata,
  type AppSettings,
  type BackupHistory,
  type CalendarEvent,
  type CalendarSource,
  type DocProfile,
  type EventCategory,
  type EventException,
  type EventExternalMapping,
  type EventOccurrence,
  type EventSeries,
  type GoogleAccount,
  type GoogleSyncState,
  type LunarRule,
  type Milestone,
  type MaintenanceRecord,
  type NotificationHistory,
  type Notebook,
  type Note,
  type ReminderJob,
  type ReminderRule,
  type RenewalRecord,
  type SyncConflict,
  type SyncQueueItem,
  type Task,
  type UserProfile,
  type EventTemplate,
  type ActivityEntry,
} from './types';

/**
 * Schema data version (backup + appMetadata) — Phase E (LOG #058): 3.
 * Backup từ bản mới hơn bị chặn restore về bản cũ; backup cũ restore
 * lên bản mới được (bảng mới rỗng, restore chỉ thay bảng có trong file).
 */
export const CURRENT_SCHEMA_VERSION = 3;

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
  notebooks!: Table<Notebook, string>;
  notes!: Table<Note, string>;
  docProfiles!: Table<DocProfile, string>;
  docRenewals!: Table<RenewalRecord, string>;
  docMaintenances!: Table<MaintenanceRecord, string>;
  milestones!: Table<Milestone, string>;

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
    // v4 (Phase D, LOG #057): Notebook — 2 bảng mới, không đụng bảng cũ.
    // Backup/restore tự phủ (createBackup quét database.tables).
    this.version(4).stores({
      notebooks: 'id, sortOrder, deleted, updatedAt',
      notes: 'id, notebookId, state, pinned, favorite, updatedAt, trashedAt',
    });
    // v5 (Phase E, LOG #058): Sổ hạn giấy tờ — 3 bảng mới, không đụng bảng cũ.
    this.version(5).stores({
      docProfiles: 'id, group, expiresAt, archived, updatedAt',
      docRenewals: 'id, docId, renewedAt',
      docMaintenances: 'id, vehicleId, date',
    });

    // Phase H (LOG #062): Life Timeline — dấu mốc cá nhân (§IX).
    this.version(6).stores({
      milestones: 'id, kind, dateISO, archived, updatedAt',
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

/** Id sổ ghi chép mặc định — cố định (seed lazily, thiết bị cũ không có). */
export const DEFAULT_NOTEBOOK_ID = 'nb-default';

/**
 * Sổ mặc định "Ghi chú" — id cố định cho RT (pattern seed categories 9A).
 * Gọi lazily khi mở Notebook / tạo ghi chú nhanh (populate chỉ chạy lần đầu).
 */
export async function ensureDefaultNotebook(): Promise<Notebook> {
  const existing = await db.notebooks.get(DEFAULT_NOTEBOOK_ID);
  if (existing && !existing.deleted) return existing;
  const now = new Date().toISOString();
  const row: Notebook = {
    id: DEFAULT_NOTEBOOK_ID,
    title: 'Ghi chú',
    emoji: '📝',
    sortOrder: 0,
    system: true,
    deleted: false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await db.notebooks.put(row);
  return row;
}

export async function getSchemaVersion(): Promise<number> {
  const row = await db.appMetadata.get(APP_METADATA_KEYS.schemaVersion);
  return typeof row?.value === 'number' ? row.value : 0;
}
