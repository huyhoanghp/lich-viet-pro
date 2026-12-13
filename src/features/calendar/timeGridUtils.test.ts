import { describe, expect, it } from 'vitest';
import { blockGeometry, isoMinutes, minutesToHHmm, shiftTimes, snapMinutes } from './timeGridUtils';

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
