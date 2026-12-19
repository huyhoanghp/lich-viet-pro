import { describe, expect, it } from 'vitest';
import {
  blankRangeFrom,
  blankSlotISO,
  blockGeometry,
  isoMinutes,
  minutesToHHmm,
  resizeRange,
  shiftTimes,
  snapMinutes,
} from './timeGridUtils';

describe('TG-01 blockGeometry', () => {
  it('9h–10h với 56px/h → top 504, height 56', () => {
    const g = blockGeometry(9 * 60, 10 * 60);
    expect(g.top).toBe(504);
    expect(g.height).toBe(56);
  });

  it('block quá ngắn → tối thiểu 30′ (28px)', () => {
    const g = blockGeometry(10 * 60, 10 * 60 + 5);
    expect(g.height).toBeGreaterThanOrEqual(28);
  });

  it('ngoài 0..1440 bị clamp', () => {
    expect(blockGeometry(-30, 60).top).toBe(0);
    const g = blockGeometry(1400, 1500);
    expect(g.top + g.height).toBeLessThanOrEqual(1440 * (56 / 60) + 0.001);
  });
});

describe('TG-02 isoMinutes + minutesToHHmm', () => {
  it('ISO cục bộ chuẩn', () => {
    expect(isoMinutes('2026-12-14T09:30:00')).toBe(570);
    expect(isoMinutes('2026-12-14T00:00')).toBe(0);
    expect(isoMinutes('2026-12-14T23:59')).toBe(1439);
  });

  it('ISO rác/only-date → 9h mặc định', () => {
    expect(isoMinutes('2026-12-14')).toBe(540);
    expect(isoMinutes('rubbish')).toBe(540);
  });

  it('minutesToHHmm round-trip + clamp', () => {
    expect(minutesToHHmm(570)).toBe('09:30');
    expect(minutesToHHmm(0)).toBe('00:00');
    expect(minutesToHHmm(1439)).toBe('23:59');
    expect(minutesToHHmm(-5)).toBe('00:00');
    expect(minutesToHHmm(1445)).toBe('23:59');
  });
});

describe('TG-03 snapMinutes', () => {
  it('snap 15′', () => {
    expect(snapMinutes(557)).toBe(555);
    expect(snapMinutes(562)).toBe(555);
    expect(snapMinutes(568)).toBe(570);
    expect(snapMinutes(0)).toBe(0);
  });
});

describe('TG-04 shiftTimes — dịch giờ giữ thời lượng', () => {
  it('+30′: 9h–10h → 9h30–10h30', () => {
    const r = shiftTimes('2026-12-14T09:00', '2026-12-14T10:00', 30);
    expect(r.start).toBe('2026-12-14T09:30');
    expect(r.end).toBe('2026-12-14T10:30');
    expect(r.changed).toBe(true);
  });

  it('delta 0 → không đổi', () => {
    const r = shiftTimes('2026-12-14T09:00', '2026-12-14T10:00', 0);
    expect(r.changed).toBe(false);
  });

  it('snap theo 15′ (delta 17 → 15)', () => {
    const r = shiftTimes('2026-12-14T09:00', '2026-12-14T10:00', 17);
    expect(r.start).toBe('2026-12-14T09:15');
  });

  it('kéo quá 0h → clamp đầu ngày', () => {
    const r = shiftTimes('2026-12-14T00:30', '2026-12-14T01:00', -60);
    expect(r.start).toBe('2026-12-14T00:00');
    expect(r.end).toBe('2026-12-14T00:30');
  });

  it('kéo quá 24h → clamp cuối ngày (giữ thời lượng)', () => {
    const r = shiftTimes('2026-12-14T23:00', '2026-12-14T23:30', 120);
    expect(r.start).toBe('2026-12-14T23:30');
    expect(r.end).toBe('2026-12-15T00:00'.slice(0, 10) + 'T00:00');
  });
});

