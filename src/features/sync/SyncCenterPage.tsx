import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';
import { useSettings } from '../settings/SettingsContext';
import { listCloudBackups, getCloudLastBackupInfo } from '../cloud/cloudBackup';

/**
 * Trung tâm đồng bộ (Phase C, LOG #056 — màn 11 UI/UX v2).
 * TỔNG HỢP trạng thái từ các service có sẵn (RT/cloud/Google/Doctor) —
 * KHÔNG tạo hệ thống đồng bộ mới. Dữ liệu đọc-thôi, thao tác dẫn về Cài đặt.
 */
export function SyncCenterPage(): React.JSX.Element {
  const { t } = useI18n();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [backupCount, setBackupCount] = useState<number | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [rtOn] = useState<boolean>(true);

  useEffect(() => {
    void (async () => {
      try {
        const rows = await listCloudBackups();
        setBackupCount(rows.length);
        const info = await getCloudLastBackupInfo();
        setLastBackupAt(info.lastBackupAt);
      } catch {
        setBackupCount(null);
        setLastBackupAt(null);
      }
    })();
  }, [settings.firebaseConfig]);

  const googleOk = Boolean(settings.googleClientId);
  const fmt = (iso: string | null): string =>
    iso ? new Date(iso).toLocaleString(settings.language === 'vi' ? 'vi-VN' : 'en-US') : '—';

  const rows: Array<{ label: string; value: string; ok: boolean | null; goto: string; labelKey?: TranslationKey }> = [
    {
      label: t('sync.rt'),
      value: rtOn ? t('sync.on') : t('sync.off'),
      ok: rtOn,
      goto: '/settings',
    },
    {
      label: t('sync.cloud'),
      value: backupCount === null ? t('sync.notSignedIn') : t('sync.backupCount', { n: backupCount }),
      ok: backupCount !== null,
      goto: '/settings',
    },
    {
      label: t('sync.lastBackup'),
      value: fmt(lastBackupAt),
      ok: lastBackupAt !== null,
      goto: '/settings',
    },
    {
      label: t('sync.google'),
      value: googleOk ? (settings.googleAccountEmail ?? t('sync.configured')) : t('sync.missingClientId'),
      ok: googleOk,
      goto: '/settings',
    },
  ];

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <div className="page-title">{t('sync.title')}</div>
          <button type="button" className="icon-btn" aria-label={t('common.close')} onClick={() => navigate('/')}>
            ✕
          </button>
        </div>
      </header>

      <div className="section-label">{t('sync.statusSection')}</div>
      <div className="card" data-testid="sync-status">
        {rows.map((r) => (
          <button key={r.label} type="button" className="set-row as-button" onClick={() => navigate(r.goto)}>
            <span>{r.label}</span>
            <span className="v">
              <span className={`chip ${r.ok === true ? 'ok' : r.ok === false ? 'warn' : ''}`}>{r.value}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="card">
        <div className="page-sub">{t('sync.note')}</div>
        <button type="button" className="btn secondary" style={{ width: '100%', marginTop: 10 }} onClick={() => navigate('/settings')}>
          ⚙️ {t('sync.openSettings')}
        </button>
      </div>
    </>
  );
}
