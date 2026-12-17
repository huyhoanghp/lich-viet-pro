import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import type { Milestone } from '../../db/types';
import {
  anniversariesOf,
  nextOccurrence,
  nthLabelOf,
  shouldRemind,
  timelineYearsOf,
  upcomingOf,
} from './milestoneLogic';
import { createMilestone, deleteMilestone, listMilestones, notifyMilestonesChanged, onMilestonesChanged, updateMilestone } from './milestoneService';

/**
 * TML — Life Timeline (Phase H, LOG #062; đặc tả Nang_cap_Prompt.md §IX).
 * Solar date / Lunar date / Leap month / Anniversary / Notification (dashboard
 * remind) + thống kê theo năm + CRUD. Tái dùng Lunar Engine (không thuật toán
 * riêng — §IX).
 */

const TODAY = new Date(2026, 11, 16); // Thứ Tư 16/12/2026 (8/11 âm Bính Ngọ)

const base = (over: Partial<Milestone>): Milestone => ({
  id: 'm1',
  title: 'Cưới ông bà',
  kind: 'wedding',
  dateISO: '2026-12-27',
  calendarKind: 'lunar',
  lunarDay: 19,
  lunarMonth: 11,
  lunarLeap: false,
  yearly: true,
  icon: '💍',
  photo: null,
  notes: '',
  remindDaysBefore: 7,
  archived: false,
  createdAt: '2026-12-16T00:00:00Z',
  updatedAt: '2026-12-16T00:00:00Z',
  ...over,
});

