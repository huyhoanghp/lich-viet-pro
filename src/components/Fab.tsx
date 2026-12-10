interface FabProps {
  onClick: () => void;
  ariaLabel: string;
}

/** Nút hành động nổi — tạo sự kiện (Phase 3, giải quyết KI-002).
 *  0.9.8: bọc .fab-wrap sticky (thay vì position:fixed) — phần tử fixed nằm
 *  ngoài cây scroll của Chrome nên cử chỉ vuốt bắt đầu trên FAB không bao giờ
 *  pan được pager; sticky vẫn nổi trên nội dung mà vẫn thuộc scroll tree. */
export function Fab({ onClick, ariaLabel }: FabProps): React.JSX.Element {
  return (
    <div className="fab-wrap">
      <button type="button" className="fab" aria-label={ariaLabel} onClick={onClick}>
        +
      </button>
    </div>
  );
}
