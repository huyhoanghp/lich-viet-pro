/**
 * TimeGrid — view "Khối giờ" kéo-thả (Phase 10 #5, LOG #046; mở rộng 10#6
 * LOG #050: chạm ô trống tạo nhanh + kéo mép block đổi thời lượng).
 * Trục dọc 0–24h (56px/h, slot 30′). Sự kiện có giờ = block định vị tuyệt
 * đối. KÉO dọc block (pointer + touch-action:none) đổi giờ giữ thời lượng,
 * snap 15′ — chỉ block sự kiện ĐƠN (series hiển thị, không kéo). Nhả ngón
 * dưới ngưỡng 6px = click mở chi tiết (không drag). KÉO MÉP trên/dưới block
 * đổi giờ bắt đầu/kết thúc (giữ mép kia). CHẠM ô trống → tạo nhanh 60′;
 * chuột kéo ô trống → chọn khung. Ghi qua updateEvent — dirty + RT/cloud.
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

interface TimeGridProps {
  date: Date;
  events: EventDisplay[];
  onMove: (ev: EventDisplay, start: string, end: string) => void;
  onEventClick: (ev: EventDisplay) => void;
  /** 10#6: chạm/kéo ô trống → mở editor tạo nhanh với khung phút (0..1440). */
  onQuickCreate: (startMin: number, endMin: number) => void;
  /** 10#6: kéo mép block → đổi giờ bắt đầu/kết thúc. */
  onResize: (ev: EventDisplay, start: string, end: string) => void;
}

const DRAG_THRESHOLD_PX = 6;

function dayKeyOf(d: Date): string {
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
}

export function TimeGrid({ date, events, onMove, onEventClick, onQuickCreate, onResize }: TimeGridProps): React.JSX.Element {
  const { t } = useI18n();
  const totalH = 24 * PX_PER_HOUR;
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragDeltaMin, setDragDeltaMin] = useState(0);
  /** 10#6: block đang resize — range tạm (phút) để render preview. */
  const [resizePreview, setResizePreview] = useState<{ id: string; start: number; end: number } | null>(null);
  /** 10#6: selection khung trống (phút) — chỉ chuột. */
  const [blankSel, setBlankSel] = useState<{ start: number; end: number } | null>(null);

  const dragState = useRef<{
    id: string;
    startY: number;
    moved: boolean;
    ev: EventDisplay;
    mode: 'move' | ResizeMode;
  } | null>(null);
  const blankState = useRef<{ startY: number; active: boolean } | null>(null);

  // giữ delta mới nhất cho pointerup (state bất đồng bộ giữa move/up)
  const dragDeltaRef = useRef(0);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const dayKey = dayKeyOf(date);
  const timed = events.filter((ev) => !ev.allDay && ev.start.length > 10);
  const isToday = dayKey === dayKeyOf(new Date());
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

  /** phút trong ngày từ clientY (tương đối đỉnh lưới). */
  const yToMin = (clientY: number): number => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    return Math.max(0, Math.min(1440, ((clientY - rect.top) / PX_PER_HOUR) * 60));
  };

  const startDrag = (ev: EventDisplay, mode: 'move' | ResizeMode, e: React.PointerEvent): void => {
    if (ev.seriesId || !ev.eventId) return; // series read-only (ghi chú trong header)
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
      const g = resizeRange(isoMinutes(st.ev.start), isoMinutes(st.ev.end) || 1440, st.mode, dm);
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
    // 10#6: resize — tính range mới từ delta, gửi onResize
    const g = resizeRange(isoMinutes(st.ev.start), isoMinutes(st.ev.end) || 1440, st.mode, dragDeltaRef.current);
    if (g.changed) {
      const day = st.ev.start.slice(0, 10);
      const fmt = (m: number): string => {
        const hh = `${Math.floor(m / 60)}`.padStart(2, '0');
        const mm = `${m % 60}`.padStart(2, '0');
        return `${hh}:${mm}`;
      };
      const endOfs = g.end >= 1440 ? null : `${day}T${fmt(g.end)}`;
      onResize(
        st.ev,
        `${day}T${fmt(g.start)}`,
        endOfs ?? `${st.ev.end.slice(0, 10)}T00:00`, // chạm đáy → 00:00 (ngày của end cũ nếu cross-day)
      );
    }
  };

  /** 10#6: lưới trống — mouse: down/move/up chọn khung; touch: tap 60′ (kéo = cuộn native). */
  const blankDown = (e: React.PointerEvent): void => {
    if ((e.target as HTMLElement).closest('.tg-block')) return;
    if (e.pointerType === 'mouse') {
      // chặn text-selection/auto-scroll của browser trong lúc chọn khung
      e.preventDefault();
      blankState.current = { startY: e.clientY, active: true };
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
    if (e.pointerType === 'mouse') {
      const st = blankState.current;
      blankState.current = null;
      if (!st?.active) return;
      setBlankSel(null);
      const r = blankRangeFrom(yToMin(st.startY), yToMin(e.clientY));
      onQuickCreate(r.start, r.end);
    } else {
      // tap trên touch/cũ: không có blankState (down chỉ bắt mouse) → tap tại đây
      const m0 = yToMin(e.clientY);
      const r = blankRangeFrom(m0, m0);
      onQuickCreate(r.start, r.end);
    }
  };

  return (
    <div className="card tg-card" data-testid="timegrid">
      <div className="tg-note muted">{t('calendar.tgNote')}</div>
      <div className="tg-scroll">
        <div
          className="tg-grid"
          style={{ height: totalH }}
          ref={gridRef}
          onPointerDown={blankDown}
          onPointerMove={blankMove}
          onPointerUp={blankUp}
        >
          {/* nhãn giờ mỗi 2h */}
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="tg-hour-row" style={{ top: i * 2 * PX_PER_HOUR }}>
              <span className="tg-hour-label">{i * 2}h</span>
            </div>
          ))}
          {isToday && (
            <div className="tg-now" style={{ top: nowMin * (PX_PER_HOUR / 60) }} data-testid="tg-now" />
          )}
          {/* 10#6: preview selection khung trống (chuột) */}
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
          {timed.map((ev) => {
            const resizing = resizePreview?.id === ev.id;
            const g = resizing
              ? blockGeometry(resizePreview.start, resizePreview.end)
              : blockGeometry(isoMinutes(ev.start), isoMinutes(ev.end) || 1440);
            const dragging = dragId === ev.id;
            const dyPx = dragging ? dragDeltaMin * (PX_PER_HOUR / 60) : 0;
            const draggable = !ev.seriesId && !!ev.eventId;
            return (
              <button
                key={ev.id}
                type="button"
                data-testid={`tg-block`}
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
                {/* 10#6: mép resize — stopPropagation để không kích hoạt move */}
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
          })}
        </div>
      </div>
    </div>
  );
}
