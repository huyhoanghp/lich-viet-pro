/**
 * TimeGrid — view "Khối giờ" kéo-thả (Phase 10 #5, LOG #046).
 * Trục dọc 0–24h (56px/h, slot 30′). Sự kiện có giờ = block định vị tuyệt
 * đối. KÉO dọc (pointer + touch-action:none) đổi giờ giữ thời lượng, snap
 * 15′ — chỉ block sự kiện ĐƠN (series hiển thị, không kéo — đổi sẽ tác động
 * toàn chuỗi). Nhả ngón dưới ngưỡng 6px = click mở chi tiết (không drag).
 * Ghi qua updateEvent(startDate/startTime/endDate/endTime) — dirty + RT/cloud.
 */
import { useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import type { EventDisplay } from '../events/eventService';
import { blockGeometry, isoMinutes, PX_PER_HOUR, shiftTimes } from './timeGridUtils';

interface TimeGridProps {
  date: Date;
  events: EventDisplay[];
  onMove: (ev: EventDisplay, start: string, end: string) => void;
  onEventClick: (ev: EventDisplay) => void;
}

const DRAG_THRESHOLD_PX = 6;

function dayKeyOf(d: Date): string {
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
}

export function TimeGrid({ date, events, onMove, onEventClick }: TimeGridProps): React.JSX.Element {
  const { t } = useI18n();
  const totalH = 24 * PX_PER_HOUR;
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragDeltaMin, setDragDeltaMin] = useState(0);
  const dragState = useRef<{ id: string; startY: number; moved: boolean; ev: EventDisplay } | null>(null);

  const dayKey = dayKeyOf(date);
  const timed = events.filter((ev) => !ev.allDay && ev.start.length > 10);
  const isToday = dayKey === dayKeyOf(new Date());
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();

  const startDrag = (ev: EventDisplay, e: React.PointerEvent): void => {
    if (ev.seriesId || !ev.eventId) return; // series read-only (ghi chú trong header)
    dragState.current = { id: ev.id, startY: e.clientY, moved: false, ev };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  // giữ delta mới nhất cho pointerup (state bất đồng bộ giữa move/up)
  const dragDeltaRef = useRef(0);
  const moveDrag = (e: React.PointerEvent): void => {
    const st = dragState.current;
    if (!st) return;
    const dy = e.clientY - st.startY;
    if (Math.abs(dy) > DRAG_THRESHOLD_PX) st.moved = true;
    if (st.moved) {
      const dm = Math.round((dy / (PX_PER_HOUR / 60)) / 15) * 15;
      dragDeltaRef.current = dm;
      setDragId(st.id);
      setDragDeltaMin(dm);
    }
  };

  const endDrag = (): void => {
    const st = dragState.current;
    dragState.current = null;
    if (!st) return;
    setDragId(null);
    setDragDeltaMin(0);
    if (!st.moved) {
      onEventClick(st.ev);
      return;
    }
    const r = shiftTimes(st.ev.start, st.ev.end, dragDeltaRef.current);
    if (r.changed) onMove(st.ev, r.start, r.end);
  };

  return (
    <div className="card tg-card" data-testid="timegrid">
      <div className="tg-note muted">{t('calendar.tgNote')}</div>
      <div className="tg-scroll">
        <div className="tg-grid" style={{ height: totalH }}>
          {/* nhãn giờ mỗi 2h */}
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="tg-hour-row" style={{ top: i * 2 * PX_PER_HOUR }}>
              <span className="tg-hour-label">{i * 2}h</span>
            </div>
          ))}
          {isToday && (
            <div className="tg-now" style={{ top: nowMin * (PX_PER_HOUR / 60) }} data-testid="tg-now" />
          )}
          {timed.map((ev) => {
            const g = blockGeometry(isoMinutes(ev.start), isoMinutes(ev.end) || 1440);
            const dragging = dragId === ev.id;
            const dyPx = dragging ? dragDeltaMin * (PX_PER_HOUR / 60) : 0;
            const draggable = !ev.seriesId && !!ev.eventId;
            return (
              <button
                key={ev.id}
                type="button"
                data-testid={`tg-block`}
                data-ev={ev.id}
                className={`tg-block${draggable ? '' : ' fixed'}${dragging ? ' dragging' : ''}`}
                style={{ top: g.top + dyPx, height: g.height, background: ev.color ?? '#2563EB' }}
                onPointerDown={(e) => draggable && startDrag(ev, e)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <span className="tg-block-title">{ev.title}</span>
                <span className="tg-block-time">{ev.start.slice(11, 16)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
