/**
 * Smart Capture Inbox (Phase G, LOG #060, v2.1.0 — đặc tả Nang_cap_Prompt.md §VIII).
 * Hộp tiếp nhận: văn bản / ảnh (OCR Tesseract.js CỤC BỘ lazy — §VIII "load theo
 * nhu cầu", không cloud OCR). Quy trình §VIII: nhập → OCR → phân tích → nhận
 * diện ngày/giờ/địa điểm/tiêu đề → đề xuất phân loại (Sự kiện/Tasks/Ghi chú/
 * Hồ sơ) → preview → chỉnh sửa → xác nhận → lưu. KHÔNG tự lưu nội dung OCR
 * chưa xác nhận; có thể lưu bản gốc vào Notebook.
 */
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n, type TranslationKey } from '../../i18n';
import { db } from '../../db/db';
import type { Task } from '../../db/types';
import { createEvent, notifyEventsChanged } from '../events/eventService';
import { createDoc } from '../docs/docService';
import { notifyNotesChanged, DEFAULT_NOTEBOOK_ID } from '../notebook/noteService';
import { parseCapture, type CaptureKind, type CaptureParse } from './captureParser';
import { runOcrSmart, type OcrLang } from './ocr';

const pad2 = (n: number): string => `${n}`.padStart(2, '0');

function minutesToHhmm(min: number): string {
  return `${pad2(Math.floor(min / 60))}:${pad2(min % 60)}`;
}

type Source = 'text' | 'image';

interface FormState {
  title: string;
  date: string;
  time: string;
  location: string;
  body: string;
}

