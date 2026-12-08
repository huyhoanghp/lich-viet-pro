import { useRef } from 'react';
import type { TouchEvent } from 'react';

/** Nhận diện vuốt ngang: trả handlers để gắn lên element. */
export function useSwipe(onPrev: () => void, onNext: () => void): {
  onTouchStart: (e: TouchEvent<HTMLElement>) => void;
  onTouchEnd: (e: TouchEvent<HTMLElement>) => void;
} {
  const startX = useRef<number | null>(null);

  return {
    onTouchStart: (e) => {
      startX.current = e.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (e) => {
      if (startX.current === null) return;
      const dx = e.changedTouches[0].clientX - startX.current;
      if (dx <= -40) onNext();
      else if (dx >= 40) onPrev();
      startX.current = null;
    },
  };
}
