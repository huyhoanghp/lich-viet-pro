interface FabProps {
  onClick: () => void;
  ariaLabel: string;
}

/** Nút hành động nổi — tạo sự kiện (Phase 3, giải quyết KI-002). */
export function Fab({ onClick, ariaLabel }: FabProps): React.JSX.Element {
  return (
    <button type="button" className="fab" aria-label={ariaLabel} onClick={onClick}>
      +
    </button>
  );
}
