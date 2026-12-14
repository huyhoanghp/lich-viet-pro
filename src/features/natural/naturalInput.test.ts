import { describe, expect, it } from 'vitest';
import { parseNaturalEvent } from './naturalInput';

// today cố định: 2026-12-13 là Chủ Nhật
const today = new Date(2026, 11, 13);

describe('NAT-8.13 câu tự nhiên (cục bộ, offline)', () => {
  it('NAT-01: "Họp nhóm mai 9h" → title sạch + mai 09:00–10:00', () => {
    const r = parseNaturalEvent('Họp nhóm mai 9h', today);
    expect(r.title).toBe('Họp nhóm');
    expect(r.startDate).toBe('2026-12-14');
    expect(r.startTime).toBe('09:00');
    expect(r.endTime).toBe('10:00');
    expect(r.allDay).toBe(false);
    expect(r.matched).toBe(true);
  });

  it('NAT-02: "Họp 3/5 14:30-15:30" → ngày 3 tháng 5 + khung giờ', () => {
    const r = parseNaturalEvent('Họp 3/5 14:30-15:30', today);
    expect(r.title).toBe('Họp');
    expect(r.startDate).toBe('2026-05-03'); // DD/MM theo quy ước Việt
    expect(r.startTime).toBe('14:30');
    expect(r.endTime).toBe('15:30');
  });

  it('NAT-03: "3 giờ chiều" → 15:00', () => {
    const r = parseNaturalEvent('Uống thuốc ngày mai 3 giờ chiều', today);
    expect(r.title).toBe('Uống thuốc');
    expect(r.startDate).toBe('2026-12-14');
    expect(r.startTime).toBe('15:00');
  });

  it('NAT-04: "thứ 2 tuần sau" giờ sáng 9h30 → thứ Hai + 09:30', () => {
    const r = parseNaturalEvent('Gặp khách thứ 2 tuần sau 9h30', today);
    expect(r.startDate).toBe('2026-12-14'); // thứ Hai tuần sau kể từ CN 13/12
    expect(r.startTime).toBe('09:30');
  });

  it('NAT-05: không có thời gian → hôm nay, allDay, title giữ nguyên', () => {
    const r = parseNaturalEvent('Đi chợ', today);
    expect(r.title).toBe('Đi chợ');
    expect(r.startDate).toBe('2026-12-13');
    expect(r.allDay).toBe(true);
    expect(r.matched).toBe(false);
  });

  it('NAT-06: "Rằm tháng 7" chỉ title (không parse ngày âm — v1 không nhận)', () => {
    const r = parseNaturalEvent('Rằm tháng 7', today);
    expect(r.title).toBe('Rằm tháng 7');
    expect(r.matched).toBe(false);
  });

  it('NAT-07: "9h-11h" hôm nay → khung 09:00–11:00', () => {
    const r = parseNaturalEvent('Onboarding 9h-11h hôm nay', today);
    expect(r.title).toBe('Onboarding');
    expect(r.startTime).toBe('09:00');
    expect(r.endTime).toBe('11:00');
    expect(r.startDate).toBe('2026-12-13');
  });

  it('NAT-08 (LOG #055): tham chiếu today truyền vào — KHÔNG dùng ngày hiện hành (regression audit)', () => {
    const june = new Date(2026, 5, 1); // 01/06/2026 — khác hẳn ngày chạy test
    const r1 = parseNaturalEvent('Họp mai 9h', june);
    expect(r1.startDate).toBe('2026-06-02');
    const r2 = parseNaturalEvent('Nộp tuần sau', june);
    expect(r2.startDate).toBe('2026-06-08'); // thứ Hai tuần sau kể từ thứ Hai 01/06
  });
});
