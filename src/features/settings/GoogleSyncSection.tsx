/**
 * Nhóm Google trong Cài đặt (P4-09, §VIII + §XV).
 * - Client ID do ND tự tạo và dán vào (không hardcode, không client secret).
 * - Kết nối/Ngắt kết nối/Thu hồi token, chọn lịch đồng bộ, đồng bộ ngay.
 * - Xung đột: liệt kê + 3 lựa chọn (keep_local/keep_remote/keep_both) §7.5.
 * - Ghi chú trung thực D-08: sự kiện Google nhắc qua Google app.
 */

import { useCallback, useEffect, useState } from 'react';
import { useI18n, type TranslationKey, type Language } from '../../i18n';
import { db } from '../../db/db';
import type { CalendarSource, SyncConflict } from '../../db/types';
import { isGoogleConfigured } from '../google/gis';
import {
  connectFlow,
  disconnectFlow,
  getStoredClientId,
  openConflicts,
  resolveConflict,
  saveClientId,
  syncNowInteractive,
} from '../sync/syncBridge';

type GoogleMessage = { kind: 'ok' | 'err'; key: TranslationKey; detail?: string } | null;

function fmtTime(iso: string | null, locale: Language): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US');
}

export function GoogleSyncSection(): React.JSX.Element {
  const { t, language } = useI18n();
  const [clientId, setClientId] = useState('');
  const [clientIdSaved, setClientIdSaved] = useState(false);
  const [connected, setConnected] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<GoogleMessage>(null);
  const [calendars, setCalendars] = useState<CalendarSource[]>([]);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const refresh = useCallback(async (): Promise<void> => {
    const stored = await getStoredClientId();
    const sources = (await db.calendarSources.where('type').equals('google').toArray()).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    const states = await db.googleSyncStates.toArray();
    const times = states
      .flatMap((s) => [s.lastFullSyncAt, s.lastIncrementalSyncAt])
      .filter((x): x is string => Boolean(x))
      .sort();
    setClientId(stored ?? '');
    setCalendars(sources);
    setConnected(sources.some((s) => s.visible));
    // LOG #043: "Đã kết nối" phải kèm đủ Client ID — sources là dữ liệu
    // device-local, không phản ánh việc Client ID có thể bị mất/mсутств.
    setConfigured(isGoogleConfigured(stored));
    setLastSync(times[times.length - 1] ?? null);
    setConflicts(await openConflicts());
  }, []);

  useEffect(() => {
    void (async () => {
      await refresh();
    })();
  }, [refresh]);

  const handleSaveClientId = async (): Promise<void> => {
    await saveClientId(clientId);
    setClientIdSaved(true);
    setTimeout(() => setClientIdSaved(false), 2000);
  };

  const handleConnect = async (): Promise<void> => {
    setBusy(true);
    setMsg(null);
    const res = await connectFlow();
    setBusy(false);
    if (res.ok) {
      setMsg({ kind: 'ok', key: 'settings.googleConnected' });
    } else {
      setMsg({
        kind: 'err',
        key: res.error === 'missing_client_id' ? 'settings.googleNotConfigured' : 'settings.googleAuthFailed',
        detail: res.error !== 'missing_client_id' ? res.error : undefined,
      });
    }
    await refresh();
  };

  const handleSyncNow = async (): Promise<void> => {
    setBusy(true);
    setMsg(null);
    const res = await syncNowInteractive();
    setBusy(false);
    if (res === 'auth') {
      setMsg({ kind: 'err', key: 'settings.googleAuthFailed' });
    } else if (typeof res === 'object' && 'error' in res) {
      setMsg({ kind: 'err', key: 'settings.googleAuthFailed', detail: res.error });
    } else {
      setMsg({ kind: 'ok', key: 'settings.syncDone' });
    }
    await refresh();
  };

  const handleDisconnect = async (): Promise<void> => {
    setBusy(true);
    await disconnectFlow();
    setBusy(false);
    setMsg({ kind: 'ok', key: 'settings.googleDisconnected' });
    await refresh();
  };

  const toggleCalendar = async (id: string, visible: boolean): Promise<void> => {
    await db.calendarSources.update(id, { visible });
    await refresh();
  };

  const handleResolve = async (conflictId: string, choice: 'keep_local' | 'keep_remote' | 'keep_both'): Promise<void> => {
    const cachedToken = (await import('../google/gis')).getCachedToken();
    await resolveConflict(conflictId, choice, cachedToken);
    await refresh();
  };

  return (
    <div className="card settings-card google-sync">
      <button
        type="button"
        className="settings-row as-button google-advanced-toggle"
        aria-expanded={showAdvanced}
        onClick={() => setShowAdvanced((s) => !s)}
      >
        <span className="row-label">
          {t('settings.googleAdvanced')}
          <small>{t('settings.googleAdvancedHint')}</small>
        </span>
        <span className="google-advanced-chev" aria-hidden="true">{showAdvanced ? '▾' : '▸'}</span>
      </button>

      {showAdvanced && (
        <>
          <div className="settings-row">
            <span className="row-label">
              {t('settings.googleClientId')}
              <small>{t('settings.googleClientIdHint')}</small>
            </span>
          </div>
          <div className="settings-row google-clientid-row">
            <input
              type="password"
              className="input"
              value={clientId}
              placeholder={t('settings.googleClientIdPlaceholder')}
              onChange={(e) => setClientId(e.target.value)}
              aria-label={t('settings.googleClientId')}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="btn secondary" onClick={() => void handleSaveClientId()}>
              {clientIdSaved ? t('settings.googleClientIdSaved') : t('settings.googleClientIdSave')}
            </button>
          </div>
        </>
      )}

      <div className="settings-row">
        <span className="row-label">
          {t('settings.googleStatus')}
          <small>
            {lastSync
              ? `${t('settings.googleLastSync')}: ${fmtTime(lastSync, language)}`
              : t('settings.googleNever')}
          </small>
        </span>
        <span className={`pill ${connected && configured ? 'on' : 'off'}`}>
          {connected && configured
            ? t('settings.googleConnected')
            : connected && !configured
              ? t('settings.googleMissingId')
              : t('settings.googleNotConnected')}
        </span>
      </div>

      {calendars.length > 0 && (
        <>
          <div className="settings-row">
            <span>{t('settings.googleCalendars')}</span>
          </div>
          {calendars.map((cal) => (
            <div className="settings-row google-cal-row" key={cal.id}>
              <span className="google-cal-name">
                <span className="google-cal-dot" style={{ backgroundColor: cal.color }} aria-hidden="true" />
                {cal.name}
              </span>
              <button
                type="button"
                className="toggle"
                role="switch"
                aria-checked={cal.visible}
                aria-label={cal.name}
                onClick={() => void toggleCalendar(cal.id, !cal.visible)}
              />
            </div>
          ))}
        </>
      )}

      <div className="settings-row google-actions">
        {!connected ? (
          <button type="button" className="btn primary" disabled={busy} onClick={() => void handleConnect()}>
            {busy ? t('settings.googleSyncing') : t('settings.googleConnect')}
          </button>
        ) : (
          <>
            <button type="button" className="btn primary" disabled={busy} onClick={() => void handleSyncNow()}>
              {busy ? t('settings.googleSyncing') : t('settings.googleSyncNow')}
            </button>
            <button type="button" className="btn danger" disabled={busy} onClick={() => void handleDisconnect()}>
              {t('settings.googleDisconnect')}
            </button>
          </>
        )}
      </div>

      {connected && !configured && (
        <p className="form-error" role="alert">
          {t('settings.googleMissingIdHint')}
        </p>
      )}

      {msg && (
        <p className={`form-error ${msg.kind === 'ok' ? 'ok' : ''}`} role="status">
          {t(msg.key)}
          {msg.detail ? ` — ${msg.detail}` : ''}
        </p>
      )}

      {conflicts.length > 0 && (
        <>
          <div className="settings-row">
            <span>
              {t('settings.conflicts')}
              <small>{t('settings.conflictsHint')}</small>
            </span>
          </div>
          {conflicts.map((c) => (
            <div className="settings-row google-conflict-row" key={c.id}>
              <span className="google-conflict-title">{t('settings.conflictItem')}</span>
              <span className="google-conflict-actions">
                <button type="button" className="btn secondary" onClick={() => void handleResolve(c.id, 'keep_local')}>
                  {t('settings.conflictKeepLocal')}
                </button>
                <button type="button" className="btn secondary" onClick={() => void handleResolve(c.id, 'keep_remote')}>
                  {t('settings.conflictKeepRemote')}
                </button>
                <button type="button" className="btn secondary" onClick={() => void handleResolve(c.id, 'keep_both')}>
                  {t('settings.conflictKeepBoth')}
                </button>
              </span>
            </div>
          ))}
        </>
      )}

      <p className="page-sub google-note">{t('settings.googleNote')}</p>
    </div>
  );
}
