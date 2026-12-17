import { useRef, useState, useEffect } from 'react';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from './SettingsContext';
import { normalizeWorkRange, hhmmToMin, minToHHmm } from '../calendar/workHours';
import {
  PRIMARY_COLOR_OPTIONS,
  PRIMARY_COLOR_SWATCH,
  type PrimaryColorOption,
} from './types';
import {
  createBackup,
  restoreBackup,
  validateBackupFile,
  BackupValidationError,
  type BackupFile,
} from '../../db/backup';
import { GoogleSyncSection } from './GoogleSyncSection';
import { CloudBackupSection } from './CloudBackupSection';
import { CategoriesSection } from './CategoriesSection';
import { getEventsBetween, createEventsBulk, onEventsChanged } from '../events/eventService';
import { buildIcs, parseIcsEvents, veventToEventInput } from '../ics/ics';
import { parseCsvEvents } from '../ics/csvImport';
import { listRecentActivity, performUndo, deleteActivityEntry, clearActivityLog } from '../activity/activityLog';
import { db } from '../../db/db';
import { scanDoctor, type DoctorReport } from '../doctor/dataDoctor';
import { deleteEvent } from '../events/eventService';
import type { ActivityEntry } from '../../db/types';

type Toast = { kind: 'ok' | 'err'; text: string } | null;

function Seg<T extends string>({
  value,
  options,
  onChange,
  labels,
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  labels: Record<T, string>;
}): React.JSX.Element {
  return (
    <div className="seg" role="radiogroup">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          role="radio"
          aria-checked={value === opt}
          className={`seg-item${value === opt ? ' active' : ''}`}
          onClick={() => onChange(opt)}
        >
          {labels[opt]}
        </button>
      ))}
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}): React.JSX.Element {
  return (
    <div className="settings-row">
      <span>{label}</span>
      <button
        type="button"
        className="toggle"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      />
    </div>
  );
}

