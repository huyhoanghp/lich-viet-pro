/**
 * DocEditor — editor hồ sơ giấy tờ (Phase E, LOG #058, v1.9.0).
 * Overlay full-screen (pattern NoteEditor + ghost-click guard).
 * Trường §7.3 + mốc nhắc tắt/bật từng mốc + vehicle fields khi group=vehicle.
 * Mã nhận diện KHÔNG hiển thị giá trị thật sau khi lưu (che).
 */
import { useEffect, useRef, useState } from 'react';
import { useI18n, type TranslationKey } from '../../i18n';
import type { DocGroup, DocProfile, DocReminder, MaintenanceRecord, RenewalRecord } from '../../db/types';
import {
  DEFAULT_DOC_REMINDERS,
  createDoc,
  emptyVehicle,
  hardDeleteDoc,
  identityMasked,
  updateDoc,
} from './docService';

const GHOST_CLICK_MS = 350;

/** Ghost-click guard helper (module scope — Date.now chỉ gọi từ event handler). */
function ghostBlocked(openedAt: number): boolean {
  return Date.now() - openedAt < GHOST_CLICK_MS;
}

export interface DocEditorProps {
  doc: DocProfile | null;
  defaultGroup?: DocGroup;
  renewals?: RenewalRecord[];
  logs?: MaintenanceRecord[];
  onClose: (changed: boolean) => void;
  fmtDate?: (iso: string | null) => string;
  onChanged?: () => void;
}

interface FormState {
  title: string;
  group: DocGroup;
  typeName: string;
  owner: string;
  issuer: string;
  issuedAt: string;
  expiresAt: string;
  identityValue: string;
  notes: string;
  reminders: DocReminder[];
  renewing: boolean;
  archived: boolean;
  plate: string;
  vehicleType: string;
  currentKm: string;
  nextAt: string;
  nextKm: string;
  maintenanceMode: 'date' | 'km' | 'either';
  intervalDays: string;
  intervalKm: string;
}

function formOf(doc: DocProfile | null, defaultGroup?: DocGroup): FormState {
  if (!doc) {
    return {
      title: '',
      group: defaultGroup ?? 'personal',
      typeName: '',
      owner: '',
      issuer: '',
      issuedAt: '',
      expiresAt: '',
      identityValue: '',
      notes: '',
      reminders: DEFAULT_DOC_REMINDERS,
      renewing: false,
      archived: false,
      plate: '',
      vehicleType: '',
      currentKm: '',
      nextAt: '',
      nextKm: '',
      maintenanceMode: 'either',
      intervalDays: '',
      intervalKm: '',
    };
  }
  const v = doc.vehicle;
  return {
    title: doc.title,
    group: doc.group,
    typeName: doc.typeName,
    owner: doc.owner,
    issuer: doc.issuer,
    issuedAt: doc.issuedAt ?? '',
    expiresAt: doc.expiresAt ?? '',
    identityValue: '', // không nạp lại giá trị thật — ghi đè khi nhập mới
    notes: doc.notes,
    reminders: doc.reminders,
    renewing: doc.renewing,
    archived: doc.archived,
    plate: v?.plate ?? '',
    vehicleType: v?.vehicleType ?? '',
    currentKm: v ? String(v.currentKm) : '',
    nextAt: v?.nextMaintenanceAt ?? '',
    nextKm: v?.nextMaintenanceKm !== null && v?.nextMaintenanceKm !== undefined ? String(v.nextMaintenanceKm) : '',
    maintenanceMode: v?.maintenanceMode ?? 'either',
    intervalDays: v?.intervalDays !== null && v?.intervalDays !== undefined ? String(v.intervalDays) : '',
    intervalKm: v?.intervalKm !== null && v?.intervalKm !== undefined ? String(v.intervalKm) : '',
  };
}