describe('TML — kỷ niệm dương/âm + nhảy nhuận (§IX)', () => {
  it('TML-01: solar yearly — sinh 20/03/1990 → kỷ niệm 20/03/2027 (lần 37)', () => {
    const m = base({ id: 'a', title: 'Sinh nhật mẹ', kind: 'birth', dateISO: '1990-03-20', calendarKind: 'solar', lunarDay: null, lunarMonth: null });
    expect(nextOccurrence(m, TODAY)).toBe('2027-03-20');
    const list = anniversariesOf([m], TODAY);
    expect(list[0].yearsDone).toBe(37);
    expect(list[0].daysUntil).toBe(94);
  });

  it('TML-02: lunar yearly — cưới 19/11 Bính Ngọ (27/12/2026) → kỷ niệm kế 27/12/2026 (còn 11 ngày)', () => {
    const m = base({});
    expect(nextOccurrence(m, TODAY)).toBe('2026-12-27');
    const info = anniversariesOf([m], TODAY)[0];
    expect(info.daysUntil).toBe(11);
    expect(info.nextDate).toBe('2026-12-27');
  });

  it('TML-03: lunar yearly năm sau — 19/11 âm 2027 = 16/12/2027', () => {
    const m = base({ dateISO: '2026-12-27' });
    const today = new Date(2027, 0, 5); // 5/1/2027 — kỷ niệm 2026 đã qua
    expect(nextOccurrence(m, today)).toBe('2027-12-16');
  });

  it('TML-04: tháng nhuận không tồn tại → fallback tháng thường (không 0/0/0)', () => {
    // 5/6 nhuận 2025 = 29/7/2025; năm 2026 không nhuận 6 → kỷ niệm tháng 6 thường
    const m = base({ id: 'b', title: 'Nhớ ngày cưới tổ tiên', dateISO: '2025-07-29', lunarDay: 5, lunarMonth: 6, lunarLeap: true });
    const next = nextOccurrence(m, TODAY);
    expect(next).not.toBeNull();
    expect(next?.startsWith('2027-') || next?.startsWith('2026-')).toBe(true);
    const [yy, mo, dd] = next!.split('-').map(Number);
    expect(dd).toBeGreaterThanOrEqual(1);
    expect(mo).toBeGreaterThanOrEqual(1);
    expect(mo).toBeLessThanOrEqual(12);
    expect(yy).toBeGreaterThanOrEqual(2026);
  });

  it('TML-05: mốc một lần (yearly=false) → next = gốc, KHÔNG vào danh sách kỷ niệm', () => {
    const m = base({ id: 'c', title: 'Nhà mới', dateISO: '2026-10-01', calendarKind: 'solar', yearly: false, lunarDay: null, lunarMonth: null });
    expect(nextOccurrence(m, TODAY)).toBe('2026-10-01');
    expect(anniversariesOf([m], TODAY)).toHaveLength(0);
    const years = timelineYearsOf([m]);
    expect(years).toEqual([{ year: 2026, items: [m] }]);
  });

  it('TML-06: upcoming sort gần nhất trước + limit', () => {
    const list = [
      base({ id: 'x1', dateISO: '2026-12-27' }), // 11 ngày
      base({ id: 'x2', title: 'Sinh con', kind: 'child' as const, dateISO: '2025-12-20', calendarKind: 'solar', lunarDay: null, lunarMonth: null }), // 4 ngày
      base({ id: 'x3', title: 'Ra trường', kind: 'achievement' as const, dateISO: '2024-12-18', calendarKind: 'solar', lunarDay: null, lunarMonth: null }), // 2 ngày
    ];
    const up = upcomingOf(list, TODAY, 2);
    expect(up.map((u) => u.milestone.id)).toEqual(['x3', 'x2']);
  });

  it('TML-07: shouldRemind — nhắc trước N ngày (notification §IX)', () => {
    const m = base({});
    const info = anniversariesOf([m], TODAY)[0];
    expect(info.daysUntil).toBe(11);
    expect(shouldRemind({ ...info, milestone: { ...m, remindDaysBefore: 7 } })).toBe(false);
    expect(shouldRemind({ ...info, milestone: { ...m, remindDaysBefore: 30 } })).toBe(true);
    expect(shouldRemind({ ...info, milestone: { ...m, remindDaysBefore: 0 } })).toBe(false);
  });

  it('TML-08: kỷ niệm tròn — nthLabelOf lần thứ N', () => {
    const m = base({ id: 'd', title: 'Sinh nhật bố', kind: 'birth', dateISO: '1962-05-10', calendarKind: 'solar', lunarDay: null, lunarMonth: null });
    const info = anniversariesOf([m], TODAY)[0];
    expect(nthLabelOf(info)).toBe(65); // 2027 - 1962
  });

  it('TML-09: thống kê theo năm — nhóm DESC (§IX "Thống kê theo năm")', () => {
    const list = [
      base({ id: 'y1', dateISO: '2026-12-27' }),
      base({ id: 'y2', title: 'Sinh', dateISO: '1990-03-20', calendarKind: 'solar', lunarDay: null, lunarMonth: null }),
      base({ id: 'y3', title: 'Việc mới', kind: 'career' as const, dateISO: '2026-02-01', calendarKind: 'solar', lunarDay: null, lunarMonth: null }),
      base({ id: 'y4', title: 'Ẩn', dateISO: '2026-06-01', calendarKind: 'solar', lunarDay: null, lunarMonth: null, archived: true }),
    ];
    const years = timelineYearsOf(list);
    expect(years.map((y) => y.year)).toEqual([2026, 1990]);
    expect(years[0].items).toHaveLength(2);
    expect(years[1].items.map((i) => i.id)).toEqual(['y2']);
  });
});

describe('TML — CRUD + notify (DB)', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('TML-10: create → list → update → archive → delete (Backup/Sync tự qua service)', async () => {
    let fired = 0;
    const off = onMilestonesChanged(() => {
      fired += 1;
    });
    const id = await createMilestone({
      title: 'Cưới ông bà Nội',
      kind: 'wedding',
      dateISO: '2026-12-27',
      calendarKind: 'lunar',
      lunarDay: 19,
      lunarMonth: 11,
      lunarLeap: false,
      yearly: true,
      icon: null,
      notes: 'Nhằm 19/11 Bính Ngọ',
      remindDaysBefore: 7,
    });
    expect(fired).toBe(1);
    let rows = await listMilestones();
    expect(rows).toHaveLength(1);
    expect(rows[0].icon).toBe('💍'); // icon mặc định theo kind
    await updateMilestone(id, { title: 'Kỷ niệm cưới', remindDaysBefore: 30 });
    rows = await listMilestones();
    expect(rows[0].title).toBe('Kỷ niệm cưới');
    expect(fired).toBe(2);
    await deleteMilestone(id);
    rows = await listMilestones();
    expect(rows).toHaveLength(0);
    off();
  });

  it('TML-11: notifyMilestonesChanged an toàn khi subscriber lỗi', () => {
    const off = onMilestonesChanged(() => {
      throw new Error('boom');
    });
    expect(() => notifyMilestonesChanged()).not.toThrow();
    off();
  });
});
