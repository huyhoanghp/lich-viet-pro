import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/db';
import type { CalendarEvent } from '../../db/types';
import { parsePlanRequest } from './planParser';
import { generatePlans, fmtHhmm, type FixedEventLike, type PlanEngineInput } from './planEngine';

/**
 * PLN — AI Smart Planner (Phase F, LOG #059; đặc tả Nang_cap_Prompt.md §V).
 * Parser: việc + thời lượng + hạn + cấm + khung tuần tới.
 * Engine: ràng buộc cứng (không trùng/hạn/cấm/quá khứ) + 3 phương án + lý do
 * không xếp được. Không ghi DB — chỉ sinh khối.
 */

const TUE = new Date(2026, 11, 15); // Thứ Ba 15/12/2026
// Tuần tới (tuần tới/sau) = Thứ 2 21/12 → CN 27/12/2026

const ev = (date: string, s: string, e: string): FixedEventLike => ({
  start: `${date}T${s}`,
  end: `${date}T${e}`,
  allDay: false,
});

const baseInput = (over: Partial<PlanEngineInput>): PlanEngineInput => ({
  items: [],
  avoids: [],
  horizonStart: '2026-12-21',
  horizonEnd: '2026-12-27',
  events: [],
  workStartMin: 480, // 08:00
  workEndMin: 1080, // 18:00
  now: new Date(2026, 11, 15, 12, 0),
  ...over,
});

describe('PLN — parsePlanRequest', () => {
  it('PLN-01: câu mẫu — 3 việc đúng thời lượng + tuần tới 21–27/12', () => {
    const p = parsePlanRequest(
      'Tuần tới tôi cần hoàn thành báo cáo 3 giờ, học tiếng Anh 2 giờ, xử lý hồ sơ 4 giờ.',
      TUE,
    );
    expect(p.matched).toBe(true);
    expect(p.items.map((i) => [i.title, i.minutes])).toEqual([
      ['hoàn thành báo cáo', 180],
      ['học tiếng Anh', 120],
      ['xử lý hồ sơ', 240],
    ]);
    expect(p.horizonStart).toBe('2026-12-21');
    expect(p.horizonEnd).toBe('2026-12-27');
  });

  it('PLN-02: "ưu tiên báo cáo trước thứ Tư" — hạn thứ Tư 23/12 gán đúng việc + high', () => {
    const p = parsePlanRequest(
      'Tuần tới tôi cần hoàn thành báo cáo 3 giờ, học tiếng Anh 2 giờ. Ưu tiên báo cáo trước thứ Tư.',
      TUE,
    );
    expect(p.items[0].deadline).toBe('2026-12-23');
    expect(p.items[0].high).toBe(true);
    expect(p.items[1].deadline).toBeNull();
  });

  it('PLN-03: "không bố trí tối thứ Sáu" — cấm 17:00–24:00 thứ 6', () => {
    const p = parsePlanRequest(
      'Tuần tới tôi cần làm bài 2 giờ. Không bố trí tối thứ Sáu.',
      TUE,
    );
    expect(p.avoids).toEqual([{ weekday: 5, fromMin: 1020, toMin: 1440, label: 'tối thứ sáu' }]);
  });

  it('PLN-04: thời lượng thập phân + phút — "1,5 giờ" = 90′, "45 phút" = 45′', () => {
    const p = parsePlanRequest('Cần chạy bộ 1,5 giờ và đọc sách 45 phút.', TUE);
    expect(p.items.map((i) => i.minutes)).toEqual([90, 45]);
    // không có "tuần tới" → mặc định từ mai 16/12
    expect(p.horizonStart).toBe('2026-12-16');
    expect(p.horizonEnd).toBe('2026-12-22');
  });

  it('PLN-05: câu rác — không thời lượng → matched=false', () => {
    const p = parsePlanRequest('Hôm nay trời đẹp quá.', TUE);
    expect(p.matched).toBe(false);
    expect(p.items).toHaveLength(0);
  });
});

