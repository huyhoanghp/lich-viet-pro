import { useEffect, useRef, useState } from 'react';
import { useI18n, type TranslationKey } from '../i18n';

export type FabAction = 'event' | 'task' | 'note' | 'doc';

interface FabMenuProps {
  onAction: (kind: FabAction) => void;
  ariaLabel: string;
}

const ITEMS: Array<{ kind: FabAction; icon: string; labelKey: TranslationKey; testId: string }> = [
  { kind: 'event', icon: '📅', labelKey: 'fab.event', testId: 'fab-event' },
  { kind: 'task', icon: '✅', labelKey: 'fab.task', testId: 'fab-task' },
  { kind: 'note', icon: '📝', labelKey: 'fab.note', testId: 'fab-note' },
  { kind: 'doc', icon: '🪪', labelKey: 'fab.doc', testId: 'fab-doc' },
];

/** FAB menu tạo nhanh 4 loại (Phase C, LOG #056 — Nang_cap_Prompt §4.5).
 *  Tap FAB → menu mở; chọn item → onAction; tap nền ngoài → đóng.
 *  Vẫn bọc .fab-wrap sticky như Fab (bài học B-12 — FAB phải thuộc scroll tree). */
export function FabMenu({ onAction, ariaLabel }: FabMenuProps): React.JSX.Element {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: TouchEvent | MouseEvent): void => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('touchstart', onDoc, { passive: true });
    document.addEventListener('mousedown', onDoc);
    return () => {
      document.removeEventListener('touchstart', onDoc);
      document.removeEventListener('mousedown', onDoc);
    };
  }, [open]);

  return (
    <div className="fab-wrap" ref={wrapRef}>
      {open && (
        <div className="fab-menu" data-testid="fab-menu">
          {ITEMS.map((it) => (
            <button
              key={it.kind}
              type="button"
              className="fab-item"
              data-testid={it.testId}
              onClick={() => {
                setOpen(false);
                onAction(it.kind);
              }}
            >
              <span className="fab-item-ic">{it.icon}</span>
              {t(it.labelKey)}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className={`fab${open ? ' open' : ''}`}
        aria-label={ariaLabel}
        aria-expanded={open}
        data-testid="fab-main"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? '×' : '+'}
      </button>
    </div>
  );
}
