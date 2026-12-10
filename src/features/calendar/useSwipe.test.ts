import { describe, expect, it } from 'vitest';
import { detectSwipe } from './useSwipe';

/**
 * SWIPE: nhận diện cử chỉ — bài học máy thật 0.9.6 (p45-real.cjs, CDP touch
 * pipeline): ngón thật khởi đầu vuốt ngang thường "cong" xuống 10-20px.
 * Lock trục sớm (LOCK_PX cũ) chốt trục dọc sai từ bước đầu → cử chỉ ngang
 * chết hoàn toàn (ND: "vuốt chỉ ăn ở khu vực dưới cùng").
 */
describe('detectSwipe (ước lệch trục theo ngưỡng hành động)', () => {
  it('SWIPE-01: vuốt ngang thuần', () => {
    expect(detectSwipe(200, 350, 80, 350)).toBe('next'); // sang trái
    expect(detectSwipe(200, 350, 320, 350)).toBe('prev'); // sang phải
  });

  it('SWIPE-02: vuốt ngang khởi đầu cong xuống 15px (bài học máy thật) → vẫn NGANG', () => {
    // trình tự thật: dip dọc đầu, sau đó đi ngang — đo tại điểm cuối
    expect(detectSwipe(200, 350, 60, 372)).toBe('next');
    expect(detectSwipe(200, 350, 340, 370)).toBe('prev');
  });

  it('SWIPE-03: vuốt dọc thuần + dọc thắng khi trội', () => {
    expect(detectSwipe(200, 400, 200, 250)).toBe('up');
    expect(detectSwipe(200, 400, 200, 520)).toBe('down');
    expect(detectSwipe(200, 400, 210, 530)).toBe('down'); // chênh nhẹ ngang
  });

  it('SWIPE-04: dưới ngưỡng / nhòe (không trục trội) → null', () => {
    expect(detectSwipe(200, 350, 230, 380)).toBeNull(); // 30/30 — dưới 2 ngưỡng
    expect(detectSwipe(200, 350, 200, 400)).toBeNull(); // dy=50 < 70
    expect(detectSwipe(200, 350, 155, 290)).toBeNull(); // dx=45≥40 nhưng dy=60 trội mà <70 → chưa rõ ý đồ
    expect(detectSwipe(200, 350, 250, 480)).toBe('down'); // dy=130 trội rõ → dọc
  });
});
