import { describe, expect, it } from 'vitest';
import { hhmmToMin, minToHhmm, endTimeDiffMin, addMinToHhmm, nextEndAfterStartChange } from './editorTime';

/**
 * EDT — editorTime thuần (LOG #057): chặn end < start khi đổi giờ bắt đầu
 * (bug thật DASH-02: tạo 16:30–10:00 end lọt quá khứ → hero "tiếp theo" ẩn).
 */

describe('EDT — editorTime', () => {
  it('EDT-01: hhmmToMin + minToHhmm', () => {
    expect(hhmmToMin('16:30')).toBe(990);
    expect(hhmmToMin('00:00')).toBe(0);
    expect(hhmmToMin('9:05')).toBe(545);
    expect(hhmmToMin('25:00')).toBeNull();
    expect(hhmmToMin('abc')).toBeNull();
    expect(minToHhmm(990)).toBe('16:30');
    expect(minToHhmm(1445)).toBe('00:05'); // mod 24h
    expect(minToHhmm(-15)).toBe('23:45');
  });

  it('EDT-02: endTimeDiffMin — end trước start → âm', () => {
    expect(endTimeDiffMin('09:00', '10:00')).toBe(60);
    expect(endTimeDiffMin('16:30', '10:00')).toBe(-390);
    expect(endTimeDiffMin('bad', '10:00')).toBe(0);
  });

  it('EDT-03: addMinToHhmm — snap 15′ + tối thiểu 15', () => {
    expect(addMinToHhmm('16:30', 60)).toBe('17:30');
    expect(addMinToHhmm('16:30', 20)).toBe('16:45'); // snap 15
    expect(addMinToHhmm('16:30', 0)).toBe('16:45'); // min 15
    expect(addMinToHhmm('23:45', 30)).toBe('00:15'); // qua nửa đêm
  });

  it('EDT-04: nextEndAfterStartChange — end còn sau start → giữ; ngược lại giữ thời lượng', () => {
    // start 09:00 end 10:00 → đổi start 08:00 (end 10:00 vẫn sau) → giữ end
    expect(nextEndAfterStartChange('09:00', '10:00', '08:00')).toBe('10:00');
    // start 16:30 end 10:00 (invalid cũ) → đổi start 16:30 → end = 17:00 (dur cũ 390 âm → max(...,30)=30... dur = -390 → max(−390,30)=30)
    expect(nextEndAfterStartChange('15:30', '10:00', '16:30')).toBe('17:00');
    // giữ thời lượng cũ: 09:00–10:30 đổi start 12:00 → end 13:30
    expect(nextEndAfterStartChange('09:00', '10:30', '12:00')).toBe('13:30');
    // dur cũ < 30 → tối thiểu 30′
    expect(nextEndAfterStartChange('09:00', '09:15', '12:00')).toBe('12:30');
  });
});
