/**
 * ViewPager native (0.9.8, LOG #031/#032): 5 tab nav nằm cạnh nhau trong một
 * scroll container ngang có scroll-snap — Chrome Android tự phân tuyến
 * ngang/dọc (cuộn ngang = chuyển tab, cuộn dọc = cuộn nội dung trang), KHÔNG
 * dựa vào touchmove JS nữa. Nguyên nhân bỏ JS swipe: dữ liệu thật từ TouchDiagnostic
 * (LOG #030, 0.9.7) chứng minh Chrome Android "chiếm" cử chỉ trên mọi bề mặt
 * cuộn được — JS chỉ nhận sự kiện khi bề mặt không cuộn (touch-action:none).
 */
export const TAB_ORDER = ['/', '/calendar', '/tasks', '/agenda', '/settings'] as const;

/** Tab Lịch giữ cử chỉ riêng (ngang = đổi kỳ) và /tools nằm ngoài pager. */
export function inPager(pathname: string): boolean {
  return (TAB_ORDER as readonly string[]).includes(pathname);
}

/**
 * Index trang sau khi pager ngừng cuộn: scrollLeft / bề rộng trang, làm tròn
 * và kẹp trong [0, count-1] (thuần để test unit).
 */
export function snapIndex(scrollLeft: number, clientWidth: number, count: number): number {
  if (clientWidth <= 0) return 0;
  const idx = Math.round(scrollLeft / clientWidth);
  return Math.min(count - 1, Math.max(0, idx));
}
