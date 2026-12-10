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
  fired: boolean;
}

const H_THRESHOLD = 40;
const V_THRESHOLD = 70;

export type SwipeAction = 'prev' | 'next' | 'up' | 'down';

/** Nhận diện hành động từ tổng dịch chuyển — hàm thuần (test unit được).
 * Ước lệch: trục chỉ "thắng" khi vượt ngưỡng hành động VÀ trội trục kia. */
export function detectSwipe(startX: number, startY: number, x: number, y: number): SwipeAction | null {
  const dx = x - startX;
  const dy = y - startY;
  const adx = Math.abs(dx);
  const ady = Math.abs(dy);
  if (adx >= H_THRESHOLD && adx >= ady) return dx < 0 ? 'next' : 'prev';
  if (ady >= V_THRESHOLD && ady > adx) return dy < 0 ? 'up' : 'down';
  return null;
}

/**
 * Nhận diện vuốt ngang (prev/next) + vuốt dọc (swipe up/down).
 * Kích NGAY trong touchmove khi vượt ngưỡng (không đợi touchend): trình duyệt
 * mobile có thể gửi touchcancel khi bắt đầu cuộn — nếu chỉ đo touchend thì
 * cử chỉ bị mất ("khung nhận cảm ứng chỉ vùng dưới cùng" — phản hồi ND).
 * Mỗi cử chỉ chỉ kích tối đa 1 lần.
 *
 * Bài học máy thật 0.9.6 (p45-real.cjs — CDP touch pipeline): KHÔNG chốt trục
 * sớm (LOCK_PX cũ 14px). Ngón thật khởi đầu vuốt ngang thường "cong" xuống
 * 10-20px → lock trục dọc sai từ bước đầu → cử chỉ ngang chết hoàn toàn
 * (ND: "vuốt chỉ ăn ở khu vực dưới cùng"). Thay bằng: chỉ bắn khi trục VƯỢT
 * NGƯỠNG HÀNH ĐỘNG và TRỘI hơn trục còn lại (dx≥40 & dx≥dy / dy≥70 & dy>dx) —
 * cử chỉ cong đầu vẫn ăn đúng ý đồ cuối.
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
  const st = useRef<SwipeState>({ startX: null, startY: null, fired: false });

  const reset = (): void => {
    st.current.startX = null;
    st.current.startY = null;
    st.current.fired = false;
  };

  const evaluate = (x: number, y: number): void => {
    const s = st.current;
    if (s.startX === null || s.startY === null || s.fired) return;
    const action = detectSwipe(s.startX, s.startY, x, y);
    if (!action) return;
    s.fired = true;
    if (action === 'next') onNext?.();
    else if (action === 'prev') onPrev?.();
    else if (action === 'up') onSwipeUp?.();
    else onSwipeDown?.();
  };

  return {
    onTouchStart: (e) => {
      if (shouldIgnore?.(e)) {
        reset();
        return;
      }
      st.current.startX = e.touches[0]?.clientX ?? null;
      st.current.startY = e.touches[0]?.clientY ?? null;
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