describe('PLN — generatePlans (ràng buộc cứng)', () => {
  it('PLN-06: 3 phương án, đủ khối, tổng phút đúng', () => {
    const input = baseInput({
      items: [
        { raw: '', title: 'Báo cáo', minutes: 180, deadline: null, high: false },
        { raw: '', title: 'Tiếng Anh', minutes: 120, deadline: null, high: false },
      ],
    });
    const plans = generatePlans(input);
    const ids = Object.keys(plans).sort();
    expect(ids).toEqual(['balanced', 'deadline', 'focus']);
    for (const key of ids) {
      const o = plans[key as keyof typeof plans];
      expect(o.blocks.reduce((s, b) => s + (b.endMin - b.startMin), 0)).toBe(300);
      expect(o.unscheduled).toHaveLength(0);
    }
  });

  it('PLN-07: ràng buộc cứng — không trùng sự kiện cố định', () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Việc A', minutes: 120, deadline: null, high: false }],
      events: [ev('2026-12-21', '08:00', '12:00'), ev('2026-12-21', '13:00', '17:30')],
    });
    const plans = generatePlans(input);
    for (const key of ['balanced', 'deadline', 'focus'] as const) {
      const blocks = plans[key].blocks.filter((b) => b.date === '2026-12-21');
      for (const b of blocks) {
        // không chồng 08:00–12:00 và 13:00–17:30
        const overlaps = (s: number, e: number) => b.startMin < e && b.endMin > s;
        expect(overlaps(480, 720)).toBe(false);
        expect(overlaps(780, 1050)).toBe(false);
      }
    }
    expect(plans.deadline.unscheduled).toHaveLength(0); // còn 17:30–18:00 không đủ 120′ → ngày khác
  });

  it('PLN-08: ràng buộc cứng — không vượt deadline (xong trước thứ Tư 23/12)', () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Báo cáo', minutes: 240, deadline: '2026-12-23', high: true }],
    });
    const plans = generatePlans(input);
    for (const key of ['balanced', 'deadline', 'focus'] as const) {
      for (const b of plans[key].blocks) expect(b.date < '2026-12-23').toBe(true);
      expect(plans[key].unscheduled).toHaveLength(0);
    }
  });

  it('PLN-09: ràng buộc cứng — không xếp vào khung cấm (tối thứ Sáu)', () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Học bài', minutes: 60, deadline: null, high: false }],
      avoids: [{ weekday: 5, fromMin: 1020, toMin: 1440, label: 'tối thứ sáu' }],
      workStartMin: 480,
      workEndMin: 1440, // giả lập mở cả tối để cấm mới có ý nghĩa
    });
    const plans = generatePlans(input);
    for (const key of ['balanced', 'deadline', 'focus'] as const) {
      for (const b of plans[key].blocks) {
        if (b.date === '2026-12-25') expect(b.endMin <= 1020).toBe(true); // thứ Sáu: xong trước 17:00
      }
    }
  });

  it('PLN-10: ràng buộc cứng — không xếp vào quá khứ (hôm nay, giờ hiện tại)', () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Việc gấp', minutes: 60, deadline: null, high: false }],
      horizonStart: '2026-12-15', // hôm nay
      horizonEnd: '2026-12-16',
      now: new Date(2026, 11, 15, 16, 30), // 16:30 — còn 90′ làm việc
    });
    const plans = generatePlans(input);
    for (const b of plans.deadline.blocks) {
      if (b.date === '2026-12-15') expect(b.startMin >= 990).toBe(true); // sau 16:30+30
    }
    expect(plans.deadline.unscheduled).toHaveLength(0);
  });

  it('PLN-11: 3 chiến lược khác nhau — focus không chia nhỏ, deadline chia ≤120′', () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Đồ án 4 giờ', minutes: 240, deadline: null, high: false }],
    });
    const plans = generatePlans(input);
    // focus: 1 khối duy nhất 240′
    expect(plans.focus.blocks).toHaveLength(1);
    expect(plans.focus.blocks[0].endMin - plans.focus.blocks[0].startMin).toBe(240);
    // deadline: chia ≤120′ → 2 khối
    expect(plans.deadline.blocks).toHaveLength(2);
    for (const b of plans.deadline.blocks) expect(b.endMin - b.startMin).toBeLessThanOrEqual(120);
    // balanced: chia 2 phần 120/120
    expect(plans.balanced.blocks).toHaveLength(2);
  });

  it('PLN-12: chưa xếp được + lý do — deadline bất khả thi', () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Việc quá hạn', minutes: 600, deadline: '2026-12-22', high: false }],
    });
    const plans = generatePlans(input);
    // 600′ trước 22/12: chỉ còn 21/12 (8h làm việc) đủ 600′? workEnd-workStart = 600′ → focus 1 khối 600′ vừa khít
    const focusOk = plans.focus.unscheduled.length === 0;
    if (!focusOk) {
      expect(plans.focus.unscheduled[0].reason).toBe('over_deadline');
    }
    // deadline option chia 120 → 5 khối trong 1 ngày → chỉ vừa nếu 5×120=600 = đúng 1 ngày làm việc
    const placed = plans.deadline.unscheduled.length === 0;
    expect(placed || plans.deadline.unscheduled[0].reason === 'over_deadline').toBe(true);
  });

  it('PLN-13: lý do no_slot — thời lượng vượt khung làm việc lớn nhất', () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Marathon 20 giờ', minutes: 1200, deadline: null, high: false }],
    });
    const plans = generatePlans(input);
    // focus không chia → không khung 1200′ nào trong 8h/ngày → unscheduled
    expect(plans.focus.unscheduled).toHaveLength(1);
    expect(plans.focus.unscheduled[0].reason).toBe('no_slot');
  });
});

