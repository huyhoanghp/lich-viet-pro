/**
 * DocsPage — Sổ hạn giấy tờ (Phase E, LOG #058, v1.9.0; màn 8 UI/UX v2).
 * Chips nhóm A/B/C + lưu trữ; card hồ sơ (hạn/status chip/mã che/mốc nhắc);
 * 3 nút nhanh Gia hạn / Tạo sự kiện / Tạo việc (chống trùng qua eventLink/
 * taskLink); card bảo dưỡng phương tiện (km ∨ ngày, điều kiện đến trước);
 * lịch sử gia hạn + bảo dưỡng trong editor.
 */
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';
import type { DocGroup, DocProfile, MaintenanceRecord, RenewalRecord } from '../../db/types';
import {
  docStatusOf,
  daysUntil,
  docAlertsOf,
  identityMasked,
  linkExpiryEvent,
  linkMaintenanceTask,
  linkRenewalTask,
  listDocs,
  listRenewals,
  listMaintenanceLogs,
  logMaintenance,
  maintenanceDueOf,
  onDocsChanged,
  renewDoc,
  getDoc,
  todayIso,
  type DocAlert,
} from './docService';
import { DocEditor } from './DocEditor';

type FilterKind = 'all' | DocGroup | 'archived';

const FILTERS: Array<{ kind: FilterKind; labelKey: TranslationKey; icon: string; testid: string }> = [
  { kind: 'all', labelKey: 'doc.filter.all', icon: '🗂️', testid: 'doc-filter-all' },
  { kind: 'personal', labelKey: 'doc.filter.personal', icon: '🧑', testid: 'doc-filter-personal' },
  { kind: 'vehicle', labelKey: 'doc.filter.vehicle', icon: '🚗', testid: 'doc-filter-vehicle' },
  { kind: 'contract', labelKey: 'doc.filter.contract', icon: '📄', testid: 'doc-filter-contract' },
  { kind: 'archived', labelKey: 'doc.filter.archived', icon: '🗄️', testid: 'doc-filter-archived' },
];

const STATUS_CHIP: Record<string, string> = {
  active: 'ok',
  expiring: 'warn',
  due: 'danger',
  expired: 'danger',
  renewing: 'info',
  renewed: 'ok',
  archived: '',
};