export function SettingsPage(): React.JSX.Element {
  const { t } = useI18n();
  const { settings, updateSettings } = useSettings();

  const [toast, setToast] = useState<Toast>(null);
  // Phase C (LOG #056): toast tự ẩn sau 4s — Settings là tab pager (luôn mount),
  // toast treo vĩnh viễn sẽ che thao tác ở trang khác sau khi pager vuốt lại.
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  // Phase C (LOG #056) §4.6: Cơ bản | Nâng cao — mặc định Cơ bản
  const [secTab, setSecTab] = useState<'basic' | 'advanced'>('basic');
  const [pendingRestore, setPendingRestore] = useState<BackupFile | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [notifState, setNotifState] = useState<'default' | 'granted' | 'denied' | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const icsInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const handleEnableNotifications = async (): Promise<void> => {
    if (typeof Notification === 'undefined') {
      setNotifState('unsupported');
      return;
    }
    const result = await Notification.requestPermission();
    setNotifState(result);
  };

  const handleBackup = async (): Promise<void> => {
    try {
      const json = await createBackup(undefined, { reason: 'manual' });
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
      a.href = url;
      a.download = `lich-viet-pro-backup-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setToast({ kind: 'ok', text: t('backup.downloaded') });
    } catch {
      setToast({ kind: 'err', text: t('backup.downloadFailed') });
    }
  };

  const handleFileChosen = async (
    ev: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const validated = await validateBackupFile(text);
      setPendingRestore(validated);
    } catch (err) {
      const reason =
        err instanceof BackupValidationError ? err.message : t('common.error');
      setToast({ kind: 'err', text: t('backup.restoreFailed', { reason }) });
    }
  };

  /** 8.3 Xuất .ics: mọi sự kiện (kể cả lần lặp đã bung) ±cửa sổ rộng. */
  const handleIcsExport = async (): Promise<void> => {
    try {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth() - 6, 1);
      const to = new Date(now.getFullYear(), now.getMonth() + 18, 0);
      const disp = await getEventsBetween(from, to);
      const ics = buildIcs(
        disp.map((d) => ({
          title: d.title,
          startDate: d.start.slice(0, 10),
          startTime: d.allDay ? '09:00' : d.start.slice(11, 16),
          endDate: d.end.slice(0, 10),
          endTime: d.allDay ? '09:00' : d.end.slice(11, 16),
          allDay: d.allDay,
          location: d.location,
          notes: d.notes,
        })),
      );
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `lich-viet-${stamp}.ics`;
      a.click();
      URL.revokeObjectURL(url);
      setToast({ kind: 'ok', text: t('ics.exported', { count: disp.length }) });
    } catch {
      setToast({ kind: 'err', text: t('ics.exportFailed') });
    }
  };

  /** 8.3 Nhập .ics: parse VEVENT → tạo hàng loạt 1 lần (bulkPut — nhanh với file lớn). */
  const handleIcsChosen = async (ev: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const vevents = parseIcsEvents(text);
      if (vevents.length === 0) {
        setToast({ kind: 'err', text: t('ics.noEvents') });
        return;
      }
      const count = await createEventsBulk(vevents.map(veventToEventInput));
      setToast({ kind: 'ok', text: t('ics.imported', { count }) });
    } catch {
      setToast({ kind: 'err', text: t('ics.importFailed') });
    }
  };

  /** 8.11 Nhập .csv: Google Calendar export hoặc mẫu app → tạo hàng loạt. */
  const handleCsvChosen = async (ev: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = parseCsvEvents(text);
      if (!res.headerOk || res.events.length === 0) {
        setToast({ kind: 'err', text: t('csv.failed', { msg: res.errors[0] ?? t('csv.empty') }) });
        return;
      }
      const count = await createEventsBulk(res.events);
      setToast({
        kind: res.errors.length > 0 ? 'err' : 'ok',
        text: res.errors.length > 0
          ? t('csv.importedWithErrors', { count, errors: res.errors.length })
          : t('ics.imported', { count }),
      });
    } catch {
      setToast({ kind: 'err', text: t('csv.failed', { msg: t('common.error') }) });
    }
  };

  const doRestore = async (): Promise<void> => {
    if (!pendingRestore) return;
    setRestoring(true);
    try {
      const count = await restoreBackup(pendingRestore);
      setPendingRestore(null);
      setToast({ kind: 'ok', text: t('backup.restored', { count }) });
      // reload settings từ DB sau restore
      window.location.reload();
    } catch (err) {
      const reason =
        err instanceof Error ? err.message : t('common.error');
      setToast({ kind: 'err', text: t('backup.restoreFailed', { reason }) });
    } finally {
      setRestoring(false);
    }
  };

  const fileRecordCount = pendingRestore
    ? Object.values(pendingRestore.data).reduce((sum, rows) => sum + rows.length, 0)
    : 0;

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div className="page-title">{t('settings.title')}</div>
        </div>
      </header>

      {/* Phase C (LOG #056) §4.6: Cơ bản | Nâng cao */}
      <div className="seg set-tabs" role="radiogroup" data-testid="settings-tabs">
        <button
          type="button"
          className={`seg-item${secTab === 'basic' ? ' active' : ''}`}
          data-testid="set-basic"
          onClick={() => setSecTab('basic')}
        >
          {t('settings.tabBasic')}
        </button>
        <button
          type="button"
          className={`seg-item${secTab === 'advanced' ? ' active' : ''}`}
          data-testid="set-adv"
          onClick={() => setSecTab('advanced')}
        >
          {t('settings.tabAdvanced')}
        </button>
      </div>

      {secTab === 'basic' && (
      <>
      <div className="section-label">{t('settings.group.general')}</div>
      <div className="card settings-card">
        <div className="settings-row">
          <span>{t('settings.language')}</span>
          <Seg
            value={settings.language}
            options={['vi', 'en'] as const}
            labels={{ vi: t('settings.language.vi'), en: t('settings.language.en') }}
            onChange={(v) => void updateSettings({ language: v })}
          />
        </div>
        <div className="settings-row">
          <span>{t('settings.theme')}</span>
          <Seg
            value={settings.theme}
            options={['light', 'dark', 'system'] as const}
            labels={{
              light: t('settings.theme.light'),
              dark: t('settings.theme.dark'),
              system: t('settings.theme.system'),
            }}
            onChange={(v) => void updateSettings({ theme: v })}
          />
        </div>
        <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <span style={{ marginBottom: '0.5rem' }}>{t('settings.primaryColor')}</span>
          <div className="swatches">
            {PRIMARY_COLOR_OPTIONS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch${settings.primaryColor === c ? ' selected' : ''}`}
                style={{ background: PRIMARY_COLOR_SWATCH[c] }}
                aria-label={c}
                aria-pressed={settings.primaryColor === c}
                onClick={() => void updateSettings({ primaryColor: c as PrimaryColorOption })}
              />
            ))}
          </div>
        </div>
        <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <span style={{ marginBottom: '0.5rem' }}>{t('settings.fontSize')}</span>
          <Seg
            value={settings.fontSize}
            options={['small', 'medium', 'large', 'xlarge', 'huge'] as const}
            labels={{
              small: t('settings.fontSize.small'),
              medium: t('settings.fontSize.medium'),
              large: t('settings.fontSize.large'),
              xlarge: t('settings.fontSize.xlarge'),
              huge: t('settings.fontSize.huge'),
            }}
            onChange={(v) => void updateSettings({ fontSize: v })}
          />
        </div>
        <div className="settings-row">
          <span>{t('settings.weekStart')}</span>
          <Seg
            value={settings.weekStart}
            options={['monday', 'sunday'] as const}
            labels={{
              monday: t('settings.weekStart.monday'),
              sunday: t('settings.weekStart.sunday'),
            }}
            onChange={(v) => void updateSettings({ weekStart: v })}
          />
        </div>
        <div className="settings-row">
          <span>{t('settings.timeFormat')}</span>
          <Seg
            value={settings.timeFormat}
            options={['24h', '12h'] as const}
            labels={{ '24h': t('settings.timeFormat.24h'), '12h': t('settings.timeFormat.12h') }}
            onChange={(v) => void updateSettings({ timeFormat: v })}
          />
        </div>
        <div className="settings-row">
          <span>
            {t('settings.timezone')}
            <small>{t('settings.timezoneNote')}</small>
          </span>
          <span className="settings-value">{settings.timezone}</span>
        </div>
      </div>

      {/* 10#6-C (LOG #053): giờ làm việc — Khối giờ tô mờ ngoài khoảng này */}
      <div className="section-label">{t('settings.group.workHours')}</div>
      <div className="card settings-card" data-testid="work-hours-card">
        <div className="settings-row">
          <span>{t('settings.workHours')}</span>
          <span className="work-times">
            <input
              type="time"
              className="input"
              aria-label={t('settings.workStart')}
              data-testid="work-start"
              value={minToHHmm(settings.workStartMin)}
              onChange={(e) => {
                const r = normalizeWorkRange(hhmmToMin(e.target.value), settings.workEndMin);
                void updateSettings({ workStartMin: r.start, workEndMin: r.end });
              }}
            />
            <span>–</span>
            <input
              type="time"
              className="input"
              aria-label={t('settings.workEnd')}
              data-testid="work-end"
              value={minToHHmm(settings.workEndMin)}
              onChange={(e) => {
                const r = normalizeWorkRange(settings.workStartMin, hhmmToMin(e.target.value));
                void updateSettings({ workStartMin: r.start, workEndMin: r.end });
              }}
            />
          </span>
        </div>
        <ToggleRow
          label={t('settings.dimOutsideWork')}
          checked={settings.dimOutsideWork}
          onChange={(v) => void updateSettings({ dimOutsideWork: v })}
        />
      </div>

      <div className="section-label">{t('settings.group.categories')}</div>
      <CategoriesSection />

      <div className="section-label">{t('settings.group.lunar')}</div>
      <div className="card settings-card">
        <ToggleRow
          label={t('settings.showLunar')}
          checked={settings.showLunar}
          onChange={(v) => void updateSettings({ showLunar: v })}
        />
        <ToggleRow
          label={t('settings.showCanChi')}
          checked={settings.showCanChi}
          onChange={(v) => void updateSettings({ showCanChi: v })}
        />
        <ToggleRow
          label={t('settings.showTietKhi')}
          checked={settings.showTietKhi}
          onChange={(v) => void updateSettings({ showTietKhi: v })}
        />
        <ToggleRow
          label={t('settings.showHolidays')}
          checked={settings.showHolidays}
          onChange={(v) => void updateSettings({ showHolidays: v })}
        />
        <ToggleRow
          label={t('settings.showWeekNumbers')}
          checked={settings.showWeekNumbers}
          onChange={(v) => void updateSettings({ showWeekNumbers: v })}
        />
      </div>

      <div className="section-label">{t('settings.group.notifications')}</div>
      <div className="card settings-card">
        <div className="settings-row">
          <span>
            {t('settings.notificationsEnable')}
            <small>
              {notifState === 'granted'
                ? t('settings.notificationsGranted')
                : notifState === 'denied'
                  ? t('settings.notificationsDenied')
                  : t('settings.notificationsNote')}
            </small>
          </span>
          {notifState === 'granted' ? (
            <span className="pill on">{t('common.on')}</span>
          ) : (
            <button type="button" className="btn secondary" onClick={() => void handleEnableNotifications()}>
              {t('common.on')}
            </button>
          )}
        </div>
      </div>

      {/* Phase C (LOG #056) §4.2: tùy chỉnh khối Trang chủ */}
      <div className="section-label">{t('settings.group.home')}</div>
      <div className="card settings-card" data-testid="home-blocks">
        {        (
          [
            ['overview', 'settings.home.overview'],
            ['next', 'settings.home.next'],
            ['timeline', 'settings.home.timeline'],
            ['tasks', 'settings.home.tasks'],
            ['upcoming', 'settings.home.upcoming'],
            ['docs', 'settings.home.docs'],
            ['milestones', 'settings.home.milestones'],
            ['quick', 'settings.home.quick'],
            ['productivity', 'settings.home.productivity'],
            ['tietkhi', 'settings.home.tietkhi'],
          ] as Array<[string, TranslationKey]>
        ).map(([id, key]) => {
          const on = !(settings.dashboardHidden ?? []).includes(id);
          return (
            <ToggleRow
              key={id}
              label={t(key)}
              checked={on}
              onChange={(v) => {
                const cur = new Set(settings.dashboardHidden ?? []);
                if (v) cur.delete(id);
                else cur.add(id);
                void updateSettings({ dashboardHidden: [...cur] });
              }}
            />
          );
        })}
      </div>
      </>

      )}
      {secTab === 'advanced' && (
      <>

      <div className="section-label">{t('settings.group.google')}</div>
      <GoogleSyncSection />

      <div className="section-label">{t('settings.group.cloud')}</div>
      <CloudBackupSection />

      <div className="section-label">{t('settings.group.data')}</div>
      <div className="card settings-card">
        <div className="settings-row">
          <span>{t('settings.backupNow')}</span>
          <button type="button" className="btn secondary" onClick={() => void handleBackup()}>
            ↓ {t('settings.backupNow')}
          </button>
        </div>
        <div className="settings-row">
          <span>{t('settings.restore')}</span>
          <button
            type="button"
            className="btn secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            ⬆ {t('backup.chooseFile')}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(ev) => void handleFileChosen(ev)}
            aria-label={t('backup.selectFile')}
          />
        </div>
        <div className="settings-row">
          <span>{t('ics.exportTitle')}</span>
          <button type="button" className="btn secondary" onClick={() => void handleIcsExport()}>
            ↓ .ics
          </button>
        </div>
        <div className="settings-row">
          <span>{t('ics.importTitle')}</span>
          <button
            type="button"
            className="btn secondary"
            onClick={() => icsInputRef.current?.click()}
          >
            ⬆ .ics
          </button>
          <input
            ref={icsInputRef}
            type="file"
            accept="text/calendar,.ics"
            hidden
            onChange={(ev) => void handleIcsChosen(ev)}
            aria-label={t('ics.importTitle')}
          />
        </div>
        <div className="settings-row">
          <span>{t('csv.importTitle')}</span>
          <button
            type="button"
            className="btn secondary"
            onClick={() => csvInputRef.current?.click()}
          >
            ⬆ .csv
          </button>
          <input
            ref={csvInputRef}
            type="file"
            accept="text/csv,.csv"
            hidden
            onChange={(ev) => void handleCsvChosen(ev)}
            aria-label={t('csv.importTitle')}
          />
        </div>
        <div className="settings-row">
          <span className="page-sub">{t('settings.dataShortNote')}</span>
        </div>
      </div>

      {/* 10#6-D (LOG #054): Data Doctor — quét & dọn dữ liệu an toàn */}
      <DoctorSection onDone={(msg) => setToast({ kind: 'ok', text: msg })} />

      <ActivityLogSection onUndo={(label) => setToast({ kind: 'ok', text: t('activity.undone', { label }) })} />
      </>

      )}

      <div className="section-label">{t('settings.group.about')}</div>
      <div className="card settings-card">
        <div className="settings-row">
          <span>{t('about.version')}</span>
          <span className="settings-value">{__APP_VERSION__}</span>
        </div>
        <div className="settings-row">
          <span>{t('about.phase')}</span>
          <span className="settings-value">{t('about.phaseValue')}</span>
        </div>
        <div className="settings-row">
          <span>{t('about.offline')}</span>
          <span className="settings-value">{t('about.offlineValue')}</span>
        </div>
        <div className="settings-row">
          <span>{t('about.google')}</span>
          <span className="settings-value">{t('about.googleValue')}</span>
        </div>
      </div>

      {pendingRestore && (
        <div className="confirm-overlay">
          <div className="confirm-sheet" role="dialog" aria-modal="true">
            <h3>{t('backup.confirmTitle')}</h3>
            <p>{t('backup.confirmBody')}</p>
            <pre>
              {t('backup.fileInfo', {
                time: pendingRestore.exportedAt,
                version: pendingRestore.schemaVersion,
                count: fileRecordCount,
              })}
            </pre>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={restoring}
                onClick={() => setPendingRestore(null)}
              >
                {t('backup.cancel')}
              </button>
              <button
                type="button"
                className="btn danger"
                disabled={restoring}
                onClick={() => void doRestore()}
              >
                {t('backup.confirmRestore')}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <div className="toast-text">
            {toast.kind === 'ok' ? '✅' : '⚠️'} {toast.text}
          </div>
          <button type="button" className="toast-close" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}
    </>
  );
}

