import { useRef } from 'react';
import type { TouchEvent } from 'react';

interface SwipeHandlers {
  onPrev?: () => void;
  onNext?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  /** Gate tùy chọn: trả true = bỏ qua toàn bộ cử chỉ bắt đầu từ target này
   * (vd: input/sheet — vuốt trong ô nhập là dịch con trỏ, trong sheet là cuộn). */
  shouldIgnore?: (e: TouchEvent<HTMLElement>) => boolean;
}

interface SwipeState {
  startX: number | null;
  startY: number | null;
  axis: 0 | 1 | 2; // 0 chưa rõ, 1 ngang, 2 dọc — khóa khi vượt LOCK_PX
  fired: boolean;
}

const H_THRESHOLD = 40;
const V_THRESHOLD = 70;
/** Chốt trục sớm để vuốt chéo không kích 2 hướng (phản hồi ND: cảm ứng bất ổn) */
const LOCK_PX = 14;

/**
 * Nhận diện vuốt ngang (prev/next) + vuốt dọc (swipe up/down).
 * Kích NGAY trong touchmove khi vượt ngưỡng (không đợi touchend): trình duyệt
 * mobile có thể gửi touchcancel khi bắt đầu cuộn — nếu chỉ đo touchend thì
 * cử chỉ bị mất ("khung nhận cảm ứng chỉ vùng dưới cùng" — phản hồi ND).
 * Mỗi cử chỉ chỉ kích tối đa 1 lần.
 */
export function useSwipe({
  onPrev,
  onNext,
  onSwipeUp,
  onSwipeDown,
  shouldIgnore,
}: SwipeHandlers): {
  onTouchStart: (e: TouchEvent<HTMLElement>) => void;
  onTouchMove: (e: TouchEvent<HTMLElement>) => void;
  onTouchEnd: (e: TouchEvent<HTMLElement>) => void;
  onTouchCancel: (e: TouchEvent<HTMLElement>) => void;
} {
  const st = useRef<SwipeState>({ startX: null, startY: null, axis: 0, fired: false });

  const reset = (): void => {
    st.current.startX = null;
    st.current.startY = null;
    st.current.axis = 0;
    st.current.fired = false;
  };

  const evaluate = (x: number, y: number): void => {
    const s = st.current;
    if (s.startX === null || s.startY === null || s.fired) return;
    const dx = x - s.startX;
    const dy = y - s.startY;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (s.axis === 0) {
      if (adx < LOCK_PX && ady < LOCK_PX) return;
      s.axis = adx >= ady ? 1 : 2;
    }
    if (s.axis === 1) {
      if (dx <= -H_THRESHOLD) { s.fired = true; onNext?.(); }
      else if (dx >= H_THRESHOLD) { s.fired = true; onPrev?.(); }
    } else {
      if (dy <= -V_THRESHOLD) { s.fired = true; onSwipeUp?.(); }
      else if (dy >= V_THRESHOLD) { s.fired = true; onSwipeDown?.(); }
    }
  };

  return {
    onTouchStart: (e) => {
      if (shouldIgnore?.(e)) {
        reset();
        return;
      }
      st.current.startX = e.touches[0]?.clientX ?? null;
      st.current.startY = e.touches[0]?.clientY ?? null;
      st.current.axis = 0;
      st.current.fired = false;
    },
    onTouchMove: (e) => {
      const t = e.touches[0];
      if (!t) return;
      evaluate(t.clientX, t.clientY);
    },
    onTouchEnd: (e) => {
      const t = e.changedTouches[0];
      if (t) evaluate(t.clientX, t.clientY);
      reset();
    },
    onTouchCancel: () => {
      // Không evaluate — browser đã chiếm cử chỉ (cuộn); bỏ an toàn
      reset();
    },
  };
}