describe('TG-05 allDay/ISO chỉ ngày → không đổi', () => {
  it('shiftTimes trả nguyên trạng', () => {
    const r = shiftTimes('2026-12-14', '2026-12-15', 30);
    expect(r.changed).toBe(false);
    expect(r.start).toBe('2026-12-14');
  });
});

describe('TG-06 blankRangeFrom — selection lưới trống (10#6)', () => {
  it('tap 600..600 → 60 phút (600..660)', () => {
    expect(blankRangeFrom(600, 600)).toEqual({ start: 600, end: 660 });
  });

  it('kéo 10h → 12h snap 15′', () => {
    expect(blankRangeFrom(600, 722)).toEqual({ start: 600, end: 720 });
  });

  it('kéo ngược (dưới→trên) → tự đảo', () => {
    expect(blankRangeFrom(720, 600)).toEqual({ start: 600, end: 720 });
  });

  it('chạm sát đáy 23:55 → clamp 1440', () => {
    const r = blankRangeFrom(1430, 1445);
    expect(r.end).toBeLessThanOrEqual(1440);
  });
});

describe('TG-07 resizeRange — kéo mép block (10#6)', () => {
  it('kéo mép dưới +30′: 9h–10h → 9h–10h30 (mép trên giữ)', () => {
    const r = resizeRange(540, 600, 'resize-end', 30);
    expect(r.start).toBe(540);
    expect(r.end).toBe(630);
    expect(r.changed).toBe(true);
  });

  it('kéo mép trên -30′: 9h–10h → 8h30–10h (mép dưới giữ)', () => {
    const r = resizeRange(540, 600, 'resize-start', -30);
    expect(r.start).toBe(510);
    expect(r.end).toBe(600);
  });

  it('resize tối thiểu 30′ (mép trên chạm mép dưới)', () => {
    const r = resizeRange(540, 600, 'resize-start', 120);
    expect(r.end - r.start).toBe(30);
  });

  it('resize-end vượt 1440 → clamp', () => {
    const r = resizeRange(1380, 1410, 'resize-end', 120);
    expect(r.end).toBe(1440);
  });

  it('delta 0 → không đổi', () => {
    expect(resizeRange(540, 600, 'resize-end', 0).changed).toBe(false);
  });
});

describe('TG-08 blankSlotISO — slot ISO cho editor tạo nhanh (10#6)', () => {
  it('10h–11h cùng ngày', () => {
    expect(blankSlotISO('2026-12-23', 600, 660)).toEqual({ start: '2026-12-23T10:00', end: '2026-12-23T11:00' });
  });

  it('chọn tới đáy 1440 → end 00:00 hôm sau', () => {
    expect(blankSlotISO('2026-12-23', 1380, 1440)).toEqual({ start: '2026-12-23T23:00', end: '2026-12-24T00:00' });
  });
});

describe('TG-09 minutesToHHmm giờ đếm phút lẻ (guard 10#6)', () => {
  it('snap trước khi format', () => {
    expect(minutesToHHmm(snapMinutes(568))).toBe('09:30');
  });
});

describe('TG-10 event qua nửa đêm — kéo/resize không mất thời lượng (LOG #067)', () => {
  it('shiftTimes 23:00→00:30(+1) giữ 90′ khi kéo', () => {
    const r = shiftTimes('2026-12-17T23:00', '2026-12-18T00:30', -30);
    expect(r.start).toBe('2026-12-17T22:30');
    expect(r.end).toBe('2026-12-18T00:00');
  });
  it('shiftTimes chạm đáy → end = ngày kế T00:xx (không ép 00:00)', () => {
    const r = shiftTimes('2026-12-17T23:00', '2026-12-18T00:30', 30);
    expect(r.end).toBe('2026-12-18T01:00');
  });
  it('resize-end 23:00→00:30(+1) co về 23:30 giữ đúng', () => {
    const g = resizeRange(1380, 1470, 'resize-end', -60);
    expect(g.start).toBe(1380);
    expect(g.end).toBe(1410);
  });
});
