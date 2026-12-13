import { useEffect, useState } from 'react';
import { db } from '../../db/db';
import { useI18n } from '../../i18n';
import type { EventSource, SyncStatus } from '../../db/types';
import {
  deleteEvent,
  duplicateEvent,
  splitOccurrenceFromSeries,
  type EventDisplay,
} from './eventService';
import { saveTemplateFromEvent } from './eventTemplates';
import type { EditingTarget } from './EventEditor';

interface EventDetailSheetProps {
  event: EventDisplay | null;
  onClose: () => void;
  /** onEdit(target) — AppPage mở EventEditor với target này */
  onEdit: (target: EditingTarget) => void;
}

/**
 * Bottom sheet chi tiết sự kiện + hành động (§10.3):
 * sự kiện đơn → sửa/xóa trực tiếp; occurrence của chuỗi → chọn
 * "chỉ lần này" hoặc "toàn bộ chuỗi" cho cả sửa và xóa.
 */
export function EventDetailSheet({ event, onClose, onEdit }: EventDetailSheetProps): React.JSX.Element | null {
  const { t, formatTime } = useI18n();
  const [anchorId, setAnchorId] = useState<string | null>(null);
  const [lunarText, setLunarText] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<'single' | 'series' | null>(null);
  const [syncInfo, setSyncInfo] = useState<{ source: EventSource; syncStatus: SyncStatus } | null>(null);
  const [tplSaved, setTplSaved] = useState(false);

  useEffect(() => {
    if (!event) {
      void (async () => {
        setSyncInfo(null);
        setLunarText(null);
      })();
      return;
    }
    void (async () => {
      setTplSaved(false);
      if (event.eventId) {
        setAnchorId(event.eventId);
        const row = await db.events.get(event.eventId);
        if (row) setSyncInfo({ source: row.source, syncStatus: row.syncStatus });
        return;
      }
      if (!event.seriesId) return;
      const anchor = await db.events.where('seriesId').equals(event.seriesId).first();
      setAnchorId(anchor?.id ?? null);
      if (!anchor) return;
      setSyncInfo({ source: anchor.source, syncStatus: anchor.syncStatus });
      const series = await db.eventSeries.get(event.seriesId as string);
      if (series?.ruleType === 'lunar') {
        try {
          const { parseLunarRule } = await import('../../engines/recurrence/lunar');
          const rule = parseLunarRule(series.rule);
          if (rule) {
            setLunarText(
              t('event.lunarInfo', {
                day: rule.lunarDay,
                month: rule.lunarMonth,
                leap: rule.isLeapMonth ? ' (N)' : '',
              }),
            );
          }
        } catch {
          // bỏ qua hiển thị quy tắc
        }
      }
    })();
  }, [event, t]);

  if (!event) return null;

  const isSeries = event.seriesId !== null;

  const timeText = event.allDay
    ? t('dashboard.allDay')
    : (() => {
        const s = new Date(event.start.length === 10 ? `${event.start}T09:00:00` : event.start);
        if (Number.isNaN(s.getTime())) return '';
        const e = event.end && event.end.length > 10 ? new Date(event.end) : null;
        const eTxt = e && !Number.isNaN(e.getTime()) ? ` – ${formatTime(e)}` : '';
        return `${formatTime(s)}${eTxt}`;
      })();

  const doDelete = async (): Promise<void> => {
    if (!confirming || !anchorId) {
      onClose();
      return;
    }
    await deleteEvent(anchorId, {
      mode: confirming === 'single' ? 'single' : 'series',
      occurrenceDate: event.date,
    });
    setConfirming(null);
    onClose();
  };

  /** 8.6 Nhân bản: bản sao đơn tại ngày occurrence — mở editor để ND chỉnh tiếp. */
  const doDuplicate = async (): Promise<void> => {
    if (!anchorId) return;
    const newId = await duplicateEvent(anchorId, t('event.duplicateSuffix'), event.date);
    onClose();
    if (newId) onEdit({ eventId: newId, occurrenceDate: null, scope: 'series' });
  };

  /** 8.2 Tách 1 lần khỏi chuỗi: lần đó thành sự kiện độc lập; chuỗi ẩn lần đó. */
  const doSplit = async (): Promise<void> => {
    if (!anchorId || !event.seriesId) return;
    await splitOccurrenceFromSeries(anchorId, event.date);
    onClose();
  };

  /** 8.9 Lưu sự kiện làm mẫu tạo nhanh (dùng dữ liệu anchor). */
  const doSaveTemplate = async (): Promise<void> => {
    if (!anchorId) return;
    const row = await db.events.get(anchorId);
    if (!row) return;
    await saveTemplateFromEvent(row);
    setTplSaved(true);
  };

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t('event.detailTitle')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <div className="sheet-head">
          <div className="sheet-title">{t('event.detailTitle')}</div>
          <button type="button" className="icon-btn" aria-label={t('event.close')} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="sheet-body">
          <div className="detail-card">
            <div className="detail-title">
              {event.color && <span className="detail-color" style={{ background: event.color }} />}
              {event.title}
            </div>
            <div className="detail-time">{timeText}</div>
            <div className="detail-badges">
              {isSeries && <span className="detail-badge">{t('event.seriesInfo')}</span>}
              {syncInfo && (
                <span className={`detail-badge sync-badge ${syncInfo.syncStatus}`}>
                  {t(`badge.${syncInfo.source}`)} · {t(`badge.${syncInfo.syncStatus}`)}
                </span>
              )}
            </div>
            {event.location && (
              <div className="detail-line detail-loc">
                <span>📍 {event.location}</span>
                {/* 10#6 (LOG #050): mở Google Maps từ địa điểm */}
                <a
                  className="btn-map"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  🗺 {t('event.openMap')}
                </a>
              </div>
            )}
            {event.notes && <div className="detail-line">📝 {event.notes}</div>}
            {event.reminders.length > 0 && (
              <div className="detail-line">🔔 {event.reminders.map((r) => `${r}′`).join(', ')}</div>
            )}
            {lunarText && <div className="field-hint">{lunarText}</div>}
          </div>
        </div>

        {confirming === null ? (
          <div className="sheet-actions column">
            <div className="sheet-actions">
              <button type="button" className="btn secondary" disabled={!anchorId} onClick={() => void doDuplicate()}>
                ⧉ {t('event.duplicate')}
              </button>
              <button
                type="button"
                className="btn secondary"
                disabled={!anchorId || tplSaved}
                onClick={() => void doSaveTemplate()}
              >
                {tplSaved ? `✓ ${t('event.templateSaved')}` : `💾 ${t('event.templateSave')}`}
              </button>
            </div>
            {isSeries ? (
              <>
                <div className="sheet-actions">
                  <button
                    type="button"
                    className="btn primary"
                    disabled={!anchorId}
                    onClick={() => anchorId && onEdit({ eventId: anchorId, occurrenceDate: event.date, scope: 'single' })}
                  >
                    {t('event.editSingle')}
                  </button>
                  <button
                    type="button"
                    className="btn secondary"
                    disabled={!anchorId}
                    onClick={() => anchorId && onEdit({ eventId: anchorId, occurrenceDate: null, scope: 'series' })}
                  >
                    {t('event.editSeries')}
                  </button>
                </div>
                <div className="sheet-actions">
                  <button type="button" className="btn secondary" disabled={!anchorId} onClick={() => void doSplit()}>
                    ✂ {t('event.splitSingle')}
                  </button>
                </div>
                <div className="sheet-actions">
                  <button type="button" className="btn danger" disabled={!anchorId} onClick={() => setConfirming('single')}>
                    {t('event.deleteSingle')}
                  </button>
                  <button type="button" className="btn danger" disabled={!anchorId} onClick={() => setConfirming('series')}>
                    {t('event.deleteSeries')}
                  </button>
                </div>
              </>
            ) : (
              <div className="sheet-actions">
                <button
                  type="button"
                  className="btn primary"
                  disabled={!anchorId}
                  onClick={() => anchorId && onEdit({ eventId: anchorId, occurrenceDate: null, scope: 'series' })}
                >
                  {t('event.edit')}
                </button>
                <button type="button" className="btn danger" disabled={!anchorId} onClick={() => setConfirming('single')}>
                  {t('event.delete')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="sheet-actions column">
            <div className="form-error">
              {t('event.confirmDeleteTitle')} {t('event.confirmDeleteBody')}
            </div>
            <div className="sheet-actions">
              <button type="button" className="btn secondary" onClick={() => setConfirming(null)}>
                {t('event.cancel')}
              </button>
              <button type="button" className="btn danger" onClick={() => void doDelete()}>
                {t('event.delete')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