export function DocsPage(): React.JSX.Element {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [docs, setDocs] = useState<DocProfile[]>([]);
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newGroup, setNewGroup] = useState<DocGroup>('personal');
  const [loading, setLoading] = useState(true);
  const today = todayIso();
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';

  const reload = useCallback(async (): Promise<void> => {
    const rows = await listDocs();
    setDocs(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const rows = await listDocs();
      if (!alive) return;
      setDocs(rows);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return onDocsChanged(() => {
      void reload();
    });
  }, [reload]);

  // mở editor từ param (?edit=<id> / ?new=1&group=vehicle);
  // giữ param khi editor mở (re-run effect giữ nguyên trạng thái), đóng → clear
  useEffect(() => {
    void (async () => {
      const editId = searchParams.get('edit');
      const isNew = searchParams.get('new');
      if (editId) {
        const doc = await getDoc(editId);
        if (doc) setEditingId(doc.id);
        else setSearchParams({}, { replace: true });
      } else if (isNew) {
        const g = searchParams.get('group');
        if (g === 'vehicle' || g === 'contract' || g === 'personal') setNewGroup(g);
        setEditingId('__new__');
      } else {
        setEditingId(null);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const closeEditor = (changed: boolean): void => {
    setEditingId(null);
    setSearchParams({}, { replace: true });
    if (changed) void reload();
  };

  const visible = docs.filter((d) => {
    if (filterKind === 'archived') return d.archived;
    if (d.archived) return false;
    if (filterKind !== 'all' && d.group !== filterKind) return false;
    if (query.trim()) {
      const hay = `${d.title}\n${d.typeName}\n${d.owner}\n${d.identityValue ?? ''}`.toLowerCase();
      return hay.includes(query.toLowerCase().trim());
    }
    return true;
  });

  const alerts = docAlertsOf(docs, today).filter((a) => a.severity >= 2).slice(0, 4);

  const fmtDate = (iso: string | null): string => {
    if (!iso) return '—';
    const d = new Date(`${iso}T12:00:00`);
    return Number.isNaN(d.getTime())
      ? iso
      : new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
  };

  const expiryLabel = (doc: DocProfile): string => {
    const left = daysUntil(doc.expiresAt ?? '', today);
    if (left === null) return t('doc.status.noExpiry');
    if (left < 0) return t('doc.expiredAgo', { n: -left });
    if (left === 0) return t('doc.expiresToday');
    return t('doc.expiresIn', { n: left });
  };

  const doRenew = async (doc: DocProfile): Promise<void> => {
    const expiry = window.prompt(t('doc.renewPrompt'), doc.expiresAt ?? '');
    if (expiry === null || !expiry.trim()) return;
    const costRaw = window.prompt(t('doc.renewCost'), '');
    const cost = costRaw !== null && costRaw.trim() !== '' && Number.isFinite(Number(costRaw)) ? Number(costRaw) : null;
    const notes = window.prompt(t('doc.renewNotes'), '') ?? '';
    await renewDoc(doc.id, expiry.trim(), cost, notes);
  };

  const doLogMaintenance = async (doc: DocProfile): Promise<void> => {
    const type = window.prompt(t('doc.maintType'), 'Thay dầu');
    if (type === null || !type.trim()) return;
    const date = window.prompt(t('doc.maintDate'), today) ?? '';
    if (!date.trim()) return;
    const odoRaw = window.prompt(t('doc.maintOdo'), String(doc.vehicle?.currentKm ?? 0));
    const odo = odoRaw !== null && odoRaw.trim() !== '' && Number.isFinite(Number(odoRaw)) ? Number(odoRaw) : null;
    await logMaintenance(doc.id, { type: type.trim(), date: date.trim(), odometer: odo, cost: null });
  };

  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={() => navigate('/')}>
            ‹
          </button>
          <div className="page-title">{t('doc.title')}</div>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('doc.new')}
            data-testid="doc-new"
            onClick={() => setSearchParams({ new: '1' })}
          >
            ＋
          </button>
        </div>
      </header>

      {alerts.length > 0 && (
        <div className="card doc-alerts" data-testid="doc-alerts">
          {alerts.map((a) => (
            <DocAlertRow key={`${a.docId}-${a.kind}`} alert={a} onOpen={() => setEditingId(a.docId)} />
          ))}
        </div>
      )}

      <input
        type="search"
        className="input doc-search"
        data-testid="doc-search-input"
        placeholder={t('doc.searchPlaceholder')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="nb-chips" data-testid="doc-filters">
        {FILTERS.map((f) => (
          <button
            key={f.kind}
            type="button"
            className={`chip ${filterKind === f.kind ? 'active' : ''}`}
            data-testid={f.testid}
            onClick={() => setFilterKind(f.kind)}
          >
            {f.icon} {t(f.labelKey)}
          </button>
        ))}
      </div>

      <div className="card doc-list" data-testid="doc-list">
        {loading ? (
          <div className="muted">…</div>
        ) : visible.length === 0 ? (
          <div className="nb-empty" data-testid="doc-empty">
            <div style={{ fontSize: 40 }}>🪪</div>
            <h3>{t('doc.empty')}</h3>
            {!query && <p className="muted">{t('doc.emptySub')}</p>}
          </div>
        ) : (
          visible.map((doc) => {
            const st = docStatusOf(doc, today);
            const md = doc.vehicle ? maintenanceDueOf(doc.vehicle, today) : null;
            return (
              <div key={doc.id} className="doc-card" data-testid={`doc-card-${doc.id}`}>
                <button type="button" className="search-hit nb-card" onClick={() => setEditingId(doc.id)}>
                  <span className="nb-card-icon">{doc.group === 'vehicle' ? '🚗' : doc.group === 'contract' ? '📄' : '🧑'}</span>
                  <span className="search-hit-main">
                    <span className="search-hit-title">
                      {doc.title}
                      <span className={`chip ${STATUS_CHIP[st] ?? ''} nb-badge`} data-status={st}>
                        {t(`doc.status.${st}` as TranslationKey)}
                      </span>
                    </span>
                    <span className="search-hit-sub">
                      {[doc.typeName, doc.owner, doc.vehicle?.plate].filter(Boolean).join(' · ') || '—'}
                    </span>
                    <span className="search-hit-sub">
                      📅 {fmtDate(doc.expiresAt)} · {expiryLabel(doc)}
                      {doc.identityValue ? ` · ${identityMasked(doc.identityValue)}` : ''}
                    </span>
                    {md && md.severity > 0 && (
                      <span className="search-hit-sub doc-maint-warning">
                        🔧 {md.trigger === 'km' && md.kmLeft !== null
                          ? (md.kmLeft < 0 ? t('doc.maintOverKm', { n: -md.kmLeft }) : t('doc.maintKmLeft', { n: md.kmLeft }))
                          : md.daysLeft !== null
                            ? (md.daysLeft < 0 ? t('dash.docs.maintOverDate', { n: -md.daysLeft }) : t('dash.docs.maintDate', { n: md.daysLeft }))
                            : ''}
                      </span>
                    )}
                  </span>
                </button>
                <div className="doc-actions">
                  <button type="button" className="btn secondary doc-act" data-testid={`doc-renew-${doc.id}`} onClick={() => void doRenew(doc)}>
                    ⏫ {t('doc.renew')}
                  </button>
                  <button
                    type="button"
                    className="btn secondary doc-act"
                    data-testid={`doc-event-${doc.id}`}
                    onClick={() => void linkExpiryEvent(doc.id)}
                  >
                    {doc.eventLink ? `🔗 ${t('doc.linked')}` : `📅 ${t('doc.linkEvent')}`}
                  </button>
                  <button
                    type="button"
                    className="btn secondary doc-act"
                    data-testid={`doc-task-${doc.id}`}
                    onClick={() => void (doc.vehicle ? linkMaintenanceTask(doc.id) : linkRenewalTask(doc.id))}
                  >
                    {doc.taskLink ? `🔗 ${t('doc.linked')}` : `✅ ${t('doc.linkTask')}`}
                  </button>
                  {doc.vehicle && (
                    <button
                      type="button"
                      className="btn secondary doc-act"
                      data-testid={`doc-maint-${doc.id}`}
                      onClick={() => void doLogMaintenance(doc)}
                    >
                      🔧 {t('doc.maintLog')}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {filterKind !== 'archived' && visible.length > 0 && (
        <div className="muted nb-count" data-testid="doc-count">
          {t('doc.count', { n: visible.length })}
        </div>
      )}

      <button
        type="button"
        className="fab fab-solo"
        aria-label={t('doc.new')}
        data-testid="doc-fab"
        onClick={() => setSearchParams({ new: '1' })}
      >
        ⊕
      </button>

      {editingId === '__new__' && <DocEditor doc={null} defaultGroup={newGroup} onClose={closeEditor} />}
      {editingId && editingId !== '__new__' && (
        <DocEditorWithHistory
          docId={editingId}
          onClose={closeEditor}
          onChanged={() => void reload()}
          fmtDate={fmtDate}
        />
      )}
    </>
  );
}

function DocAlertRow({ alert, onOpen }: { alert: DocAlert; onOpen: () => void }): React.JSX.Element {
  const { t } = useI18n();
  const label =
    alert.kind === 'maintenance'
      ? alert.trigger === 'km' && typeof alert.kmLeft === 'number'
        ? (alert.kmLeft < 0 ? t('doc.maintOverKm', { n: -alert.kmLeft }) : t('doc.maintKmLeft', { n: alert.kmLeft }))
        : (alert.leftDays ?? 0) < 0
          ? t('dash.docs.maintOverDate', { n: -(alert.leftDays ?? 0) })
          : t('dash.docs.maintDate', { n: alert.leftDays ?? 0 })
      : alert.status === 'expired'
        ? t('dash.docs.docExpired')
        : alert.status === 'due'
          ? t('dash.docs.docDue')
          : t('dash.docs.docSoon', { n: alert.leftDays ?? 0 });
  const sev = alert.severity >= 3 ? 'danger' : alert.severity === 2 ? 'warn' : '';
  return (
    <button type="button" className="set-row as-button doc-alert-row" onClick={onOpen}>
      <span>{alert.kind === 'maintenance' ? '🔧' : '🪪'} {alert.title}</span>
      <span className="v">
        <span className={`chip ${sev}`}>{label}</span>
      </span>
    </button>
  );
}

/** DocEditor + lịch sử gia hạn/bảo dưỡng nạp theo id. */
function DocEditorWithHistory({
  docId,
  onClose,
  onChanged,
  fmtDate,
}: {
  docId: string;
  onClose: (changed: boolean) => void;
  onChanged: () => void;
  fmtDate: (iso: string | null) => string;
}): React.JSX.Element {
  const [doc, setDoc] = useState<DocProfile | null>(null);
  const [renewals, setRenewals] = useState<RenewalRecord[]>([]);
  const [logs, setLogs] = useState<MaintenanceRecord[]>([]);

  const load = useCallback(async (): Promise<void> => {
    const row = await getDoc(docId);
    setDoc(row ?? null);
    if (row) {
      setRenewals(await listRenewals(docId));
      setLogs(await listMaintenanceLogs(docId));
    }
  }, [docId]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const row = await getDoc(docId);
      if (!alive) return;
      setDoc(row ?? null);
      if (row) {
        setRenewals(await listRenewals(docId));
        setLogs(await listMaintenanceLogs(docId));
      }
    })();
    return () => {
      alive = false;
    };
  }, [docId]);

  useEffect(() => {
    return onDocsChanged(() => {
      void load();
      onChanged();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  if (!doc) {
    return (
      <div className="nb-overlay" data-testid="doc-editor">
        <div className="nb-editor">
          <div className="muted" style={{ padding: 20 }}>…</div>
        </div>
      </div>
    );
  }
  return <DocEditor doc={doc} renewals={renewals} logs={logs} onClose={onClose} fmtDate={fmtDate} onChanged={onChanged} />;
}

export { todayIso };
export default DocsPage;
