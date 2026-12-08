import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import {
  onReminderToast,
  type ReminderToast,
} from '../features/reminders/reminderBus';
import { snoozeReminder } from '../features/reminders/reminderEngine';

interface ToastItem extends ReminderToast {
  leaving: boolean;
}

/** Toast thông báo reminder in-app (§XI.2). */
export function ReminderToasts(): React.JSX.Element | null {
  const { t } = useI18n();
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(
    () =>
      onReminderToast((toast) => {
        setItems((prev) => [...prev.slice(-2), { ...toast, leaving: false }]);
        setTimeout(() => {
          setItems((prev) => prev.map((i) => (i.id === toast.id ? { ...i, leaving: true } : i)));
        }, 8000);
        setTimeout(() => {
          setItems((prev) => prev.filter((i) => i.id !== toast.id));
        }, 8600);
      }),
    [],
  );

  if (items.length === 0) return null;

  return (
    <div className="reminder-stack" role="alert" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className={`reminder-toast${item.leaving ? ' leaving' : ''}${item.overdue ? ' overdue' : ''}`}>
          <div className="reminder-toast-main">
            <div className="reminder-toast-title">
              {item.overdue ? `${t('reminder.overdue')}: ${item.title}` : item.title}
            </div>
            <div className="reminder-toast-body">{item.body}</div>
          </div>
          <div className="reminder-toast-actions">
            <button
              type="button"
              className="btn ghost small"
              onClick={() => {
                void snoozeReminder(item.jobId, 10);
                setItems((prev) => prev.filter((i) => i.id !== item.id));
              }}
            >
              {t('reminder.snooze')}
            </button>
            <button
              type="button"
              className="btn secondary small"
              onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
            >
              {t('reminder.dismiss')}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
