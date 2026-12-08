import { useEffect, useState } from 'react';
import {
  getEventsBetween,
  onEventsChanged,
  type EventDisplay,
} from './eventService';

/** Nạp sự kiện trong [from, to]; tự nạp lại khi dữ liệu thay đổi. */
export function useEventRange(
  from: Date,
  to: Date,
): EventDisplay[] | null {
  const [events, setEvents] = useState<EventDisplay[] | null>(null);
  const key = `${from.getFullYear()}-${from.getMonth()}-${from.getDate()}|${to.getFullYear()}-${to.getMonth()}-${to.getDate()}`;

  useEffect(() => {
    let alive = true;
    const load = (): void => {
      void getEventsBetween(from, to).then((list) => {
        if (alive) setEvents(list);
      });
    };
    load();
    const off = onEventsChanged(load);
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return events;
}

/** Map theo ngày ISO để render chấm trên ô lịch. */
export function groupEventsByDate(events: EventDisplay[] | null): Map<string, EventDisplay[]> {
  const map = new Map<string, EventDisplay[]>();
  if (!events) return map;
  for (const ev of events) {
    const list = map.get(ev.date);
    if (list) list.push(ev);
    else map.set(ev.date, [ev]);
  }
  return map;
}
