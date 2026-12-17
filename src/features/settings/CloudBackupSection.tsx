/**
 * Nhóm "Sao lưu đám mây" trong Cài đặt (Phase 5.1–5.3, LOG #037).
 * - Config Firebase NỘI TẠI trong app (DEFAULT_FIREBASE_CONFIG) — ẩn khỏi UI
 *   (LOG #039-1: ND không cần dán JSON kỹ thuật nữa).
 * - Đăng nhập Google (popup) → backup ngay / tự động (toggle) / khôi phục máy mới.
 * - Khôi phục: confirm + tự tạo backup cục bộ 'pre-cloud-restore' trước khi ghi đè.
 */

import { useCallback, useEffect, useState } from 'react';
import { useI18n, type TranslationKey, type Language } from '../../i18n';
import { db } from '../../db/db';
import { getCloudAccount, signInCloud, signOutCloud, type CloudAccount } from '../cloud/cloudAuth';
import {
  listCloudBackups,
  restoreFromCloud,
  uploadBackup,
  deleteCloudBackup,
  AUTO_BACKUP_ID,
  type CloudBackupMeta,
} from '../cloud/cloudBackup';
import { pushNow, getRtStatus, startRtSync, subscribeRtStatus, type RtState } from '../realtime/rtSync';

type CloudMessage = { kind: 'ok' | 'err'; key: TranslationKey; detail?: string } | null;

/** Bản auto (ghi đè) nhận diện theo reason hoặc id cố định — bản cũ không reason là manual. */
function isAutoBackup(b: CloudBackupMeta): boolean {
  return b.reason === 'auto' || b.id === AUTO_BACKUP_ID;
}

