import { useRef } from 'react';
import type { TouchEvent } from 'react';

interface SwipeHandlers {
  onPrev?: () => void;
  onNext?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
}

interface SwipeRefs {
  startX: number | null;
  startY: number | null;
}

const H_THRESHOLD = 40;
const V_THRESHOLD = 70;

/**
 * Nhận diện vuốt ngang (prev/next) + vuốt dọc (swipe up/down).
 * Ưu tiên trục có biên độ lớn hơn để tránh xung đột khi PDT vuốt chéo.
 */
export function useSwipe({
  onPrev,
  onNext,
  onSwipeUp,
  onSwipeDown,
}: SwipeHandlers): {
  onTouchStart: (e: TouchEvent<HTMLElement>) => void;
  onTouchEnd: (e: TouchEvent<HTMLElement>) => void;
} {
  const start = useRef<SwipeRefs>({ startX: null, startY: null });

  return {
    onTouchStart: (e) => {
      start.current.startX = e.touches[0]?.clientX ?? null;
      start.current.startY = e.touches[0]?.clientY ?? null;
    },
    onTouchEnd: (e) => {
      if (start.current.startX === null && start.current.startY === null) return;
      const dx = (e.changedTouches[0]?.clientX ?? 0) - (start.current.startX ?? 0);
      const dy = (e.changedTouches[0]?.clientY ?? 0) - (start.current.startY ?? 0);
      if (Math.abs(dx) >= Math.abs(dy)) {
        if (dx <= -H_THRESHOLD) onNext?.();
        else if (dx >= H_THRESHOLD) onPrev?.();
      } else {
        if (dy <= -V_THRESHOLD) onSwipeUp?.();
        else if (dy >= V_THRESHOLD) onSwipeDown?.();
      }
      start.current.startX = null;
      start.current.startY = null;
    },
  };
}
