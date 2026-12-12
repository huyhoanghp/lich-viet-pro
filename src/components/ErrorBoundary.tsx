import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * ErrorBoundary (Phase 6.1, LOG #039-5): chặn lỗi render → không bao giờ
 * "văng" trắng trang nữa. Fallback hiển thị thông báo thân thiện + nút
 * phục hồi; người dùng luôn có đường thoát (reload / về trang chủ).
 */
interface ErrorBoundaryProps {
  children: ReactNode;
  /** Label nhỏ hiển thị trong fallback (tên vùng bị lỗi) */
  area?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[AppErrorBoundary]', this.props.area ?? 'app', error.message, info.componentStack ?? '');
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <ErrorFallback area={this.props.area} />;
    }
    return this.props.children;
  }
}

/** Fallback dùng hook i18n (class component không dùng hook được). */
function ErrorFallback({ area }: { area?: string }): React.JSX.Element {
  const vi = area === 'page';
  return (
    <div className="error-boundary" role="alert">
      <span className="error-icon" aria-hidden="true">⚠️</span>
      <h2>{vi ? 'Có lỗi ở màn hình này' : 'Ứng dụng gặp sự cố'}</h2>
      <p>
        {vi
          ? 'Không hiển thị được phần này. Dữ liệu của bạn vẫn an toàn — hãy thử chuyển tab khác hoặc tải lại.'
          : 'Ứng dụng gặp lỗi khi hiển thị. Dữ liệu của bạn vẫn an toàn — hãy tải lại để tiếp tục.'}
      </p>
      <div className="error-actions">
        <button type="button" className="btn primary" onClick={() => window.location.reload()}>
          Tải lại ứng dụng
        </button>
        {!vi && (
          <button
            type="button"
            className="btn secondary"
            onClick={() => {
              window.location.hash = '#/';
              window.location.reload();
            }}
          >
            Về Trang chủ
          </button>
        )}
      </div>
    </div>
  );
}