export function CaptureBody(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [source, setSource] = useState<Source>('text');
  const [text, setText] = useState('');
  const [ocrLang, setOcrLang] = useState<OcrLang>('vie');
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrPct, setOcrPct] = useState<number | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [parsed, setParsed] = useState<CaptureParse | null>(null);
  const [kind, setKind] = useState<CaptureKind>('note');
  const [form, setForm] = useState<FormState>({ title: '', date: '', time: '', location: '', body: '' });
  const [saveOrigin, setSaveOrigin] = useState(true);
  const [saving, setSaving] = useState(false);
  const [doneKind, setDoneKind] = useState<CaptureKind | null>(null);

  const resetOutput = (): void => {
    setParsed(null);
    setDoneKind(null);
    setOcrError(null);
  };

  const analyze = (): void => {
    const p = parseCapture(text, new Date());
    setParsed(p);
    setDoneKind(null);
    if (!p.matched) return;
    setKind(p.suggest);
    setForm({
      title: p.title,
      date: p.dateISO ?? '',
      time: p.timeMin !== null ? minutesToHhmm(p.timeMin) : '',
      location: p.location ?? '',
      body: text.trim(),
    });
  };

  const ocrFile = async (file: File): Promise<void> => {
    setOcrBusy(true);
    setOcrError(null);
    setParsed(null);
    setDoneKind(null);
    setOcrPct(0);
    try {
      // M1 v2.1.1: lang chọn được (vie mặc định) + tiền xử lý ảnh trước OCR
      const res = await runOcrSmart(file, ocrLang, (pct) => setOcrPct(pct));
      setFileName(file.name);
      if (!res.text) {
        setOcrError(t('capture.ocrEmpty'));
      } else {
        setText(res.text);
      }
    } catch (e) {
      setOcrError(`${t('capture.ocrFail')}: ${String(e).slice(0, 80)}`);
    } finally {
      setOcrBusy(false);
      setOcrPct(null);
    }
  };

  const save = async (): Promise<void> => {
    if (!parsed || !parsed.matched || saving) return;
    setSaving(true);
    try {
      const title = form.title.trim() || t('capture.untitled');
      if (kind === 'event' && form.date) {
        const time = form.time || '09:00';
        const endH = Math.min(23, Number(time.slice(0, 2)) + 1);
        await createEvent({
          title,
          startDate: form.date,
          startTime: time,
          endDate: form.date,
          endTime: `${pad2(endH)}:${time.slice(3, 5)}`,
          allDay: false,
          calendarKind: 'solar',
          reminders: [30],
          color: '#3b82f6',
          categoryId: null,
          location: form.location.trim() || null,
          notes: 'Smart Capture',
        });
      } else if (kind === 'task') {
        const now = new Date().toISOString();
        const task: Task = {
          id: crypto.randomUUID(),
          title,
          notes: 'Smart Capture',
          dueAt: form.date || null,
          lunarDue: null,
          priority: 'medium',
          categoryId: null,
          done: false,
          completedAt: null,
          reminderAt: null,
          createdAt: now,
          updatedAt: now,
        };
        await db.tasks.put(task);
        notifyEventsChanged();
      } else if (kind === 'doc') {
        await createDoc({
          title,
          group: parsed.docGroup ?? 'personal',
          typeName: parsed.docTypeName ?? t('capture.docGeneric'),
          expiresAt: form.date || null,
          notes: 'Smart Capture',
        });
      } else {
        await db.notes.put({
          id: crypto.randomUUID(),
          notebookId: DEFAULT_NOTEBOOK_ID,
          title,
          body: form.body,
          tags: ['smart-capture'],
          pinned: false,
          favorite: false,
          state: 'active',
          trashedAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        notifyNotesChanged();
      }
      if (saveOrigin && kind !== 'note') {
        const src = fileName ? `${t('capture.fromFile')}: ${fileName}` : t('capture.fromText');
        await db.notes.put({
          id: crypto.randomUUID(),
          notebookId: DEFAULT_NOTEBOOK_ID,
          title: `${t('capture.originTitle')} — ${title}`.slice(0, 80),
          body: `${src}\n\n${text.trim()}`,
          tags: ['smart-capture'],
          pinned: false,
          favorite: false,
          state: 'active',
          trashedAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        notifyNotesChanged();
      }
      setDoneKind(kind);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="card planner-input-card">
        <div className="capture-tabs">
          <button
            type="button"
            className={`chip ${source === 'text' ? 'active' : ''}`}
            aria-pressed={source === 'text'}
            data-testid="capture-src-text"
            onClick={() => setSource('text')}
          >
            📋 {t('capture.srcText')}
          </button>
          <button
            type="button"
            className={`chip ${source === 'image' ? 'active' : ''}`}
            aria-pressed={source === 'image'}
            data-testid="capture-src-image"
            onClick={() => setSource('image')}
          >
            📷 {t('capture.srcImage')}
          </button>
        </div>

        <textarea
          className="planner-input"
          data-testid="capture-text"
          placeholder={t('capture.placeholder')}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            resetOutput();
          }}
        />

        {source === 'image' && (
          <div className="capture-ocr-row">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              data-testid="capture-file"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void ocrFile(f);
              }}
            />
            <button type="button" className="btn secondary" data-testid="capture-pick" onClick={() => fileRef.current?.click()} disabled={ocrBusy}>
              {t('capture.pickImage')}
            </button>
            <span className="capture-lang-label">{t('capture.lang')}</span>
            <button
              type="button"
              className={`chip ${ocrLang === 'vie' ? 'brand' : ''}`}
              data-testid="capture-lang-vie"
              onClick={() => setOcrLang('vie')}
            >
              VI
            </button>
            <button
              type="button"
              className={`chip ${ocrLang === 'eng' ? 'brand' : ''}`}
              data-testid="capture-lang-eng"
              onClick={() => setOcrLang('eng')}
            >
              EN
            </button>
            {ocrBusy && <span className="muted" data-testid="capture-ocr-busy">{t('capture.ocrBusy', { pct: ocrPct ?? 0 })}</span>}
          </div>
        )}

        {ocrError && <div className="chip danger capture-error" data-testid="capture-ocr-error">{ocrError}</div>}

        <div className="planner-input-actions">
          <button type="button" className="btn primary" data-testid="capture-analyze" disabled={!text.trim() || ocrBusy} onClick={analyze}>
            🔍 {t('capture.analyze')}
          </button>
        </div>
      </div>

      {parsed && !parsed.matched && (
        <div className="card planner-input-card chip warn" data-testid="capture-error">
          {t(`capture.reason.${parsed.reason}` as TranslationKey)}
        </div>
      )}

      {parsed && parsed.matched && doneKind === null && (
        <div className="card planner-input-card" data-testid="capture-parsed">
          <div className="section-label">{t('capture.parsedTitle')}</div>
          <div className="capture-chips">
            <span className="chip">{t('capture.chipTitle')}: {parsed.title.slice(0, 40)}</span>
            {parsed.dateISO && <span className="chip">📅 {parsed.dateISO}</span>}
            {parsed.timeMin !== null && <span className="chip">🕐 {minutesToHhmm(parsed.timeMin)}</span>}
            {parsed.location && <span className="chip">📍 {parsed.location.slice(0, 30)}</span>}
            <span className="chip ok">{t(`capture.kind.${parsed.suggest}` as TranslationKey)}</span>
          </div>

          <div className="capture-kinds">
            {(['event', 'task', 'note', 'doc'] as CaptureKind[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`chip ${kind === k ? 'brand' : ''}`}
                data-testid={`capture-kind-${k}`}
                onClick={() => setKind(k)}
              >
                {t(`capture.kind.${k}` as TranslationKey)}
              </button>
            ))}
          </div>

          <div className="capture-form">
            <input className="input" data-testid="capture-title" value={form.title} placeholder={t('capture.titleLabel')} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            {(kind === 'event' || kind === 'task' || kind === 'doc') && (
              <input className="input" type="date" data-testid="capture-date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            )}
            {kind === 'event' && (
              <input className="input" type="time" data-testid="capture-time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            )}
            {kind === 'event' && (
              <input className="input" data-testid="capture-location" value={form.location} placeholder={t('capture.locationLabel')} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            )}
            {kind === 'note' && (
              <textarea className="planner-input capture-body" data-testid="capture-body" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            )}
          </div>

          <label className="capture-origin">
            <input type="checkbox" checked={saveOrigin} data-testid="capture-origin" onChange={(e) => setSaveOrigin(e.target.checked)} />
            <span>{t('capture.origin')}</span>
          </label>

          <div className="planner-apply-row">
            <button type="button" className="btn secondary" data-testid="capture-cancel" onClick={resetOutput}>
              {t('capture.cancel')}
            </button>
            <button
              type="button"
              className="btn primary"
              data-testid="capture-save"
              disabled={saving || (kind !== 'note' && !form.title.trim())}
              onClick={() => void save()}
            >
              ✅ {t('capture.save')}
            </button>
          </div>
          <div className="muted planner-transparency" style={{ marginTop: 6 }}>
            🔒 {t('capture.transparency')}
          </div>
        </div>
      )}

      {doneKind !== null && (
        <div className="card planner-done" data-testid="capture-done">
          <div style={{ fontSize: 40 }}>{doneKind === 'event' ? '📅' : doneKind === 'task' ? '✅' : doneKind === 'doc' ? '🗂️' : '📝'}</div>
          <div className="section-label">{t('capture.doneTitle')}</div>
          <div className="muted">{t(`capture.doneBody.${doneKind}` as TranslationKey)}</div>
          <div className="planner-done-actions">
            <button type="button" className="btn secondary" data-testid="capture-more" onClick={() => { setText(''); setParsed(null); setFileName(null); setDoneKind(null); }}>
              {t('capture.more')}
            </button>
            <button type="button" className="btn primary" data-testid="capture-home" onClick={() => navigate('/')}>
              {t('capture.goHome')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function CapturePage(): React.JSX.Element {
  const { t } = useI18n();
  const navigate = useNavigate();
  return (
    <>
      <header className="app-header">
        <div className="app-header-row">
          <button type="button" className="icon-btn" aria-label={t('common.back')} onClick={() => navigate('/')}>
            ‹
          </button>
          <div className="page-title">{t('capture.title')}</div>
          <span style={{ width: 44 }} />
        </div>
      </header>
      <CaptureBody />
    </>
  );
}
