/**
 * TimeGrid — view "Khối giờ" kéo-thả (Phase 10 #5, LOG #046; mở rộng 10#6
 * LOG #050: chạm ô trống tạo nhanh + kéo mép block đổi thời lượng + CHẾ ĐỘ
 * TUẦN nhiều cột LOG #051).
 * Trục dọc 0–24h (56px/h, slot 30′). Sự kiện có giờ = block định vị tuyệt
 * đối. KÉO dọc block (pointer + touch-action:none) đổi giờ giữ thời lượng,
 * snap 15′ — chỉ block sự kiện ĐƠN (series hiển thị, không kéo). Nhả ngón
 * dưới ngưỡng 6px = click mở chi tiết (không drag). KÉO MÉP trên/dưới block
 * đổi giờ bắt đầu/kết thúc (giữ mép kia). CHẠM ô trống → tạo nhanh 60′;
 * chuột kéo ô trống → chọn khung (theo ngày của CỘT). Chế độ TUẦN: 7 cột
 * song song, mỗi cột một ngày. Ghi qua updateEvent — dirty + RT/cloud.
 */
import { useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import type { EventDisplay } from '../events/eventService';
import {
  blockGeometry,
  blankRangeFrom,
  isoMinutes,
  PX_PER_HOUR,
  resizeRange,
  type ResizeMode,
  shiftTimes,
} from './timeGridUtils';
import { endMinutesFrom } from '../../lib/timeSpan';
import { nextDayISO } from './timeGridUtils';

interface TimeGridProps {
  /** Ngày (đơn) — chế độ ngày. */
  date: Date;
  /** 10#6 (LOG #051): nhiều ngày → chế độ TUẦN (mỗi ngày 1 cột). */
  days?: Date[];
  events: EventDisplay[];
  /** 10#6-C (LOG #053): giờ làm việc — tô mờ ngoài khoảng này. */
  workRange?: { start: number; end: number; dim: boolean };
  onMove: (ev: EventDisplay, start: string, end: string) => void;
  onEventClick: (ev: EventDisplay) => void;
  /** 10#6: chạm/kéo ô trống → mở editor tạo nhanh (ngày + khung phút). */
  onQuickCreate: (day: Date, startMin: number, endMin: number) => void;
  /** 10#6: kéo mép block → đổi giờ bắt đầu/kết thúc. */
  onResize: (ev: EventDisplay, start: string, end: string) => void;
}

const DRAG_THRESHOLD_PX = 6;

function dayKeyOf(d: Date): string {
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
}

export function TimeGrid({ date, days, events, workRange, onMove, onEventClick, onQuickCreate, onResize }: TimeGridProps): React.JSX.Element {
  const { t, language } = useI18n();
  const totalH = 24 * PX_PER_HOUR;
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragDeltaMin, setDragDeltaMin] = useState(0);
  const [resizePreview, setResizePreview] = useState<{ id: string; start: number; end: number } | null>(null);
  const [blankSel, setBlankSel] = useState<{ start: number; end: number } | null>(null);

  const dragState = useRef<{ id: string; startY: number; moved: boolean; ev: EventDisplay; mode: 'move' | ResizeMode } | null>(null);
  const blankState = useRef<{ startY: number; active: boolean; day: Date } | null>(null);

  const dragDeltaRef = useRef(0);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const week = days && days.length > 1 ? days : null;
  const dayList = week ?? [date];
  const timed = events.filter((ev) => !ev.allDay && ev.start.length > 10);
  const isTodayKey = dayKeyOf(new Date());
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const locale = language === 'vi' ? 'vi-VN' : 'en-US';

  const yToMin = (clientY: number): number => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    return Math.max(0, Math.min(1440, ((clientY - rect.top) / PX_PER_HOUR) * 60));
  };

  const startDrag = (ev: EventDisplay, mode: 'move' | ResizeMode, e: React.PointerEvent): void => {
    if (ev.seriesId || !ev.eventId) return;
    dragState.current = { id: ev.id, startY: e.clientY, moved: false, ev, mode };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: React.PointerEvent): void => {
    const st = dragState.current;
    if (!st) return;
    const dy = e.clientY - st.startY;
    if (Math.abs(dy) > DRAG_THRESHOLD_PX) st.moved = true;
    if (!st.moved) return;
    const dm = Math.round((dy / (PX_PER_HOUR / 60)) / 15) * 15;
    dragDeltaRef.current = dm;
    if (st.mode === 'move') {
      setDragId(st.id);
      setDragDeltaMin(dm);
    } else {
      const g = resizeRange(isoMinutes(st.ev.start), endMinutesFrom(st.ev.start, st.ev.end) ?? 1440, st.mode, dm);
      setResizePreview({ id: st.id, start: g.start, end: g.end });
    }
  };

  const endDrag = (): void => {
    const st = dragState.current;
    dragState.current = null;
    setDragId(null);
    setDragDeltaMin(0);
    setResizePreview(null);
    if (!st) return;
    if (!st.moved) {
      onEventClick(st.ev);
      return;
    }
    if (st.mode === 'move') {
      const r = shiftTimes(st.ev.start, st.ev.end, dragDeltaRef.current);
      if (r.changed) onMove(st.ev, r.start, r.end);
      return;
    }
    const g = resizeRange(isoMinutes(st.ev.start), endMinutesFrom(st.ev.start, st.ev.end) ?? 1440, st.mode, dragDeltaRef.current);
    if (g.changed) {
      const day = st.ev.start.slice(0, 10);
      const fmt = (m: number): string => `${`${Math.floor(m / 60)}`.padStart(2, '0')}:${`${m % 60}`.padStart(2, '0')}`;
      if (g.end >= 1440) {
        // LOG #067: kéo qua đáy lưới → end = ngày kế T00:xx (giữ phần khuya thay vì ép 00:00)
        const eOfs = g.end - 1440;
        onResize(st.ev, `${day}T${fmt(g.start)}`, eOfs === 0 ? `${nextDayISO(day)}T00:00` : `${nextDayISO(day)}T${fmt(eOfs)}`);
        return;
      }
      onResize(st.ev, `${day}T${fmt(g.start)}`, `${day}T${fmt(g.end)}`);
    }
  };

  /** ngày của vùng nhận sự kiện — đọc từ data-day (tránh closure tạo trong render). */
  const dayFromTarget = (el: HTMLElement): Date => {
    const key = el.dataset.day ?? dayKeyOf(date);
    return new Date(`${key}T12:00:00`);
  };

  /** ô trống — mouse: chọn khung; touch: tap 60′. ngày = data-day của cột/lưới. */
  const blankDown = (e: React.PointerEvent): void => {
    if ((e.target as HTMLElement).closest('.tg-block')) return;
    if (e.pointerType === 'mouse') {
      e.preventDefault(); // chặn text-selection auto-scroll
      blankState.current = { startY: e.clientY, active: true, day: dayFromTarget(e.currentTarget as HTMLElement) };
      const m0 = yToMin(e.clientY);
      setBlankSel({ start: m0, end: m0 });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };
  const blankMove = (e: React.PointerEvent): void => {
    const st = blankState.current;
    if (!st?.active) return;
    setBlankSel(blankRangeFrom(yToMin(st.startY), yToMin(e.clientY)));
  };
  const blankUp = (e: React.PointerEvent): void => {
    if ((e.target as HTMLElement).closest('.tg-block')) return;
    const day = dayFromTarget(e.currentTarget as HTMLElement);
    if (e.pointerType === 'mouse') {
      const st = blankState.current;
      blankState.current = null;
      if (!st?.active) return;
      setBlankSel(null);
      const r = blankRangeFrom(yToMin(st.startY), yToMin(e.clientY));
      onQuickCreate(st.day, r.start, r.end);
    } else {
      const m0 = yToMin(e.clientY);
      const r = blankRangeFrom(m0, m0);
      onQuickCreate(day, r.start, r.end);
    }
  };

  /** blocks của 1 ngày + now-line */
  const renderBlocks = (day: Date): React.JSX.Element[] => {
    const key = dayKeyOf(day);
    return timed
      .filter((ev) => ev.start.slice(0, 10) === key)
      .map((ev) => {
        const resizing = resizePreview?.id === ev.id;
        const g = resizing
          ? blockGeometry(resizePreview.start, resizePreview.end)
          // LOG #067: end qua nửa đêm → vẽ tới đáy lưới (1440) thay vì phập thành 30′
          : blockGeometry(isoMinutes(ev.start), Math.min(1440, endMinutesFrom(ev.start, ev.end) ?? 1440));
        const dragging = dragId === ev.id;
        const dyPx = dragging ? dragDeltaMin * (PX_PER_HOUR / 60) : 0;
        const draggable = !ev.seriesId && !!ev.eventId;
        return (
          <button
            key={ev.id}
            type="button"
            data-testid="tg-block"
            data-ev={ev.id}
            className={`tg-block${draggable ? '' : ' fixed'}${dragging ? ' dragging' : ''}${resizing ? ' resizing' : ''}`}
            style={{ top: g.top + dyPx, height: g.height, background: ev.color ?? '#2563EB' }}
            onPointerDown={(e) => draggable && startDrag(ev, 'move', e)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <span className="tg-block-title">{ev.title}</span>
            <span className="tg-block-time">{ev.start.slice(11, 16)}</span>
            {draggable && (
              <>
                <span
                  className="tg-handle tg-handle-top"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (draggable) startDrag(ev, 'resize-start', e);
                  }}
                />
                <span
                  className="tg-handle tg-handle-bottom"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (draggable) startDrag(ev, 'resize-end', e);
                  }}
                />
              </>
            )}
          </button>
        );
      });
  };

  const hourRows = Array.from({ length: 12 }, (_, i) => (
    <div key={i} className="tg-hour-row" style={{ top: i * 2 * PX_PER_HOUR }}>
      <span className="tg-hour-label">{i * 2}h</span>
    </div>
  ));

  /** 2 dải tô mờ ngoài giờ làm (10#6-C LOG #053) — pointer-events none. */
  const outsideShading = (key: string): React.JSX.Element[] => {
    if (!workRange?.dim) return [];
    const px = (min: number): number => min * (PX_PER_HOUR / 60);
    const els: React.JSX.Element[] = [];
    if (workRange.start > 0) {
      els.push(<div key={`${key}-a`} className="tg-outside" style={{ top: 0, height: px(workRange.start) }} />);
    }
    if (workRange.end < 1440) {
      els.push(<div key={`${key}-b`} className="tg-outside" style={{ top: px(workRange.end), height: totalH - px(workRange.end) }} />);
    }
    return els;
  };

  if (week) {
    // CHẾ ĐỘ TUẦN (LOG #051): cột nhãn giờ + 7 cột ngày
    return (
      <div className="card tg-card" data-testid="timegrid">
        <div className="tg-note muted">{t('calendar.tgNote')}</div>
        <div className="tg-week-head">
          <span className="tg-week-head-cell tg-week-head-hour" />
          {dayList.map((d) => (
            <div key={dayKeyOf(d)} className={`tg-week-head-cell${dayKeyOf(d) === isTodayKey ? ' today' : ''}`}>
              <span className="tg-week-head-wd">{new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d)}</span>
              <b className="tg-week-head-num">{d.getDate()}</b>
            </div>
          ))}
        </div>
        <div className="tg-scroll">
          <div className="tg-grid tg-grid-week" style={{ height: totalH }} ref={gridRef}>
            <div className="tg-week-hours">{hourRows}</div>
            {dayList.map((d) => (
              <div
                key={dayKeyOf(d)}
                className="tg-col"
                data-day={dayKeyOf(d)}
                onPointerDown={blankDown}
                onPointerMove={blankMove}
                onPointerUp={blankUp}
              >
                {dayKeyOf(d) === isTodayKey && (
                  <div className="tg-now" style={{ top: nowMin * (PX_PER_HOUR / 60) }} />
                )}
                {outsideShading(dayKeyOf(d))}
                {renderBlocks(d)}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // CHẾ ĐỘ NGÀY (giữ nguyên layout cũ — E2E phụ thuộc)
  return (
    <div className="card tg-card" data-testid="timegrid">
      <div className="tg-note muted">{t('calendar.tgNote')}</div>
      <div className="tg-scroll">
        <div className="tg-grid" style={{ height: totalH }} ref={gridRef} data-day={dayKeyOf(date)} onPointerDown={blankDown} onPointerMove={blankMove} onPointerUp={blankUp}>
          {hourRows}
          {dayKeyOf(date) === isTodayKey && (
            <div className="tg-now" style={{ top: nowMin * (PX_PER_HOUR / 60) }} data-testid="tg-now" />
          )}
          {blankSel && (
            <div
              className="tg-blank-sel"
              data-testid="tg-blank-sel"
              style={{
                top: blankSel.start * (PX_PER_HOUR / 60),
                height: Math.max(8, (blankSel.end - blankSel.start) * (PX_PER_HOUR / 60)),
              }}
            />
          )}
          {outsideShading('day')}
          {renderBlocks(date)}
        </div>
      </div>
    </div>
  );
}