function fmtTime(iso: string | null, locale: Language): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US');
}

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function CloudBackupSection(): React.JSX.Element {
  const { t, language } = useI18n();
  const [account, setAccount] = useState<CloudAccount | null>(null);
  const [auto, setAuto] = useState(true);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [backups, setBackups] = useState<CloudBackupMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<CloudMessage>(null);
  const [pendingRestore, setPendingRestore] = useState<CloudBackupMeta | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<CloudBackupMeta | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [rtState, setRtState] = useState<RtState>(getRtStatus().state);
  const [rtBusy, setRtBusy] = useState(false);

  useEffect(
    () =>
      subscribeRtStatus((s) => {
        setRtState(s.state);
      }),
    [],
  );

  const refresh = useCallback(async (): Promise<void> => {
    const s = await db.settings.get('app');
    setAuto(s?.cloudAutoBackup !== false);
    const acc = await getCloudAccount();
    setAccount(acc);
    const list = acc ? await listCloudBackups() : [];
    setBackups(list);
    setLastBackupAt(list[0]?.createdAt ?? null);
  }, []);

  useEffect(() => {
    void (async () => {
      await refresh();
    })();
  }, [refresh]);

  const handleSignIn = async (): Promise<void> => {
    setBusy(true);
    setMsg(null);
    const res = await signInCloud();
    setBusy(false);
    if (res.ok) {
      setMsg({ kind: 'ok', key: 'settings.cloudSignedIn' });
      void startRtSync(); // Phase 7: bật sync đa thiết bị ngay sau đăng nhập
    } else {
      setMsg({ kind: 'err', key: 'settings.cloudSignInFailed', detail: res.error });
    }
    await refresh();
  };

  const handleSignOut = async (): Promise<void> => {
    setBusy(true);
    await signOutCloud();
    setBusy(false);
    setMsg({ kind: 'ok', key: 'settings.cloudSignedOut' });
    await refresh();
  };

  const handleBackupNow = async (): Promise<void> => {
    setBusy(true);
    setMsg(null);
    const res = await uploadBackup('cloud-manual');
    setBusy(false);
    if (res.ok) {
      setMsg({ kind: 'ok', key: res.skipped ? 'settings.cloudBackupSkipped' : 'settings.cloudBackupDone' });
    } else {
      setMsg({ kind: 'err', key: 'settings.cloudBackupFailed', detail: res.error });
    }
    await refresh();
  };

  const toggleAuto = async (): Promise<void> => {
    const next = !auto;
    setAuto(next);
    const s = await db.settings.get('app');
    if (s) {
      await db.settings.update('app', {
        cloudAutoBackup: next,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const doRestore = async (): Promise<void> => {
    if (!pendingRestore) return;
    setRestoring(true);
    try {
      await restoreFromCloud(pendingRestore.id);
      setPendingRestore(null);
      setMsg({ kind: 'ok', key: 'settings.cloudRestoreDone' });
      setTimeout(() => window.location.reload(), 1200);
    } catch (err) {
      setMsg({ kind: 'err', key: 'settings.cloudRestoreFailed', detail: err instanceof Error ? err.message : String(err) });
      setRestoring(false);
    }
  };

  /** (LOG #066) Xoá vĩnh viễn bản backup cloud đã chọn. */
  const doDelete = async (): Promise<void> => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteCloudBackup(pendingDelete.id);
      setPendingDelete(null);
      setMsg({ kind: 'ok', key: 'settings.cloudDeleted' });
    } catch (err) {
      setMsg({ kind: 'err', key: 'settings.cloudBackupFailed', detail: err instanceof Error ? err.message : String(err) });
    } finally {
      setDeleting(false);
      await refresh();
    }
  };

  return (
    <div className="card settings-card cloud-backup">
      <div className="settings-row cloud-status-row">
        <span className="row-label">
          {t('settings.cloudStatus')}
          <small>
            {lastBackupAt
              ? `${t('settings.cloudLastBackup')}: ${fmtTime(lastBackupAt, language)}`
              : t('settings.cloudNever')}
          </small>
        </span>
        <span className={`pill ${account ? 'on' : 'off'}`}>
          {account ? (account.email ?? t('settings.cloudSignedIn')) : t('settings.cloudNotSignedIn')}
        </span>
      </div>

      <div className="settings-row">
        <span className="row-label">
          {t('settings.cloudAuto')}
          <small>{t('settings.cloudAutoHint')}</small>
        </span>
        <button
          type="button"
          className="toggle"
          role="switch"
          aria-checked={auto}
          aria-label={t('settings.cloudAuto')}
          onClick={() => void toggleAuto()}
        />
      </div>

      <div className="settings-row cloud-actions">
        {!account ? (
          <button type="button" className="btn primary" disabled={busy} onClick={() => void handleSignIn()}>
            {busy ? t('settings.cloudSigningIn') : t('settings.cloudSignIn')}
          </button>
        ) : (
          <>
            <button type="button" className="btn primary" disabled={busy} onClick={() => void handleBackupNow()}>
              {busy ? t('settings.cloudBackingUp') : t('settings.cloudBackupNow')}
            </button>
            <button type="button" className="btn danger" disabled={busy} onClick={() => void handleSignOut()}>
              {t('settings.cloudSignOut')}
            </button>
          </>
        )}
      </div>

      {account && (
        <div className="settings-row">
          <span className="row-label">
            {t('settings.rtTitle')}
            <small>{t('settings.rtHint')}</small>
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span className={`pill ${rtState === 'on' ? 'on' : rtState === 'error' ? 'off' : 'off'}`}>
              {rtState === 'on' ? t('settings.rtOn') : rtState === 'connecting' ? t('settings.rtConnecting') : rtState === 'error' ? t('settings.rtError') : t('settings.rtOff')}
            </span>
            <button
              type="button"
              className="btn secondary"
              disabled={rtBusy}
              aria-label={t('settings.rtSyncNow')}
              onClick={() => {
                setRtBusy(true);
                void startRtSync()
                  .then(() => pushNow()) // luôn push — không phụ thuộc timer treo
                  .catch(() => {})
                  .finally(() => setRtBusy(false));
              }}
            >
              ↻
            </button>
          </span>
        </div>
      )}

      {account && backups.length > 0 && (
        <>
          <div className="settings-row">
            <span>{t('settings.cloudListTitle')}</span>
          </div>
          {backups.map((b) => (
            <div className="settings-row cloud-backup-row" key={b.id}>
              <span className="cloud-backup-info">
                <b>{isAutoBackup(b) ? t('settings.cloudRowAuto') : t('settings.cloudRowManual')}</b>
                {' · '}
                {fmtTime(b.createdAt, language)} · {fmtBytes(b.sizeBytes)}
              </span>
              <span style={{ display: 'flex', gap: '0.4rem' }}>
                <button type="button" className="btn secondary" onClick={() => setPendingRestore(b)}>
                  {t('settings.cloudRestore')}
                </button>
                <button
                  type="button"
                  className="btn secondary cloud-backup-del"
                  aria-label={t('settings.cloudDelete')}
                  title={t('settings.cloudDelete')}
                  onClick={() => setPendingDelete(b)}
                >
                  🗑
                </button>
              </span>
            </div>
          ))}
        </>
      )}

      {msg && (
        <p className={`form-error ${msg.kind === 'ok' ? 'ok' : ''}`} role="status">
          {t(msg.key)}
          {msg.detail ? ` — ${msg.detail}` : ''}
        </p>
      )}

      {pendingDelete && (
        <div className="confirm-overlay">
          <div className="confirm-sheet" role="dialog" aria-modal="true">
            <h3>{t('settings.cloudDeleteConfirmTitle')}</h3>
            <p>{t('settings.cloudDeleteConfirmBody')}</p>
            <pre>{isAutoBackup(pendingDelete) ? t('settings.cloudRowAuto') : t('settings.cloudRowManual')} · {fmtTime(pendingDelete.createdAt, language)}</pre>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
              >
                {t('backup.cancel')}
              </button>
              <button type="button" className="btn danger" disabled={deleting} onClick={() => void doDelete()}>
                {deleting ? t('settings.cloudDeleting') : t('settings.cloudDelete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingRestore && (
        <div className="confirm-overlay">
          <div className="confirm-sheet" role="dialog" aria-modal="true">
            <h3>{t('settings.cloudRestoreConfirmTitle')}</h3>
            <p>{t('settings.cloudRestoreConfirmBody')}</p>
            <pre>{fmtTime(pendingRestore.createdAt, language)}</pre>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn secondary"
                disabled={restoring}
                onClick={() => setPendingRestore(null)}
              >
                {t('backup.cancel')}
              </button>
              <button type="button" className="btn danger" disabled={restoring} onClick={() => void doRestore()}>
                {restoring ? t('settings.cloudRestoring') : t('settings.cloudRestore')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
