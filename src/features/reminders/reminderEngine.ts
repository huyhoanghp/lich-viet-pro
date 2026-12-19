/**
 * Reminder Engine (§XI.3) — hàng đợi ReminderJob, chống trùng, snooze,
 * phục hồi sau restart, xử lý quá hạn.
 *
 * TRUNG THỰC (D-08, §XI.4): PWA tĩnh trên GitHub Pages KHÔNG có backend
 * push. Engine chỉ nhắc khi ứng dụng đang mở (tick 30s) và khi mở lại
 * app (phục hồi quá hạn). Browser Notification chỉ khi ND đã cấp quyền.
 * Không tuyên bố nhắc chính xác khi PWA đóng hoàn toàn.
 */
import { db } from '../../db/db';
import type { NotificationHistory, ReminderJob } from '../../db/types';
import { emitReminderToast } from './reminderBus';
import { materializeAllReminderJobs, getEventById } from '../events/eventService';

const TICK_MS = 30_000;
/** Quá hạn quá 7 ngày → dismissed (không spam lại). */
const OVERDUE_DISMISS_MS = 7 * 24 * 60 * 60 * 1000;

function pad2(n: number): string {
  return `${n}`.padStart(2, '0');
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

async function showBrowserNotification(title: string, body: string): Promise<void> {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/lich-viet-pro/pwa-192x192.png' });
  } catch {
    // Một số trình duyệt chặn constructor khi không focus — bỏ qua
  }
}

/** Bắn các job đến hạn; trả về số job đã bắn.
 * LOG #067: cap 5 nhắc/phiên quét (trickle) — mở app sau nhiều ngày không dồn
 * ập 20 toast + Notification; phần còn lại giữ pending, quét sau (30s) bắn tiếp. */
const FIRE_BURST_CAP = 5;

export async function fireDueJobs(): Promise<number> {
  const now = new Date();
  const nowIso = now.toISOString();
  const due = (await db.reminderJobs
    .where('state')
    .equals('pending')
    .filter((j) => j.fireAt <= nowIso)
    .toArray())
    .sort((a, b) => (a.fireAt < b.fireAt ? -1 : a.fireAt > b.fireAt ? 1 : 0))
    .slice(0, FIRE_BURST_CAP);

  let fired = 0;
  for (const job of due) {
    if (now.getTime() - new Date(job.fireAt).getTime() > OVERDUE_DISMISS_MS) {
      await db.reminderJobs.update(job.id, { state: 'dismissed' });
      continue;
    }
    const ev = await getEventById(job.eventId);
    if (!ev || ev.deleted) {
      await db.reminderJobs.update(job.id, { state: 'dismissed' });
      continue;
    }
    const overdue = now.getTime() - new Date(job.fireAt).getTime() > 5 * 60_000;
    const body = ev.allDay
      ? `${fmtTime(nowIso)} · Cả ngày`
      : `${fmtTime(ev.start)}${ev.location ? ` · ${ev.location}` : ''}`;
    await db.reminderJobs.update(job.id, {
      state: 'fired',
      firedAt: nowIso,
      snoozedUntil: null,
    });
    const history: NotificationHistory = {
      id: crypto.randomUUID(),
      reminderJobId: job.id,
      eventId: ev.id,
      channel: 'in_app',
      firedAt: nowIso,
      seen: false,
    };
    await db.notificationHistory.put(history);
    emitReminderToast({
      id: job.id,
      title: ev.title,
      body,
      jobId: job.id,
      overdue,
    });
    void showBrowserNotification(ev.title, body);
    fired++;
  }
  return fired;
}

/** Hoãn một nhắc thêm N phút. */
export async function snoozeReminder(jobId: string, minutes: number): Promise<void> {
  const job = await db.reminderJobs.get(jobId);
  if (!job) return;
  const until = new Date(Date.now() + minutes * 60000);
  const snoozed: Partial<ReminderJob> = {
    state: 'pending',
    fireAt: until.toISOString(),
    snoozedUntil: until.toISOString(),
  };
  await db.reminderJobs.update(jobId, snoozed);
}

/** Khởi động scheduler: phục hồi quá hạn khi mở app + tick định kỳ. */
export async function startReminderScheduler(): Promise<() => void> {
  await materializeAllReminderJobs();
  await fireDueJobs();

  const tick = (): void => {
    void fireDueJobs();
  };
  const interval = setInterval(tick, TICK_MS);
  const onVisible = (): void => {
    if (document.visibilityState === 'visible') {
      void materializeAllReminderJobs().then(tick);
    }
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisible);
  }

  return () => {
    clearInterval(interval);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisible);
    }
  };
}