/* ======================= 8.10 Hoạt động & hoàn tác ======================= */

const ACTION_LABELS: Record<ActivityEntry['action'], string> = {
  create: 'Tạo',
  update: 'Sửa',
  delete: 'Xóa',
  split: 'Tách',
  duplicate: 'Nhân bản',
  import: 'Nhập',
};

function ActivityLogSection({ onUndo }: { onUndo: (label: string) => void }): React.JSX.Element {
  const { t } = useI18n();
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = (): void => {
    void listRecentActivity(8).then(setEntries);
  };
  // AppShell pager giữ mọi trang mounted → nạp lại khi có mutation (log ghi sau notify)
  useEffect(() => {
    load();
    const off = onEventsChanged(() => {
      setTimeout(load, 800);
    });
    return off;
  }, []);

  const doUndo = async (entry: ActivityEntry): Promise<void> => {
    if (busyId) return;
    setBusyId(entry.id);
    try {
      const label = await performUndo(entry);
      if (label) onUndo(label);
      load();
    } finally {
      setBusyId(null);
    }
  };

  /** (LOG #066 yêu cầu ND) Xoá vĩnh viễn 1 entry khỏi lịch sử — không đụng dữ liệu thật. */
  const doDeleteOne = async (entry: ActivityEntry): Promise<void> => {
    if (busyId) return;
    setBusyId(entry.id);
    try {
      await deleteActivityEntry(entry.id);
      load();
    } finally {
      setBusyId(null);
    }
  };

  const doClearAll = async (): Promise<void> => {
    setClearing(true);
    try {
      await clearActivityLog();
      setConfirmClear(false);
      load();
    } finally {
      setClearing(false);
    }
  };

  if (entries.length === 0) return <></>;

  return (
    <>
      <div className="section-label activity-head">
        <span>{t('activity.title')}</span>
        <button
          type="button"
          className="btn secondary activity-clear"
          data-testid="activity-clear"
          onClick={() => setConfirmClear(true)}
        >
          {t('activity.deleteAll')}
        </button>
      </div>
      <div className="card settings-card">
        {entries.map((e) => (
          <div className="settings-row activity-row" key={e.id}>
            <span className={e.undoneAt ? 'activity-undone' : ''}>
              <b>{ACTION_LABELS[e.action]}</b> {e.label}
              {e.undoneAt ? ` · ${t('activity.undoneTag')}` : ''}
            </span>
            <span style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              {e.undo && !e.undoneAt && (
                <button type="button" className="btn secondary" disabled={busyId === e.id} onClick={() => void doUndo(e)}>
                  ↩ {t('activity.undo')}
                </button>
              )}
              <button
                type="button"
                className="btn secondary activity-del"
                aria-label={t('activity.delete')}
                title={t('activity.delete')}
                disabled={busyId === e.id}
                onClick={() => void doDeleteOne(e)}
              >
                🗑
              </button>
            </span>
          </div>
        ))}
      </div>

      {confirmClear && (
        <div className="confirm-overlay">
          <div className="confirm-sheet" role="dialog" aria-modal="true">
            <h3>{t('activity.clearConfirmTitle')}</h3>
            <p>{t('activity.clearConfirmBody')}</p>
            <div className="confirm-actions">
              <button type="button" className="btn secondary" disabled={clearing} onClick={() => setConfirmClear(false)}>
                {t('backup.cancel')}
              </button>
              <button type="button" className="btn danger" disabled={clearing} onClick={() => void doClearAll()}>
                {clearing ? t('activity.clearing') : t('activity.deleteAll')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** 10#6-D (LOG #054): Data Doctor — quét & dọn dữ liệu an toàn. */
function DoctorSection({ onDone }: { onDone: (msg: string) => void }): React.JSX.Element {
  const { t } = useI18n();
  const [scanning, setScanning] = useState(false);
  const [report, setReport] = useState<DoctorReport | null>(null);

  const scan = async (): Promise<void> => {
    setScanning(true);
    try {
      const [events, exceptions] = await Promise.all([db.events.toArray(), db.eventExceptions.toArray()]);
      setReport(scanDoctor(events, exceptions, new Date()));
    } finally {
      setScanning(false);
    }
  };

  const dupCount = report?.duplicates.reduce((n, g) => n + g.removeIds.length, 0) ?? 0;
  const orphanCount = report?.orphanExceptionIds.length ?? 0;
  const stuckCount = report?.stuckDirtyIds.length ?? 0;

  const fixDuplicates = async (): Promise<void> => {
    if (!report) return;
    for (const g of report.duplicates) {
      for (const id of g.removeIds) {
        await deleteEvent(id);
      }
    }
    onDone(t('doctor.fixed'));
    await scan();
  };

  const fixOrphans = async (): Promise<void> => {
    if (!report) return;
    await db.eventExceptions.bulkDelete(report.orphanExceptionIds);
    onDone(t('doctor.fixed'));
    await scan();
  };

  return (
    <div className="card settings-card" data-testid="doctor-card">
      <div className="settings-row">
        <span>
          {t('doctor.scan')}
          <small>{t('doctor.note')}</small>
        </span>
        <button type="button" className="btn secondary" data-testid="doctor-scan" onClick={() => void scan()} disabled={scanning}>
          {scanning ? t('doctor.scanning') : `🩺 ${t('doctor.scan')}`}
        </button>
      </div>
      {report && (
        <div className="doctor-report" data-testid="doctor-report">
          {dupCount === 0 && orphanCount === 0 && stuckCount === 0 && (
            <div className="settings-row"><span className="page-sub">✅ {t('doctor.clean')}</span></div>
          )}
          {dupCount > 0 && (
            <div className="settings-row" data-testid="doctor-duplicates">
              <span>
                {t('doctor.duplicates', { n: report.duplicates.length })}
                <small>{report.duplicates.slice(0, 3).map((g) => `${g.title} ×${g.removeIds.length + 1}`).join(' · ')}</small>
              </span>
              <button type="button" className="btn secondary" onClick={() => void fixDuplicates()}>
                {t('doctor.fixDuplicates', { n: dupCount })}
              </button>
            </div>
          )}
          {orphanCount > 0 && (
            <div className="settings-row" data-testid="doctor-orphans">
              <span>{t('doctor.orphans', { n: orphanCount })}</span>
              <button type="button" className="btn secondary" onClick={() => void fixOrphans()}>
                {t('doctor.fixOrphans', { n: orphanCount })}
              </button>
            </div>
          )}
          {stuckCount > 0 && (
            <div className="settings-row"><span className="page-sub">⏳ {t('doctor.stuck', { n: stuckCount })}</span></div>
          )}
        </div>
      )}
    </div>
  );
}
