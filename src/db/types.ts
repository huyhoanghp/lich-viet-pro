/**
 * LỊCH VIỆT PRO — Data model v1
 * Theo đặc tả App_Lich_Viet.md §XIV (20 entity) + UI/UX spec.
 * Tất cả id là string (crypto.randomUUID) trừ syncQueue (auto ++seq).
 * Nguyên tắc dữ liệu: write-DB-first, không xóa dữ liệu không liên quan.
 */

export type SyncStatus =
  | 'synced'
  | 'pending'
  | 'offline'
  | 'conflict'
  | 'failed'
  | 'local_only'
  | 'reconnect_required';

export type EventSource = 'local' | 'google';
export type CalendarType = 'local' | 'google';

export interface UserProfile {
  id: string;
  displayName: string;
  createdAt: string;
}

export interface AppSettings {
  id: 'app';
  language: 'vi' | 'en';
  theme: 'light' | 'dark' | 'system';
  primaryColor:
    | 'blue'
    | 'cobalt'
    | 'indigo'
    | 'purple'
    | 'green'
    | 'teal'
    | 'red'
    | 'neutral';
  fontSize: 'small' | 'medium' | 'large' | 'xlarge' | 'huge';
  weekStart: 'monday' | 'sunday';
  timeFormat: '12h' | '24h';
  timezone: string;
  showLunar: boolean;
  showCanChi: boolean;
  showTietKhi: boolean;
  showHolidays: boolean;
  showWeekNumbers: boolean;
  defaultCalendarView: 'day' | 'week' | 'month' | 'year' | 'agenda';
  /** OAuth Client ID do ND tự tạo (§XV — không hardcode, không client secret) */
  googleClientId: string | null;
  /** Email tài khoản Google đã kết nối (LOG #039-2: GIS hint — không hỏi lại mỗi lần mở app) */
  googleAccountEmail: string | null;
  /** Giờ làm việc cho Khối giờ (10#6-C, LOG #053): phút trong ngày từ/đến + tô mờ ngoài giờ */
  workStartMin: number;
  workEndMin: number;
  dimOutsideWork: boolean;
  /** Pomodoro (10#6-D, LOG #054): phút phiên làm/nghỉ + tự tạo sự kiện "Tập trung" khi hoàn tất phiên */
  pomodoroWorkMin: number;
  pomodoroBreakMin: number;
  pomodoroAutoEvent: boolean;
  /** Dashboard Command Center (Phase C, LOG #056): id các khối Trang chủ bị ẩn */
  dashboardHidden: string[];
  /** Firebase web config (JSON ND dán từ console) — Phase 5.1 LOG #037 */
  firebaseConfig: string | null;
  /** Tự động sao lưu đám mây sau thay đổi (mặc định bật) */
  cloudAutoBackup: boolean;
  updatedAt: string;
}

