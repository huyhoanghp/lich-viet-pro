/**
 * editorTime — thuần helpers normalize giờ editor (LOG #057).
 * Chặn tạo event end < start khi đổi giờ bắt đầu: nếu end <= start sau khi
 * đổi → end = start + max(thời lượng cũ, 30′) (snap 15′).
 */

/** '16:30' → 990. Input rỗng/sai → null. */
export function hhmmToMin(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  if (h > 23 || mm > 59) return null;
  return h * 60 + mm;
}

/** min → 'HH:mm' (mod 24h). */
export function minToHhmm(total: number): string {
  const m = ((total % 1440) + 1440) % 1440;
  return `${`${Math.floor(m / 60)}`.padStart(2, '0')}:${`${m % 60}`.padStart(2, '0')}`;
}

/** end − start (phút); âm khi end trước start. Input sai → 0. */
export function endTimeDiffMin(start: string, end: string): number {
  const s = hhmmToMin(start);
  const e = hhmmToMin(end);
  if (s === null || e === null) return 0;
  return e - s;
}

/** Cộng N phút (snap 15′) vào 'HH:mm'. */
export function addMinToHhmm(hhmm: string, deltaMin: number): string {
  const base = hhmmToMin(hhmm) ?? 0;
  const snapped = Math.round(deltaMin / 15) * 15;
  return minToHhmm(base + Math.max(snapped, 15));
}

/**
 * End mới khi start đổi: giữ end nếu vẫn sau start; ngược lại
 * end = start + max(thời lượng cũ, 30′).
 */
export function nextEndAfterStartChange(oldStart: string, oldEnd: string, newStart: string): string {
  if (endTimeDiffMin(newStart, oldEnd) > 0) return oldEnd;
  const oldDur = Math.max(endTimeDiffMin(oldStart, oldEnd), 30);
  return addMinToHhmm(newStart, oldDur);
}
