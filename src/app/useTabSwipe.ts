import { useLocation, useNavigate } from 'react-router-dom';
import { useSwipe } from '../features/calendar/useSwipe';
import type { TouchEvent } from 'react';

/** Thứ tự tab theo bottom nav — vuốt ngang chuyển tab kề (P-A, LOG #024/#025). */
export const TAB_ORDER = ['/', '/calendar', '/tasks', '/agenda', '/settings'] as const;

/**
 * Helper thuần (dễ test unit): từ đường dẫn hiện tại, tab kế tiếp theo hướng.
 * - `/calendar` + `/tools` KHÔNG tham gia chuỗi (Lịch giữ cử chỉ riêng — ngang
 *   = đổi kỳ; Tools mở từ nút tìm kiếm, ngoài nav).
 * - Trả null khi ở biên (tab đầu vuốt phải / tab cuối vuốt trái) hoặc path lạ.
 */
export function nextTab(pathname: string, dir: 'prev' | 'next'): string | null {
  if (pathname === '/calendar' || pathname === '/tools') return null;
  const i = (TAB_ORDER as readonly string[]).indexOf(pathname);
  if (i < 0) return null;
  const j = dir === 'next' ? i + 1 : i - 1;
  return j >= 0 && j < TAB_ORDER.length ? TAB_ORDER[j] : null;
}

/**
 * Vuốt ngang = chuyển tab trên Home/Việc/Agenda/Cài đặt. Vuốt dọc = cuộn
 * native (không handler). Bỏ qua cử chỉ bắt đầu trong input/textarea/select
 * (dịch con trỏ) hoặc .sheet (PickerSheet/confirm — cuộn nội bộ).
 */
export function useTabSwipe(): ReturnType<typeof useSwipe> {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useSwipe({
    shouldIgnore: (e: TouchEvent<HTMLElement>): boolean => {
      const el = e.target instanceof Element ? e.target : null;
      return el?.closest('input, textarea, select, .sheet') != null;
    },
    onPrev: () => {
      const to = nextTab(pathname, 'prev');
      if (to) navigate(to);
    },
    onNext: () => {
      const to = nextTab(pathname, 'next');
      if (to) navigate(to);
    },
  });
}