describe('PLN — fmtHhmm + smoke', () => {
  it('PLN-14: fmtHhmm', () => {
    expect(fmtHhmm(480)).toBe('08:00');
    expect(fmtHhmm(1025)).toBe('17:05');
    expect(fmtHhmm(1439)).toBe('23:59');
  });

  it('PLN-15: khối sinh ra nằm trong giờ làm việc', () => {
    const input = baseInput({
      items: [
        { raw: '', title: 'A', minutes: 90, deadline: null, high: false },
        { raw: '', title: 'B', minutes: 60, deadline: null, high: false },
      ],
    });
    const plans = generatePlans(input);
    for (const key of ['balanced', 'deadline', 'focus'] as const) {
      for (const b of plans[key].blocks) {
        expect(b.startMin).toBeGreaterThanOrEqual(480);
        expect(b.endMin).toBeLessThanOrEqual(1080);
      }
    }
  });
});

describe('PLN — DB smoke (không ghi khi phân tích)', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('PLN-16: generatePlans là thuần — không tạo events trong DB', async () => {
    const input = baseInput({
      items: [{ raw: '', title: 'Báo cáo', minutes: 180, deadline: null, high: false }],
    });
    generatePlans(input);
    const rows = await db.events.toArray();
    expect(rows).toHaveLength(0);
  });

  it('PLN-17: createEvent với input giống khối áp dụng — event trong DB đúng giờ', async () => {
    const { createEvent } = await import('../events/eventService');
    const id = await createEvent({
      title: 'Báo cáo (1/2)',
      startDate: '2026-12-21',
      startTime: '08:00',
      endDate: '2026-12-21',
      endTime: '10:00',
      allDay: false,
      calendarKind: 'solar',
      reminders: [],
      color: null,
      categoryId: null,
      location: null,
      notes: 'Smart Planner',
    });
    const row: CalendarEvent | undefined = await db.events.get(id);
    expect(row?.start).toBe('2026-12-21T08:00');
    expect(row?.end).toBe('2026-12-21T10:00');
    expect(row?.notes).toBe('Smart Planner');
  });
});
