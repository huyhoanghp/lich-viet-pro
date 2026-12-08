/**
 * Reminder Bus — kênh đẩy reminder từ engine sang UI toast (in-app).
 */
export interface ReminderToast {
  id: string;
  title: string;
  body: string;
  jobId: string;
  /** true = nhắc quá hạn phát hiện khi mở lại app */
  overdue?: boolean;
}

type Listener = (t: ReminderToast) => void;

const listeners = new Set<Listener>();

export function onReminderToast(cb: Listener): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function emitReminderToast(toast: ReminderToast): void {
  for (const l of listeners) l(toast);
}
