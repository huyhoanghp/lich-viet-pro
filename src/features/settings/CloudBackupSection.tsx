/**
 * Nhóm "Sao lưu đám mây" trong Cài đặt (Phase 5.1–5.3, LOG #037).
 * - Config Firebase do ND dán vào (cùng pattern Client ID Google — không secret).
 * - Đăng nhập Google (popup) → backup ngay / tự động (toggle) / khôi phục máy mới.
 * - Khôi phục: confirm + tự tạo backup cục bộ 'pre-cloud-restore' trước khi ghi đè.
 */

import { useCallback, useEffect, useState } from 'react';
import { useI18n, type TranslationKey, type Language } from '../../i18n';
import { db } from '../../db/db';
import { saveFirebaseConfig } from '../cloud/firebase';
import { getCloudAccount, signInCloud, signOutCloud, type CloudAccount } from '../cloud/cloudAuth';
import {
  listCloudBackups,
  restoreFromCloud,
  uploadBackup,
  type CloudBackupMeta,
} from '../cloud/cloudBackup';

type CloudMessage = { kind: 'ok' | 'err'; key: TranslationKey; detail?: string } | null;

function fmtTime(iso: string | null, locale: Language): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US');
}

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function CloudBackupSection(): React.JSX.Element {
  const { t, language } = useI18n();
  const [configInput, setConfigInput] = useState('');
  const [configSaved, setConfigSaved] = useState(false);
  const [account, setAccount] = useState<CloudAccount | null>(null);
  const [auto, setAuto] = useState(true);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [backups, setBackups] = useState<CloudBackupMeta[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<CloudMessage>(null);
  const [pendingRestore, setPendingRestore] = useState<CloudBackupMeta | null>(null);
  const [restoring, setRestoring] = useState(false);

  const refresh = useCallback(async (): Promise<void> => {
    const s = await db.settings.get('app');
    setConfigInput(s?.firebaseConfig ?? '');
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

  const handleSaveConfig = async (): Promise<void> => {
    const res = await saveFirebaseConfig(configInput);
    if (res.ok) {
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 2000);
      setMsg(null);
    } else {
      setMsg({ kind: 'err', key: 'settings.cloudConfigInvalid' });
    }
  };

  const handleSignIn = async (): Promise<void> => {
    setBusy(true);
    setMsg(null);
    const res = await signInCloud();
    setBusy(false);
    if (res.ok) {
      setMsg({ kind: 'ok', key: 'settings.cloudSignedIn' });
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

  return (
    <div className="card settings-card cloud-backup">
      <div className="settings-row">
        <span>
          {t('settings.cloudConfig')}
          <small>{t('settings.cloudConfigHint')}</small>
        </span>
      </div>
      <div className="settings-row cloud-config-row">
        <textarea
          className="input"
          rows={4}
          value={configInput}
          placeholder={t('settings.cloudConfigPlaceholder')}
          onChange={(e) => setConfigInput(e.target.value)}
          aria-label={t('settings.cloudConfig')}
          spellCheck={false}
        />
        <button type="button" className="btn secondary" onClick={() => void handleSaveConfig()}>
          {configSaved ? t('settings.cloudConfigSaved') : t('settings.cloudConfigSave')}
        </button>
      </div>

      <div className="settings-row">
        <span>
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
        <span>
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

      {account && backups.length > 0 && (
        <>
          <div className="settings-row">
            <span>{t('settings.cloudListTitle')}</span>
          </div>
          {backups.map((b) => (
            <div className="settings-row cloud-backup-row" key={b.id}>
              <span className="cloud-backup-info">
                {fmtTime(b.createdAt, language)} · {fmtBytes(b.sizeBytes)}
              </span>
              <button type="button" className="btn secondary" onClick={() => setPendingRestore(b)}>
                {t('settings.cloudRestore')}
              </button>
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

      <p className="page-sub cloud-note">{t('settings.cloudNote')}</p>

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
