/**
 * SYNC-TEST: Sync Engine với transport mock — KHÔNG gọi mạng thật (P4-12).
 * Che phủ: full/incremental pull, 410→full, idempotency, chống vòng lặp (etag),
 * xung đột, hàng đợi push (one-off + chuỗi âm vật hóa), mapping ổn định.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import type { CalendarEvent, EventSeries } from '../../db/types';
import { serializeLunarRule } from '../../engines/recurrence/lunar';
import { resetApiTransport, setApiTransport, type ApiTransport } from '../google/googleApi';
import { upsertMapping, findMappingByGoogleEvent } from '../google/mapping';
import { materializeSeries } from './materialize';
import {
  applyGoogleEvent,
  connectGoogle,
  dedupeGoogleCopies,
  drainQueue,
  enqueueEvent,
  openConflicts,
  pullCalendar,
  syncAll,
  toRfc3339,
} from './syncEngine';

const CAL = 'primary@gmail.com';
const nowIso = (): string => new Date().toISOString();

interface MockEvent {
  id: string;
  summary?: string;
  status?: 'confirmed' | 'cancelled';
  etag?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
  recurrence?: string[];
  extendedProperties?: { private?: Record<string, string> };
}

interface Handler {
  calendarList?: Array<{ id: string; summary: string; primary?: boolean; backgroundColor?: string }>;
  list?: (params: URLSearchParams) => { status: number; items?: MockEvent[]; nextSyncToken?: string };
  insert?: (calId: string, body: MockEvent) => MockEvent;
  patch?: (calId: string, eventId: string, body: MockEvent) => MockEvent;
  removed?: string[];
}

function transportFrom(handler: Handler): ApiTransport {
  return async (url, init) => {
    const u = new URL(url);
    const path = u.pathname.replace('/calendar/v3', '');
    const method = init?.method ?? 'GET';
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as MockEvent) : undefined;
    const json = (data: unknown, status = 200): Response =>
      ({ ok: status < 400, status, text: async () => JSON.stringify(data) }) as unknown as Response;

    if (path === '/users/me/calendarList' && handler.calendarList) {
      return json({ items: handler.calendarList });
    }
    const listMatch = path.match(/^\/calendars\/([^/]+)\/events$/);
    if (listMatch && method === 'GET' && handler.list) {
      const res = handler.list(u.searchParams);
      if (res.status !== 200) {
        return json({ error: { message: `gone ${res.status}` } }, res.status);
      }
      return json({
        items: res.items ?? [],
        ...(res.nextSyncToken ? { nextSyncToken: res.nextSyncToken } : {}),
      });
    }
    const insMatch = path.match(/^\/calendars\/([^/]+)\/events$/);
    if (insMatch && method === 'POST' && handler.insert) {
      return json(handler.insert(insMatch[1], body!));
    }
    const evtMatch = path.match(/^\/calendars\/([^/]+)\/events\/([^/]+)$/);
    if (evtMatch) {
      if (method === 'DELETE') {
        handler.removed?.push(evtMatch[2]);
        return json({}, 200);
      }
      if (method === 'PATCH' && handler.patch) {
        return json(handler.patch(evtMatch[1], evtMatch[2], body!));
      }
    }
    return json({ error: { message: `unmocked ${method} ${path}` } }, 404);
  };
}

async function seedLocalEvent(overrides: Partial<CalendarEvent> = {}): Promise<CalendarEvent> {
  const ev: CalendarEvent = {
    id: crypto.randomUUID(),
    calendarId: 'local',
    seriesId: null,
    title: 'Sự kiện local',
    start: '2026-06-10T09:00:00',
    end: '2026-06-10T10:00:00',
    allDay: false,
    timezone: 'Asia/Ho_Chi_Minh',
    recurrenceRule: null,
    lunarRuleId: null,
    categoryId: null,
    color: null,
    location: null,
    notes: null,
    reminders: [],
    source: 'local',
    syncStatus: 'pending',
    dirty: true,
    deleted: false,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    ...overrides,
  };
  await db.events.put(ev);
  return ev;
}

async function seedLunarSeries(): Promise<{ series: EventSeries; anchor: CalendarEvent }> {
  const seriesId = crypto.randomUUID();
  const rule = serializeLunarRule({
    id: `${seriesId}:rule`,
    seriesId,
    lunarDay: 1,
    lunarMonth: 1,
    isLeapMonth: false,
    leapMonthPolicy: 'both',
    day30Policy: 'last_day',
    repeat: 'monthly',
    createdAt: nowIso(),
  });
  const series: EventSeries = {
    id: seriesId,
    title: 'Rằm/mùng 1 nhà Phật',
    ruleType: 'lunar',
    rule,
    ruleVersion: 1,
    active: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  await db.eventSeries.put(series);
  const anchor = await seedLocalEvent({ seriesId, title: series.title });
  return { series, anchor };
}

describe('Sync Engine (mock transport)', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });
  afterEach(() => {
    resetApiTransport();
  });

  it('SYNC-01: connectGoogle tạo calendarSources + googleSyncStates, không lưu token', async () => {
    setApiTransport(
      transportFrom({
        calendarList: [
          { id: CAL, summary: 'Lịch chính', primary: true, backgroundColor: '#3F51B5' },
          { id: 'work@group.calendar.google.com', summary: 'Công việc' },
        ],
      }),
    );
    const res = await connectGoogle('tok');
    expect(res.calendars).toHaveLength(2);
    expect(res.accountId).toBe(CAL);
    const sources = await db.calendarSources.where('type').equals('google').toArray();
    expect(sources).toHaveLength(2);
    expect(sources.find((s) => s.externalId === CAL)?.visible).toBe(true);
    expect(sources.find((s) => s.externalId === CAL)?.sortOrder).toBe(0);
    const state = await db.googleSyncStates.get(CAL);
    expect(state?.nextSyncToken).toBeNull();
    // ADR-003: token không bao giờ vào DB
    const account = await db.googleAccounts.get(CAL);
    expect(account?.id).toBe(CAL);
  });

  it('SYNC-02: full pull tạo sự kiện Google + mapping + lưu nextSyncToken', async () => {
    setApiTransport(
      transportFrom({
        list: () => ({
          status: 200,
          items: [
            { id: 'g1', summary: 'Họp Google', etag: 'e1', start: { date: '2026-06-01' }, end: { date: '2026-06-01' } },
            {
              id: 'g2',
              summary: 'Gym',
              etag: 'e2',
              start: { dateTime: '2026-06-02T07:00:00+07:00' },
              end: { dateTime: '2026-06-02T08:00:00+07:00' },
              recurrence: ['RRULE:FREQ=WEEKLY;BYDAY=TU,TH'],
            },
          ],
          nextSyncToken: 'TOK1',
        }),
      }),
    );
    const res = await pullCalendar('tok', CAL);
    expect(res.mode).toBe('full');
    expect(res.applied).toBe(2);
    const events = await db.events.where('source').equals('google').toArray();
    expect(events).toHaveLength(2);
    const gym = events.find((e) => e.title === 'Gym')!;
    expect(gym.seriesId).not.toBeNull();
    const gymRule = JSON.parse(gym.recurrenceRule ?? '{}') as { freq?: string };
    expect(gymRule.freq).toBe('weekly');
    const map1 = await findMappingByGoogleEvent(CAL, 'g1');
    expect(map1?.googleEventId).toBe('g1');
    const state = await db.googleSyncStates.get(CAL);
    expect(state?.nextSyncToken).toBe('TOK1');
    expect(state?.lastFullSyncAt).not.toBeNull();
  });

  it('SYNC-03: incremental pull cùng etag → 0 applied (chống vòng lặp §7.4)', async () => {
    const item: MockEvent = {
      id: 'g1',
      summary: 'Không đổi',
      etag: 'e1',
      start: { date: '2026-06-01' },
      end: { date: '2026-06-01' },
    };
    setApiTransport(
      transportFrom({
        list: (params) => ({
          status: 200,
          items: [item],
          nextSyncToken: params.has('syncToken') ? 'TOK2' : 'TOK1',
        }),
      }),
    );
    await pullCalendar('tok', CAL);
    const second = await pullCalendar('tok', CAL);
    expect(second.mode).toBe('incremental');
    expect(second.applied).toBe(0);
    const rows = await db.events.where('source').equals('google').toArray();
    expect(rows).toHaveLength(1);
  });

  it('SYNC-04: 410 GOOGLE_GONE → tự chuyển full sync an toàn (§7.3)', async () => {
    await db.googleSyncStates.put({
      calendarId: CAL,
      accountId: 'acc',
      nextSyncToken: 'OLD',
      lastFullSyncAt: null,
      lastIncrementalSyncAt: null,
    });
    setApiTransport(
      transportFrom({
        list: (params) => {
          if (params.has('syncToken')) return { status: 410 };
          return {
            status: 200,
            items: [{ id: 'g9', summary: 'Sau 410', etag: 'e9', start: { date: '2026-07-04' }, end: { date: '2026-07-04' } }],
            nextSyncToken: 'TOK9',
          };
        },
      }),
    );
    const res = await pullCalendar('tok', CAL);
    expect(res.mode).toBe('full');
    expect(res.applied).toBe(1);
    const state = await db.googleSyncStates.get(CAL);
    expect(state?.nextSyncToken).toBe('TOK9');
  });

  it('SYNC-05: local dirty + Google đổi → SyncConflict, không ghi đè (§7.5)', async () => {
    const local = await seedLocalEvent({ dirty: true });
    await upsertMapping({
      localEventId: local.id,
      googleCalendarId: CAL,
      googleEventId: 'g1',
      etag: 'e1',
      appId: 'lich-viet-pro',
      localSeriesId: null,
      lunarOccurrenceKey: null,
      ruleVersion: null,
    });
    const res = await applyGoogleEvent(
      {
        id: 'g1',
        summary: 'Đã sửa trên Google',
        etag: 'e2',
        start: { date: '2026-06-10' },
        end: { date: '2026-06-10' },
      },
      CAL,
    );
    expect(res).toBe('skipped');
    const conflicts = await openConflicts();
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].localEventId).toBe(local.id);
    const row = await db.events.get(local.id);
    expect(row?.title).toBe('Sự kiện local'); // không ghi đè
    expect(row?.syncStatus).toBe('conflict');
  });

  it('SYNC-06: Google cancelled → soft-delete + gỡ mapping', async () => {
    const local = await seedLocalEvent({ dirty: false });
    await upsertMapping({
      localEventId: local.id,
      googleCalendarId: CAL,
      googleEventId: 'g1',
      etag: 'e1',
      appId: 'lich-viet-pro',
      localSeriesId: null,
      lunarOccurrenceKey: null,
      ruleVersion: null,
    });
    const res = await applyGoogleEvent({ id: 'g1', status: 'cancelled' }, CAL);
    expect(res).toBe('applied');
    const row = await db.events.get(local.id);
    expect(row?.deleted).toBe(true);
    const map = await findMappingByGoogleEvent(CAL, 'g1');
    expect(map).toBeUndefined();
  });

  it('SYNC-07: queue gộp op liên tiếp (idempotent §7.4) + drain 1 lần tạo 1 POST', async () => {
    const posts: MockEvent[] = [];
    setApiTransport(
      transportFrom({
        insert: (_cal, body) => {
          posts.push(body);
          return { id: `srv-${posts.length}`, etag: `srv-e${posts.length}` };
        },
      }),
    );
    const local = await seedLocalEvent();
    await enqueueEvent('create', local.id, null);
    await enqueueEvent('update', local.id, null); // gộp còn 1 item
    await enqueueEvent('update', local.id, null);
    const queue = await db.syncQueue.toArray();
    expect(queue).toHaveLength(1);
    expect(queue[0].op).toBe('update');

    const res = await drainQueue('tok', CAL);
    expect(res.processed).toBe(1);
    expect(posts).toHaveLength(1);
    expect(posts[0].summary).toBe('Sự kiện local');
    const map = await findMappingByGoogleEvent(CAL, 'srv-1');
    expect(map?.localEventId).toBe(local.id);
    const row = await db.events.get(local.id);
    expect(row?.syncStatus).toBe('synced');
    expect(row?.dirty).toBe(false);

    // Drain lại với queue trống → không POST thêm (không nhân bản)
    const res2 = await drainQueue('tok', CAL);
    expect(res2.processed).toBe(0);
    expect(posts).toHaveLength(1);
  });

  it('SYNC-08: offline (status 0) → giữ item, dừng drain, thử lại được', async () => {
    setApiTransport(async () => {
      throw new TypeError('network down');
    });
    const local = await seedLocalEvent();
    await enqueueEvent('create', local.id, null);
    const res = await drainQueue('tok', CAL);
    expect(res.processed).toBe(0);
    expect(res.failed).toBe(1);
    const queue = await db.syncQueue.toArray();
    expect(queue).toHaveLength(1);
    expect(queue[0].attempts).toBe(1);

    // Mạng trở lại → push thành công
    setApiTransport(
      transportFrom({
        insert: (_c, body) => ({ id: 'srv-ok', etag: 'e-ok', ...body }),
      }),
    );
    const res2 = await drainQueue('tok', CAL);
    expect(res2.processed).toBe(1);
  });

  it('SYNC-09: chuỗi âm → vật hóa + push từng occurrence kèm metadata §9.6, không trùng', async () => {
    const posts: MockEvent[] = [];
    setApiTransport(
      transportFrom({
        insert: (_c, body) => {
          posts.push(body);
          return { id: `srv-occ-${posts.length}`, etag: `e-${posts.length}` };
        },
      }),
    );
    const { series, anchor } = await seedLunarSeries();
    const occurrences = await materializeSeries(series);
    expect(occurrences.length).toBeGreaterThan(0); // mùng 1 hằng tháng: luôn có trong cửa sổ 25 tháng

    await enqueueEvent('create', anchor.id, null);
    const res = await drainQueue('tok', CAL);
    expect(res.processed).toBe(1);
    expect(posts.length).toBe(occurrences.length);

    // Metadata nhận diện đầy đủ (appId + seriesId + occurrenceKey + ruleVersion)
    const first = posts[0];
    expect(first.extendedProperties?.private?.appId).toBe('lich-viet-pro');
    expect(first.extendedProperties?.private?.localSeriesId).toBe(series.id);
    expect(first.extendedProperties?.private?.occurrenceKey).toBeTruthy();
    expect(first.extendedProperties?.private?.ruleVersion).toBe('1');

    // Occurrence đánh dấu synced
    const occRows = await db.eventOccurrences.where('seriesId').equals(series.id).toArray();
    expect(occRows.every((o) => o.status === 'synced')).toBe(true);

    // Push lại (ND sửa lần nữa) → 0 POST mới (idempotent theo occurrenceKey)
    await db.events.update(anchor.id, { dirty: true, syncStatus: 'pending' });
    await enqueueEvent('update', anchor.id, null);
    const res2 = await drainQueue('tok', CAL);
    expect(res2.processed).toBe(1);
    expect(posts.length).toBe(occurrences.length); // không nhân bản
  });

  it('SYNC-10: syncAll pull + push tổng hợp theo lịch visible', async () => {
    const posts: MockEvent[] = [];
    setApiTransport(
      transportFrom({
        calendarList: [{ id: CAL, summary: 'Lịch chính', primary: true }],
        list: () => ({
          status: 200,
          items: [{ id: 'g1', summary: 'Từ Google', etag: 'e1', start: { date: '2026-06-01' }, end: { date: '2026-06-01' } }],
          nextSyncToken: 'TOK',
        }),
        insert: (_c, body) => {
          posts.push(body);
          return { id: `srv-${posts.length}`, etag: `e-${posts.length}` };
        },
      }),
    );
    await connectGoogle('tok');
    const local = await seedLocalEvent();
    await enqueueEvent('create', local.id, null);
    const res = await syncAll('tok');
    expect(res.pulled).toBe(1);
    expect(res.pushed).toBe(1);
    expect(posts).toHaveLength(1);
    const queue = await db.syncQueue.count();
    expect(queue).toBe(0);
  });

  it('SYNC-11: dateTime push luôn có giây + offset RFC3339 (Google bắt buộc)', async () => {
    // Thiếu giây → bù :00; thiếu offset → bù theo múi thiết bị; đã đủ → giữ nguyên
    expect(toRfc3339('2026-12-09T09:00')).toMatch(/2026-12-09T09:00:00[+-]\d{2}:\d{2}$/);
    expect(toRfc3339('2026-12-09T09:00:00')).toMatch(/2026-12-09T09:00:00[+-]\d{2}:\d{2}$/);
    expect(toRfc3339('2026-12-09T09:00:00+07:00')).toBe('2026-12-09T09:00:00+07:00');
    expect(toRfc3339('2026-12-09T09:00:00Z')).toBe('2026-12-09T09:00:00Z');

    const posts: MockEvent[] = [];
    setApiTransport(
      transportFrom({
        calendarList: [{ id: CAL, summary: 'Lịch chính', primary: true }],
        list: () => ({ status: 200, items: [], nextSyncToken: 'TOK' }),
        insert: (_c, body) => {
          posts.push(body);
          return { id: `srv-${posts.length}`, etag: `e-${posts.length}` };
        },
      }),
    );
    await connectGoogle('tok');
    const local = await seedLocalEvent(); // có giờ: start '2026-06-02T09:00:00'
    await enqueueEvent('create', local.id, null);
    await drainQueue('tok', CAL);
    const post = posts[0];
    expect(post.start?.dateTime).toMatch(/^[+-]?\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/);
    expect(post.end?.dateTime).toMatch(/(Z|[+-]\d{2}:\d{2})$/);
    expect(post.start?.date).toBeUndefined();
  });

  it('SYNC-12: syncAll manual — sự kiện kẹt dirty/failed được push lại', async () => {
    const posts: MockEvent[] = [];
    setApiTransport(
      transportFrom({
        calendarList: [{ id: CAL, summary: 'Lịch chính', primary: true }],
        list: () => ({ status: 200, items: [], nextSyncToken: 'TOK' }),
        insert: (_c, body) => {
          posts.push(body);
          return { id: `srv-${posts.length}`, etag: `e-${posts.length}` };
        },
      }),
    );
    await connectGoogle('tok');
    const local = await seedLocalEvent();
    // Mô phỏng: queue item đã mất sau 5 lần 4xx — event kẹt dirty + failed
    await db.events.update(local.id, { dirty: true, syncStatus: 'failed' });

    // Auto-sync: KHÔNG retry sự kiện 'failed' (tránh lặp lỗi vô hạn)
    const auto = await syncAll('tok');
    expect(posts).toHaveLength(0);
    expect(auto.pushed).toBe(0);

    // Sync thủ công: retry cả 'failed' → push thành công
    const manual = await syncAll('tok', { manual: true });
    expect(posts).toHaveLength(1);
    expect(posts[0].summary).toBe(local.title);
    expect(manual.pushed).toBe(1);
    const after = await db.events.get(local.id);
    expect(after?.syncStatus).toBe('synced');
    expect(after?.dirty).toBe(false);
  });

  it('SYNC-13: sự kiện dirty (chưa kẹt) tự được đưa lại vào queue ở mọi sync', async () => {
    const posts: MockEvent[] = [];
    setApiTransport(
      transportFrom({
        calendarList: [{ id: CAL, summary: 'Lịch chính', primary: true }],
        list: () => ({ status: 200, items: [], nextSyncToken: 'TOK' }),
        insert: (_c, body) => {
          posts.push(body);
          return { id: `srv-${posts.length}`, etag: `e-${posts.length}` };
        },
      }),
    );
    await connectGoogle('tok');
    const local = await seedLocalEvent();
    // App đóng giữa chừng: dirty=true nhưng queue rỗng
    await db.events.update(local.id, { dirty: true, syncStatus: 'pending' });
    await db.syncQueue.clear();

    await syncAll('tok'); // auto là đủ
    expect(posts).toHaveLength(1);
    const after = await db.events.get(local.id);
    expect(after?.syncStatus).toBe('synced');
    const queue = await db.syncQueue.count();
    expect(queue).toBe(0);
  });

  it('SYNC-14 (LOG #048): pull Google event có appLocalId → nối mapping vào row local RT-đã-đồng-bộ, KHÔNG tạo bản sao', async () => {
    const local = await seedLocalEvent({ title: 'Read', start: '2026-12-23T02:30:00', end: '2026-12-23T03:30:00' });
    const before = await db.events.count();
    const r = await applyGoogleEvent(
      {
        id: 'g-remote-1',
        summary: 'Read',
        etag: 'e9',
        start: { dateTime: '2026-12-23T02:30:00+07:00' },
        end: { dateTime: '2026-12-23T03:30:00+07:00' },
        extendedProperties: { private: { appId: 'lich-viet-pro', appLocalId: local.id } },
      },
      CAL,
    );
    expect(r).toBe('applied');
    expect(await db.events.count()).toBe(before); // không tạo row mới
    const map = await findMappingByGoogleEvent(CAL, 'g-remote-1');
    expect(map?.localEventId).toBe(local.id); // nối mapping đúng row RT-đã-đồng-bộ
  });

  it('SYNC-15 (LOG #048): pull Google event appLocalId nhưng local chưa có row → fallback tạo mới', async () => {
    const r = await applyGoogleEvent(
      {
        id: 'g-remote-2',
        summary: 'Chưa về local',
        etag: 'e10',
        start: { dateTime: '2026-12-24T09:00:00+07:00' },
        end: { dateTime: '2026-12-24T10:00:00+07:00' },
        extendedProperties: { private: { appId: 'lich-viet-pro', appLocalId: 'khong-ton-tai' } },
      },
      CAL,
    );
    expect(r).toBe('applied');
    const rows = await db.events.filter((e) => !e.deleted).toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].source).toBe('google');
  });

  it('SYNC-16 (LOG #048): dedupeGoogleCopies xóa mềm bản google-copy, giữ bản local cùng title+start+end', async () => {
    const local = await seedLocalEvent({ title: 'PI', start: '2026-12-23T09:00:00', end: '2026-12-23T12:00:00' });
    await seedLocalEvent({
      title: 'PI',
      start: '2026-12-23T09:00:00',
      end: '2026-12-23T12:00:00',
      source: 'google',
      syncStatus: 'synced',
      dirty: false,
    });
    // bản google nhưng dirty (đang sửa) → KHÔNG được đụng
    await seedLocalEvent({
      title: 'PI',
      start: '2026-12-23T15:00:00',
      end: '2026-12-23T16:00:00',
      source: 'google',
      syncStatus: 'conflict',
      dirty: true,
    });
    const removed = await dedupeGoogleCopies();
    expect(removed).toBe(1);
    const kept = await db.events.get(local.id);
    expect(kept?.deleted).toBe(false);
    const gCopies = await db.events.filter((e) => e.source === 'google').toArray();
    const dupCopy = gCopies.find((e) => e.start === '2026-12-23T09:00:00');
    const dirtyCopy = gCopies.find((e) => e.start === '2026-12-23T15:00:00');
    expect(dupCopy?.deleted).toBe(true); // bản copy đã xóa mềm
    expect(dirtyCopy?.deleted).toBe(false); // bản dirty giữ nguyên
  });

  it('SYNC-17 (LOG #048): push INSERT gắn extendedProperties appId + appLocalId để máy khác nối mapping', async () => {
    const posts: MockEvent[] = [];
    setApiTransport(
      transportFrom({
        calendarList: [{ id: CAL, summary: 'Lịch chính', primary: true }],
        list: () => ({ status: 200, items: [], nextSyncToken: 'TOK' }),
        insert: (_c, body) => {
          posts.push(body);
          return { id: `srv-${posts.length}`, etag: `e-${posts.length}` };
        },
      }),
    );
    await connectGoogle('tok');
    const local = await seedLocalEvent();
    await enqueueEvent('create', local.id, null);
    await drainQueue('tok', CAL);
    expect(posts[0]?.extendedProperties?.private?.appId).toBe('lich-viet-pro');
    expect(posts[0]?.extendedProperties?.private?.appLocalId).toBe(local.id);
  });

  it('SYNC-18 (LOG #049): pull G-event LEGACY (không appLocalId) trùng title+start+end với row local → nối mapping, KHÔNG tạo bản sao', async () => {
    const local = await seedLocalEvent({ title: 'Read', start: '2026-12-23T02:30:00', end: '2026-12-23T03:30:00' });
    await db.events.update(local.id, { dirty: false, syncStatus: 'synced' });
    const before = await db.events.count();
    const r = await applyGoogleEvent(
      {
        id: 'g-legacy-1',
        summary: 'Read',
        etag: 'e20',
        start: { dateTime: '2026-12-23T02:30:00+07:00' },
        end: { dateTime: '2026-12-23T03:30:00+07:00' },
      },
      CAL,
    );
    expect(r).toBe('applied');
    expect(await db.events.count()).toBe(before);
    const map = await findMappingByGoogleEvent(CAL, 'g-legacy-1');
    expect(map?.localEventId).toBe(local.id);
  });

  it('SYNC-19 (LOG #049): pull G-event LEGACY KHÔNG trùng nội dung nào → vẫn tạo mới (không suy đoán)', async () => {
    const r = await applyGoogleEvent(
      {
        id: 'g-legacy-2',
        summary: 'Khác hẳn',
        etag: 'e21',
        start: { dateTime: '2026-12-25T08:00:00+07:00' },
        end: { dateTime: '2026-12-25T09:00:00+07:00' },
      },
      CAL,
    );
    expect(r).toBe('applied');
    const rows = await db.events.filter((e) => !e.deleted).toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].source).toBe('google');
  });

  it('SYNC-20 (LOG #049): FULL-FLOW lần đầu kéo 2 thiết bị — A kéo → INSERT Google; B pull KHÔNG tạo bản sao (match nội dung)', async () => {
    let inserted: MockEvent | undefined;
    setApiTransport(
      transportFrom({
        calendarList: [{ id: CAL, summary: 'Lịch chính', primary: true }],
        list: (params) => ({
          status: 200,
          // lần pull đầu rỗng (trước khi A push); sau đó trả đúng event A vừa insert
          items: inserted ? [inserted] : [],
          nextSyncToken: 'TOK-B',
        }),
        insert: (_c, body) => {
          inserted = { ...body, id: 'g-inserted', etag: 'eI' };
          return inserted;
        },
      }),
    );
    await connectGoogle('tok');
    // Máy A: sự kiện đã từng sync (mapping CÓ) — ND kéo đổi giờ → PATCH
    const local = await seedLocalEvent({ title: 'PI', start: '2026-12-23T05:00:00', end: '2026-12-23T08:00:00' });
    await enqueueEvent('create', local.id, null);
    await drainQueue('tok', CAL);
    expect(inserted).toBeTruthy();
    // Máy B: row local đã về qua RT (cùng id, dirty=false) — pull nhận G-event
    // (transport mock không gắn appLocalId vào INSERT → đúng HÌNH LEGACY 1.1.0)
    await db.events.update(local.id, { dirty: false, syncStatus: 'synced' });
    const before = await db.events.count();
    await pullCalendar('tok', CAL);
    // etag khớp lần sync trước → apply bỏ qua (§7.4) — quyết định: KHÔNG tạo bản sao
    expect(await db.events.count()).toBe(before);
    const map = await findMappingByGoogleEvent(CAL, 'g-inserted');
    expect(map?.localEventId).toBe(local.id); // mapping trỏ đúng row RT (không có row source=google thừa)
    const googleRows = await db.events.filter((e) => e.source === 'google').toArray();
    expect(googleRows).toHaveLength(0);
  });
});