export function DocEditor({
  doc,
  defaultGroup,
  renewals = [],
  logs = [],
  onClose,
  fmtDate,
  onChanged,
}: DocEditorProps): React.JSX.Element {
  const { t } = useI18n();
  const [form, setForm] = useState<FormState>(() => formOf(doc, defaultGroup));
  const [changed, setChanged] = useState(false);
  const openedAtRef = useRef(0);

  useEffect(() => {
    openedAtRef.current = Date.now();
  }, []);

  const patch = (p: Partial<FormState>): void => {
    setForm((f) => ({ ...f, ...p }));
    setChanged(true);
  };

  const tryClose = (): void => {
    if (ghostBlocked(openedAtRef.current)) return;
    void save();
    onClose(changed);
  };
  const onOverlayClick = (e: React.MouseEvent<HTMLDivElement>): void => {
    if (e.target === e.currentTarget) tryClose();
  };

  const toggleReminder = (daysBefore: number): void => {
    patch({
      reminders: form.reminders.map((r) => (r.daysBefore === daysBefore ? { ...r, enabled: !r.enabled } : r)),
    });
  };

  const save = async (): Promise<void> => {
    const num = (s: string): number | null => {
      const n = Number(s);
      return s.trim() !== '' && Number.isFinite(n) ? n : null;
    };
    const iso = (s: string): string | null => (s.trim() !== '' ? s.trim() : null);
    if (!doc) {
      // tạo mới — bỏ qua nếu form còn trống (tránh rác khi mở/đóng nhanh)
      if (!form.title.trim() && !form.typeName.trim() && !form.identityValue.trim()) return;
      await createDoc({
        title: form.title.trim(),
        group: form.group,
        typeName: form.typeName.trim(),
        owner: form.owner.trim(),
        issuer: form.issuer.trim(),
        issuedAt: iso(form.issuedAt),
        expiresAt: iso(form.expiresAt),
        identityValue: form.identityValue.trim() || null,
        notes: form.notes,
        reminders: form.reminders,
        vehicle:
          form.group === 'vehicle'
            ? {
                ...emptyVehicle(),
                plate: form.plate.trim(),
                vehicleType: form.vehicleType.trim(),
                currentKm: num(form.currentKm) ?? 0,
                nextMaintenanceAt: iso(form.nextAt),
                nextMaintenanceKm: num(form.nextKm),
                maintenanceMode: form.maintenanceMode,
                intervalDays: num(form.intervalDays),
                intervalKm: num(form.intervalKm),
              }
            : undefined,
      });
      setChanged(true);
      return;
    }
    const group = form.group;
    const vehicle =
      group === 'vehicle'
        ? {
            ...(doc.vehicle ?? {
              inUseSince: null,
            }),
            plate: form.plate.trim(),
            vehicleType: form.vehicleType.trim(),
            currentKm: num(form.currentKm) ?? doc.vehicle?.currentKm ?? 0,
            nextMaintenanceAt: iso(form.nextAt),
            nextMaintenanceKm: num(form.nextKm),
            maintenanceMode: form.maintenanceMode,
            intervalDays: num(form.intervalDays),
            intervalKm: num(form.intervalKm),
          }
        : null;
    await updateDoc(doc.id, {
      title: form.title.trim() || doc.title,
      group,
      typeName: form.typeName.trim(),
      owner: form.owner.trim(),
      issuer: form.issuer.trim(),
      issuedAt: iso(form.issuedAt),
      expiresAt: iso(form.expiresAt),
      identityValue: form.identityValue.trim() || doc.identityValue,
      notes: form.notes,
      reminders: form.reminders,
      renewing: form.renewing,
      archived: form.archived,
      vehicle,
    });
  };

  const saveAndClose = (): void => {
    void save();
    onClose(true);
  };

  const toggleArchive = async (): Promise<void> => {
    if (!doc) return;
    const next = !doc.archived;
    await updateDoc(doc.id, { archived: next });
    setForm((f) => ({ ...f, archived: next })); // đồng bộ form — tránh save() khi đóng ghi đè ngược
    setChanged(true);
    onChanged?.();
  };

  const toggleRenewing = async (): Promise<void> => {
    if (!doc) return;
    const next = !doc.renewing;
    await updateDoc(doc.id, { renewing: next });
    setForm((f) => ({ ...f, renewing: next }));
    setChanged(true);
    onChanged?.();
  };

  const doDelete = async (): Promise<void> => {
    if (!doc) return;
    if (!window.confirm(t('doc.deleteConfirm', { title: doc.title }))) return;
    await hardDeleteDoc(doc.id);
    onChanged?.();
    onClose(true);
  };

  const isNew = doc === null;
  const isVehicle = form.group === 'vehicle';
  const statusChip = (key: TranslationKey, cls: string): React.JSX.Element => (
    <span className={`chip ${cls} nb-badge`}>{t(key)}</span>
  );

  return (
    <div className="nb-overlay" data-testid="doc-editor" onClick={onOverlayClick} role="dialog" aria-modal="true">
      <div className="nb-editor">
        <header className="app-header">
          <div className="app-header-row">
            <button type="button" className="icon-btn" aria-label={t('common.back')} data-testid="doc-editor-close" onClick={tryClose}>
              ‹
            </button>
            <div className="page-title nb-editor-title">{isNew ? t('doc.editor.new') : form.title}</div>
            <button type="button" className="btn primary" data-testid="doc-save" onClick={saveAndClose}>
              {t('common.save')}
            </button>
          </div>
        </header>

        <div className="nb-editor-body">
        <div className="nb-write">
          <label className="field-caption">{t('doc.titleField')}</label>
          <input
            className="input nb-title-input"
            data-testid="doc-title-input"
            value={form.title}
            placeholder={t('doc.titleField')}
            onChange={(e) => patch({ title: e.target.value })}
          />
          <label className="field-caption">{t('doc.group')}</label>
          <div className="nb-chips" style={{ padding: 0 }}>
            {(['personal', 'vehicle', 'contract'] as DocGroup[]).map((g) => (
              <button
                key={g}
                type="button"
                className={`chip ${form.group === g ? 'active' : ''}`}
                data-testid={`doc-group-${g}`}
                disabled={!isNew && form.group !== g}
                onClick={() => patch({ group: g })}
              >
                {t(`doc.group.${g}` as TranslationKey)}
              </button>
            ))}
          </div>
          <label className="field-caption">{t('doc.typeName')}</label>
          <input className="input" data-testid="doc-type-input" value={form.typeName} placeholder="Hộ chiếu / Đăng kiểm / Bảo hiểm…" onChange={(e) => patch({ typeName: e.target.value })} />
          <div className="doc-form-2col">
            <div>
              <label className="field-caption">{t('doc.owner')}</label>
              <input className="input" data-testid="doc-owner-input" value={form.owner} onChange={(e) => patch({ owner: e.target.value })} />
            </div>
            <div>
              <label className="field-caption">{t('doc.issuer')}</label>
              <input className="input" value={form.issuer} onChange={(e) => patch({ issuer: e.target.value })} />
            </div>
            <div>
              <label className="field-caption">{t('doc.issuedAt')}</label>
              <input className="input" type="date" value={form.issuedAt} onChange={(e) => patch({ issuedAt: e.target.value })} />
            </div>
            <div>
              <label className="field-caption">{t('doc.editor.expiry')}</label>
              <input className="input" type="date" data-testid="doc-expiry-input" value={form.expiresAt} onChange={(e) => patch({ expiresAt: e.target.value })} />
            </div>
          </div>
          <label className="field-caption">{t('doc.identity')}</label>
          <input
            className="input"
            data-testid="doc-identity-input"
            value={form.identityValue}
            placeholder={doc?.identityValue ? identityMasked(doc.identityValue) : ''}
            onChange={(e) => patch({ identityValue: e.target.value })}
          />
          <label className="field-caption">{t('doc.notes')}</label>
          <textarea className="input nb-body-input" data-testid="doc-notes-input" value={form.notes} rows={3} onChange={(e) => patch({ notes: e.target.value })} />
        </div>

        {!isNew && (
          <div className="doc-reminders" data-testid="doc-reminders">
            <label className="field-caption">{t('doc.reminders')}</label>
            <div className="nb-chips" style={{ padding: 0 }}>
              {form.reminders
                .slice()
                .sort((a, b) => b.daysBefore - a.daysBefore)
                .map((r) => (
                  <button
                    key={r.daysBefore}
                    type="button"
                    className={`chip ${r.enabled ? 'active' : ''}`}
                    data-testid={`doc-rem-${r.daysBefore}`}
                    onClick={() => toggleReminder(r.daysBefore)}
                  >
                    {r.daysBefore === 0 ? t('doc.reminderToday') : t('doc.reminderDays', { n: r.daysBefore })}
                  </button>
                ))}
            </div>
          </div>
        )}

        {isVehicle && (
          <div className="doc-vehicle" data-testid="doc-vehicle-fields">
            <label className="field-caption">{t('doc.editor.vehicleSection')}</label>
            <div className="doc-form-2col">
              <div>
                <label className="field-caption">{t('doc.editor.plate')}</label>
                <input className="input" data-testid="doc-plate-input" value={form.plate} onChange={(e) => patch({ plate: e.target.value })} />
              </div>
              <div>
                <label className="field-caption">{t('doc.editor.vehicleType')}</label>
                <input className="input" value={form.vehicleType} onChange={(e) => patch({ vehicleType: e.target.value })} />
              </div>
              <div>
                <label className="field-caption">{t('doc.editor.currentKm')}</label>
                <input className="input" type="number" inputMode="numeric" data-testid="doc-km-input" value={form.currentKm} onChange={(e) => patch({ currentKm: e.target.value })} />
              </div>
              <div>
                <label className="field-caption">{t('doc.editor.nextAt')}</label>
                <input className="input" type="date" data-testid="doc-nextat-input" value={form.nextAt} onChange={(e) => patch({ nextAt: e.target.value })} />
              </div>
              <div>
                <label className="field-caption">{t('doc.editor.nextKm')}</label>
                <input className="input" type="number" inputMode="numeric" value={form.nextKm} onChange={(e) => patch({ nextKm: e.target.value })} />
              </div>
              <div>
                <label className="field-caption">{t('doc.editor.mode')}</label>
                <div className="nb-chips" style={{ padding: 0 }}>
                  {(['date', 'km', 'either'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`chip ${form.maintenanceMode === m ? 'active' : ''}`}
                      data-testid={`doc-mode-${m}`}
                      onClick={() => patch({ maintenanceMode: m })}
                    >
                      {t(`doc.editor.mode.${m}` as TranslationKey)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="field-caption">{t('doc.editor.intervalDays')}</label>
                <input className="input" type="number" inputMode="numeric" value={form.intervalDays} onChange={(e) => patch({ intervalDays: e.target.value })} />
              </div>
              <div>
                <label className="field-caption">{t('doc.editor.intervalKm')}</label>
                <input className="input" type="number" inputMode="numeric" value={form.intervalKm} onChange={(e) => patch({ intervalKm: e.target.value })} />
              </div>
            </div>
          </div>
        )}

        {!isNew && (renewals.length > 0 || logs.length > 0) && (
          <div className="doc-history">
            {renewals.length > 0 && (
              <>
                <label className="field-caption">{t('doc.renewHistory')}</label>
                {renewals.map((r) => (
                  <div key={r.id} className="search-hit-sub">
                    {t('doc.renewEntry', {
                      old: fmtDate ? fmtDate(r.oldExpiry) : (r.oldExpiry ?? '—'),
                      new: fmtDate ? fmtDate(r.newExpiry) : r.newExpiry,
                      date: fmtDate ? fmtDate(r.renewedAt) : r.renewedAt,
                    })}
                    {r.cost !== null ? ` · ${r.cost.toLocaleString('vi-VN')}₫` : ''}
                  </div>
                ))}
              </>
            )}
            {logs.length > 0 && (
              <>
                <label className="field-caption">{t('doc.maintHistory')}</label>
                {logs.map((l) => (
                  <div key={l.id} className="search-hit-sub">
                    🔧 {l.type} · {fmtDate ? fmtDate(l.date) : l.date}
                    {l.odometer !== null ? ` · ${l.odometer.toLocaleString('vi-VN')} km` : ''}
                    {l.cost !== null ? ` · ${l.cost.toLocaleString('vi-VN')}₫` : ''}
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {!isNew && (
          <div className="nb-actions" data-testid="doc-editor-actions">
            <button type="button" className="btn secondary nb-act" data-testid="doc-renewing" onClick={() => void toggleRenewing()}>
              {doc?.renewing ? '⏳ ' : '⏫ '}
              {t('doc.status.renewing')}
            </button>
            <button type="button" className="btn secondary nb-act" data-testid="doc-archive" onClick={() => void toggleArchive()}>
              {doc?.archived ? '📤' : '🗄️'} {doc?.archived ? t('doc.unarchive') : t('doc.archive')}
            </button>
            <button type="button" className="btn secondary nb-act" data-testid="doc-delete" onClick={() => void doDelete()}>
              🗑️ {t('common.delete')}
            </button>
            {doc?.renewing && statusChip('doc.status.renewing', 'info')}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
