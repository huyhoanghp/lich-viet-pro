import { useEffect } from 'react';
import { useI18n } from '../i18n';

export interface PickerOption<T extends string | number> {
  value: T;
  label: string;
  hint?: string;
}

interface PickerSheetProps<T extends string | number> {
  open: boolean;
  title: string;
  options: Array<PickerOption<T>>;
  value: T | null;
  onSelect: (value: T) => void;
  onClose: () => void;
}

/**
 * Bottom-sheet picker thống nhất style app — thay <select> hệ thống
 * (Android hiển thị radio list mặc định, không đồng nhất — phản hồi ND hình 2).
 */
export function PickerSheet<T extends string | number>({
  open,
  title,
  options,
  value,
  onSelect,
  onClose,
}: PickerSheetProps<T>): React.JSX.Element | null {
  const { t } = useI18n();

  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet picker-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <div className="sheet-head">
          <div className="sheet-title">{title}</div>
          <button type="button" className="icon-btn" aria-label={t('event.close')} onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="sheet-body picker-list">
          {options.map((opt) => (
            <button
              key={String(opt.value)}
              type="button"
              className={`picker-row${opt.value === value ? ' active' : ''}`}
              onClick={() => {
                onSelect(opt.value);
                onClose();
              }}
            >
              <span className="picker-row-main">
                <span className="picker-row-label">{opt.label}</span>
                {opt.hint && <span className="picker-row-hint">{opt.hint}</span>}
              </span>
              {opt.value === value && <span className="picker-check">✓</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Nút mở picker — hiển thị giá trị hiện tại, style thống nhất. */
export function PickerButton({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string;
  onClick: () => void;
}): React.JSX.Element {
  return (
    <button type="button" className="input picker-button" onClick={onClick} aria-label={label}>
      <span className="picker-button-value">{value}</span>
      <span className="picker-button-caret">▾</span>
    </button>
  );
}