export interface CalendarSource {
  id: string;
  type: CalendarType;
  /** googleCalendarId nếu type='google' */
  externalId: string | null;
  name: string;
  color: string;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface GoogleAccount {
  id: string;
  email: string;
  displayName: string;
  connectedAt: string;
  /** Không bao giờ lưu access/refresh token trong DB (ADR-003). */
}

export interface CalendarEvent {
  id: string;
  calendarId: string;
  seriesId: string | null;
  title: string;
  /** ISO 8601 local time (không UTC cho all-day để tránh lệch ngày — §14.1) */
  start: string;
  end: string;
  allDay: boolean;
  timezone: string;
  recurrenceRule: string | null;
  lunarRuleId: string | null;
  categoryId: string | null;
  color: string | null;
  location: string | null;
  notes: string | null;
  reminders: number[];
  source: EventSource;
  syncStatus: SyncStatus;
  dirty: boolean;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SeriesRuleType = 'solar' | 'lunar';

export interface EventSeries {
  id: string;
  title: string;
  ruleType: SeriesRuleType;
  /** Quy tắc gốc (RRULE cho solar; JSON lunar rule cho lunar) */
  rule: string;
  ruleVersion: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EventOccurrence {
  id: string;
  seriesId: string;
  /** Lần xuất hiện cụ thể (ngày dương) */
  date: string;
  eventId: string | null;
  /** Khóa nhận diện chống trùng khi sync Google (§9.6) */
  occurrenceKey: string;
  status: 'planned' | 'synced' | 'cancelled';
  ruleVersion: number;
}

export interface EventException {
  id: string;
  seriesId: string;
  occurrenceDate: string;
  type: 'cancelled' | 'modified';
  modifiedEventId: string | null;
  createdAt: string;
  /** RT sync đa thiết bị (Phase 7) — mutator luôn set khi ghi */
  updatedAt: string;
}

export interface LunarRule {
  id: string;
  seriesId: string;
  /** Ngày âm 1–30 */
  lunarDay: number;
  /** Tháng âm 1–12 */
  lunarMonth: number;
  /** true = tháng nhuận */
  isLeapMonth: boolean;
  leapMonthPolicy: 'regular_only' | 'leap_only' | 'both';
  /** Ngày 30 không tồn tại: 'last_day' | 'skip' (§9.5) */
  day30Policy: 'last_day' | 'skip';
  repeat: 'none' | 'yearly' | 'monthly' | 'everyNMonths';
  /** Chu kỳ N tháng âm (repeat='everyNMonths', LOG #039-4) */
  intervalMonths?: number;
  /** Mốc pha chu kỳ (tháng âm bắt đầu) */
  anchorLunarMonth?: number;
  /** Mốc pha chu kỳ (năm âm bắt đầu) */
  anchorLunarYear?: number | null;
  createdAt: string;
}

export interface ReminderRule {
  id: string;
  eventId: string | null;
  seriesId: string | null;
  /** Phút trước sự kiện: 0 = đúng giờ, 5, 15, 60, 1440… */
  offsetMinutes: number;
  createdAt: string;
}

export type ReminderState =
  | 'pending'
  | 'fired'
  | 'dismissed'
  | 'snoozed'
  | 'completed';

export interface ReminderJob {
  id: string;
  eventId: string;
  ruleId: string;
  fireAt: string;
  state: ReminderState;
  snoozedUntil: string | null;
  firedAt: string | null;
}

export interface NotificationHistory {
  id: string;
  reminderJobId: string | null;
  eventId: string | null;
  channel: 'in_app' | 'browser' | 'google';
  firedAt: string;
  seen: boolean;
}

export interface EventCategory {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
  system: boolean;
  /** LOG #045 (9A): dùng cho RT last-write-wins khi đồng bộ danh mục. */
  updatedAt?: string;
}

/** 8.9 Mẫu sự kiện tự tạo (Phase 8, LOG #041 duyệt) — khởi tạo nhanh từ mẫu. */
export interface EventTemplate {
  id: string;
  title: string;
  allDay: boolean;
  /** HH:mm — dùng khi !allDay */
  startTime: string;
  endTime: string;
  reminders: number[];
  color: string | null;
  categoryId: string | null;
  location: string | null;
  notes: string | null;
  sortOrder: number;
  createdAt: string;
}

/** 8.10 Lịch sử thao tác + hoàn tác (Phase 8, LOG #041 duyệt). */
export type ActivityUndo =
  | { type: 'restore_records'; table: 'events' | 'tasks'; records: unknown[]; seriesId?: string | null }
  | { type: 'soft_delete_events'; eventIds: string[] }
  | { type: 'delete_exception'; exceptionId: string; replacementId: string }
  | { type: 'delete_created'; eventIds: string[] };

export interface ActivityEntry {
  id: string;
  kind: 'event' | 'task' | 'ics' | 'template';
  action: 'create' | 'update' | 'delete' | 'split' | 'duplicate' | 'import';
  label: string;
  undo: ActivityUndo | null;
  createdAt: string;
  undoneAt: string | null;
}

export interface GoogleSyncState {
  /** googleCalendarId */
  calendarId: string;
  accountId: string;
  /** Chỉ lưu nextSyncToken sau khi xử lý đầy đủ dữ liệu (§7.3) */
  nextSyncToken: string | null;
  lastFullSyncAt: string | null;
  lastIncrementalSyncAt: string | null;
}

export type SyncOp = 'create' | 'update' | 'delete';

export interface SyncQueueItem {
  seq?: number;
  op: SyncOp;
  entityType: 'event' | 'task';
  entityId: string;
  payload: unknown;
  attempts: number;
  lastError: string | null;
  createdAt: string;
}

export interface SyncConflict {
  id: string;
  localEventId: string;
  googleCalendarId: string;
  googleEventId: string;
  localSnapshot: unknown;
  googleSnapshot: unknown;
  state: 'open' | 'resolved_keep_local' | 'resolved_keep_remote' | 'resolved_keep_both';
  createdAt: string;
  resolvedAt: string | null;
}

export interface EventExternalMapping {
  id: string;
  localEventId: string;
  googleCalendarId: string;
  googleEventId: string;
  etag: string | null;
  /** metadata chống trùng sự kiện âm lịch (§9.6) */
  appId: string;
  localSeriesId: string | null;
  lunarOccurrenceKey: string | null;
  ruleVersion: number | null;
  lastSyncedAt: string;
}

export interface BackupHistory {
  id: string;
  createdAt: string;
  /** 'manual' | 'pre-migration' | 'pre-import' */
  reason: 'manual' | 'pre-migration' | 'pre-import' | 'cloud-auto' | 'cloud-manual' | 'pre-cloud-restore';
  schemaVersion: number;
  sizeBytes: number;
  /** JSON string của bản backup đầy đủ */
  payload: string;
}

export interface Task {
  id: string;
  title: string;
  notes: string | null;
  dueAt: string | null;
  /** âm lịch nếu cần nhắc theo ngày âm */
  lunarDue: { day: number; month: number; isLeap: boolean } | null;
  priority: 'low' | 'medium' | 'high';
  categoryId: string | null;
  done: boolean;
  completedAt: string | null;
  reminderAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Google Tasks (8.1, KI-012): id bản ghi bên Google + thời điểm bản Google cập nhật lần cuối */
  googleTaskId?: string | null;
  googleUpdatedAt?: string | null;
}

/**
 * Phase D — Notebook (LOG #057, v1.8.0): Sổ ghi chép + ghi chú.
 * 2 cấp: Notebook (sổ) → Note (ghi chú). Text thuần markdown-lite,
 * không binary vào DB/backup (§6.8 — attachment MVP local-only).
 */
export interface Notebook {
  id: string;
  title: string;
  emoji: string | null;
  sortOrder: number;
  /** Sổ mặc định (id cố định) — không xóa/đổi id. */
  system: boolean;
  /** Xóa mềm — RT lan qua put; hiển thị lọc deleted=false. */
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NoteState = 'active' | 'archived' | 'trashed';

export interface Note {
  id: string;
  /** Sổ chứa — luôn có giá trị (mặc định DEFAULT_NOTEBOOK_ID). */
  notebookId: string;
  /** Rỗng → hiển thị dòng đầu của body (titleOfNote). */
  title: string;
  /** Markdown-lite (heading/bold/italic/list/checklist/link). */
  body: string;
  /** Đã normalize lowercase, không '#'. */
  tags: string[];
  pinned: boolean;
  favorite: boolean;
  state: NoteState;
  /** Thời điểm chuyển vào thùng rác (dọn 30 ngày — phase sau). */
  trashedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Phase E — Sổ hạn giấy tờ (LOG #058, v1.9.0): hồ sơ hạn + bảo dưỡng phương tiện.
 * §7 đặc tả: hồ sơ là nguồn dữ liệu gốc — Calendar/Tasks chỉ tham chiếu
 * (eventLink/taskLink chống trùng). Mã nhận diện tùy chọn, hiển thị CHE.
 * Không binary vào DB/backup (attachment MVP sau — local-only).
 */
export type DocGroup = 'personal' | 'vehicle' | 'contract';

/** Trạng thái hồ sơ tự tính (§7.5). */
export type DocStatus =
  | 'active'
  | 'expiring'
  | 'due'
  | 'expired'
  | 'renewing'
  | 'renewed'
  | 'archived';

/** Mốc nhắc hồ sơ — preset 90/30/7/1/0(đến hạn), tắt/bật từng mốc. */
export interface DocReminder {
  /** Số ngày trước hạn; 0 = đúng ngày đến hạn. */
  daysBefore: number;
  enabled: boolean;
}

/** Thông tin phương tiện gắn hồ sơ nhóm vehicle (§7.7). */
export interface VehicleExt {
  /** Biển số tùy chọn. */
  plate: string;
  /** Loại xe (ô tô/xe máy/…). */
  vehicleType: string;
  /** Ngày bắt đầu sử dụng. */
  inUseSince: string | null;
  /** Số km hiện tại — ND cập nhật tay (không OBD — trung thực). */
  currentKm: number;
  /** Ngày bảo dưỡng kế tiếp. */
  nextMaintenanceAt: string | null;
  /** Km bảo dưỡng kế tiếp. */
  nextMaintenanceKm: number | null;
  /** Nhắc theo: ngày / km / điều kiện nào đến trước. */
  maintenanceMode: 'date' | 'km' | 'either';
  /** Chu kỳ gợi ý: số ngày giữa 2 lần bảo dưỡng. */
  intervalDays: number | null;
  /** Chu kỳ gợi ý: số km giữa 2 lần. */
  intervalKm: number | null;
}

export interface DocProfile {
  id: string;
  title: string;
  /** Nhóm A cá nhân / B phương tiện / C hợp đồng-dịch vụ. */
  group: DocGroup;
  /** Loại hồ sơ — string tự tạo (Hộ chiếu/Đăng kiểm/Bảo hiểm/…). */
  typeName: string;
  owner: string;
  issuer: string;
  /** Ngày cấp (ISO date). */
  issuedAt: string | null;
  /** Ngày hết hạn (ISO date) — null = không theo dõi hạn. */
  expiresAt: string | null;
  /** Ngày bắt đầu theo dõi. */
  trackedFrom: string | null;
  /** Mã nhận diện (số hộ chiếu/CCCD…) — UI luôn che. */
  identityValue: string | null;
  notes: string;
  /** Mốc nhắc độc lập — nhúng JSON, sync theo bản ghi (§7.4). */
  reminders: DocReminder[];
  /** Đang gia hạn (trạng thái thủ công — ND tự bật khi đi làm thủ tục). */
  renewing: boolean;
  /** Đã lưu trữ. */
  archived: boolean;
  /** Hồ sơ phương tiện (group='vehicle') — null với nhóm khác. */
  vehicle: VehicleExt | null;
  /** Liên kết tham chiếu — hồ sơ là nguồn gốc, chống trùng (§7.9). */
  eventLink: string | null;
  taskLink: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Lịch sử gia hạn (§7.6) — chu kỳ cũ → mới, không xóa hồ sơ cũ. */
export interface RenewalRecord {
  id: string;
  docId: string;
  oldExpiry: string | null;
  newExpiry: string;
  renewedAt: string;
  cost: number | null;
  notes: string;
  createdAt: string;
}

/** Lần bảo dưỡng thực hiện (§7.7). */
export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  type: string;
  date: string;
  odometer: number | null;
  cost: number | null;
  vendor: string;
  notes: string;
  createdAt: string;
}

/**
 * Phase H — Life Timeline (LOG #062, v2.2.0; đặc tả Nang_cap_Prompt.md §IX):
 * dấu mốc cá nhân (sinh/kết hôn/sinh con/bắt đầu công việc/thành tựu/kỷ niệm).
 * Âm lịch TÁI DỤNG Lunar Engine (§IX "Không viết thuật toán lịch âm riêng").
 * KHÔNG biến Timeline thành bản sao Agenda — đây là dải thời gian theo NĂM.
 */
export type MilestoneKind = 'birth' | 'wedding' | 'child' | 'career' | 'achievement' | 'memory' | 'other';

export interface Milestone {
  id: string;
  title: string;
  kind: MilestoneKind;
  /** ISO ngày dương của mốc (năm đầu — với lunar là lần đầu ghi nhận). */
  dateISO: string;
  /** 'solar' = lặp theo ngày dương; 'lunar' = lặp theo ngày âm (Lunar Engine). */
  calendarKind: 'solar' | 'lunar';
  /** chỉ dùng khi calendarKind='lunar'. */
  lunarDay: number | null;
  lunarMonth: number | null;
  lunarLeap: boolean;
  /** true = kỷ niệm lặp hàng năm; false = mốc một lần (timeline hiển thị gốc). */
  yearly: boolean;
  icon: string;
  /** ảnh tùy chọn (dataURL jpeg nhỏ ≤160px) — optional. */
  photo: string | null;
  notes: string;
  /** nhắc trước N ngày (Dashboard "Kỷ niệm sắp đến"); 0 = tắt. */
  remindDaysBefore: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}


export interface AppMetadata {
  key: string;
  value: unknown;
}

export const APP_METADATA_KEYS = {
  schemaVersion: 'schemaVersion',
} as const;
