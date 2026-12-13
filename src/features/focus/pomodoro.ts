/**
 * Pomodoro engine (10#6-D, LOG #054 — P5) — thuần để test.
 * Vòng: work (25′ mặc định) → break (5′) → work… đếm phiên work hoàn tất.
 */

export type PomoPhase = 'work' | 'break';

export interface PomoState {
  phase: PomoPhase;
  /** giây còn lại của phiên hiện tại */
  remainingSec: number;
  /** số phiên work hoàn tất trong chuỗi hiện hành */
  completedWork: number;
  running: boolean;
}

export function pomoDurations(workMin: number, breakMin: number): { workSec: number; breakSec: number } {
  const clampMin = (v: number): number => Math.max(1, Math.min(120, Math.round(v)));
  return { workSec: clampMin(workMin) * 60, breakSec: clampMin(breakMin) * 60 };
}

export function initialPomo(workMin: number, breakMin: number): PomoState {
  const d = pomoDurations(workMin, breakMin);
  return { phase: 'work', remainingSec: d.workSec, completedWork: 0, running: false };
}

/** tick 1 giây — trả state mới + cờ vừa hoàn tất phiên nào (nếu có). */
export function pomoTick(
  st: PomoState,
  workMin: number,
  breakMin: number,
): { state: PomoState; finished: PomoPhase | null } {
  if (!st.running || st.remainingSec > 1) {
    return { state: { ...st, remainingSec: st.running ? st.remainingSec - 1 : st.remainingSec }, finished: null };
  }
  // hết giây → chuyển phiên
  const d = pomoDurations(workMin, breakMin);
  if (st.phase === 'work') {
    return {
      state: { phase: 'break', remainingSec: d.breakSec, completedWork: st.completedWork + 1, running: true },
      finished: 'work',
    };
  }
  return {
    state: { phase: 'work', remainingSec: d.workSec, completedWork: st.completedWork, running: true },
    finished: 'break',
  };
}

export function pomoToggle(st: PomoState): PomoState {
  return { ...st, running: !st.running };
}

export function pomoReset(workMin: number, breakMin: number): PomoState {
  return initialPomo(workMin, breakMin);
}

export function pomoDisplay(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${`${m}`.padStart(2, '0')}:${`${s}`.padStart(2, '0')}`;
}
