/**
 * Google Identity Services — Browser Token Model (ADR-003, §VIII).
 * - Không backend, không client secret ở frontend (§XV).
 * - Token NGẮN HẠN: chỉ giữ trong memory + sessionStorage (~1h, GIS tự cấp).
 * - Client ID không hardcode: lấy từ Settings (DB) hoặc env build.
 */

export const GOOGLE_SCOPES =
  'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/tasks';

const GSI_SRC = 'https://accounts.google.com/gsi/client';
const SS_TOKEN_KEY = 'lvp.gis.token';
const SS_EXPIRES_KEY = 'lvp.gis.expiresAt';
const SS_SCOPE_KEY = 'lvp.gis.scope';

interface TokenResponse {
  access_token: string;
  expires_in: number;
  scope?: string;
}

interface TokenClientConfig {
  client_id: string;
  scope: string;
  /** Tài khoản ưu tiên (LOG #039-2): GIS tự chọn, không hỏi lại mỗi lần mở app */
  hint?: string;
  callback: (response: TokenResponse) => void;
  error_callback?: (error: { type?: string; message?: string }) => void;
}

export interface GoogleGlobal {
  accounts: {
    oauth2: {
      initTokenClient: (config: TokenClientConfig) => { requestAccessToken: (options?: { prompt?: string; hint?: string }) => void };
      revoke: (token: string, done?: () => void) => void;
    };
  };
}

let gisPromise: Promise<GoogleGlobal> | null = null;
let tokenClient: { requestAccessToken: (options?: { prompt?: string; hint?: string }) => void } | null = null;
let accountHint: string | null = null;
let pendingRequest: ((token: TokenResponse) => void) | null = null;
let pendingError: ((err: Error) => void) | null = null;

/** Nạp script GIS 1 lần (PWA offline → lỗi mạng trả về rõ ràng). */
export function loadGis(): Promise<GoogleGlobal> {
  if (gisPromise) return gisPromise;
  gisPromise = new Promise((resolve, reject) => {
    const w = window as unknown as { google?: GoogleGlobal };
    if (w.google?.accounts?.oauth2) {
      resolve(w.google);
      return;
    }
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (w.google?.accounts?.oauth2) resolve(w.google);
      else reject(new Error('GIS loaded but google.accounts missing'));
    };
    script.onerror = () => reject(new Error('Không tải được Google Identity Services (kiểm tra mạng)'));
    document.head.appendChild(script);
  });
  return gisPromise;
}

function readSessionToken(): { accessToken: string; expiresAt: number } | null {
  try {
    const token = sessionStorage.getItem(SS_TOKEN_KEY);
    const expiresAt = Number(sessionStorage.getItem(SS_EXPIRES_KEY) ?? '0');
    if (!token || !Number.isFinite(expiresAt)) return null;
    return { accessToken: token, expiresAt };
  } catch {
    return null;
  }
}

function storeSessionToken(token: string, expiresAt: number): void {
  try {
    sessionStorage.setItem(SS_TOKEN_KEY, token);
    sessionStorage.setItem(SS_EXPIRES_KEY, String(expiresAt));
  } catch {
    // sessionStorage không khả dụng — chỉ giữ memory
  }
}

export function getCachedToken(): string | null {
  const t = readSessionToken();
  if (t && t.expiresAt > Date.now()) return t.accessToken;
  return null;
}

/** Scope của token cache (GIS trả về trong response.scope) — null nếu không biết. */
export function getCachedTokenScopes(): string | null {
  try {
    return sessionStorage.getItem(SS_SCOPE_KEY);
  } catch {
    return null;
  }
}

export function clearCachedToken(): void {
  try {
    sessionStorage.removeItem(SS_TOKEN_KEY);
    sessionStorage.removeItem(SS_EXPIRES_KEY);
    sessionStorage.removeItem(SS_SCOPE_KEY);
  } catch {
    // ignore
  }
}

/** Khởi tạo token client với Client ID + tài khoản đã chọn (gọi lại được khi đổi). */
export async function initTokenClient(clientId: string, hint?: string | null): Promise<void> {
  const google = await loadGis();
  accountHint = hint ?? null;
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: GOOGLE_SCOPES,
    hint: accountHint ?? undefined,
    callback: (response) => {
      const expiresAt = Date.now() + Math.max(60, (response.expires_in ?? 3600) - 60) * 1000;
      storeSessionToken(response.access_token, expiresAt);
      try {
        if (response.scope) sessionStorage.setItem(SS_SCOPE_KEY, response.scope);
        else sessionStorage.removeItem(SS_SCOPE_KEY);
      } catch {
        // sessionStorage không khả dụng — bỏ qua
      }
      pendingRequest?.(response);
      pendingRequest = null;
      pendingError = null;
    },
    error_callback: (error) => {
      pendingError?.(new Error(error.message || 'Google từ chối/yêu cầu chưa hoàn tất'));
      pendingRequest = null;
      pendingError = null;
    },
  });
}

/**
 * Xin access token. prompt='': lấy im lặng nếu đã cấp quyền trước;
 * prompt='consent': hiện cửa sổ chọn tài khoản/cấp quyền.
 */
export async function requestAccessToken(prompt = ''): Promise<string> {
  const cached = getCachedToken();
  if (cached && prompt === '') return cached;
  if (!tokenClient) throw new Error('Google chưa được cấu hình (thiếu Client ID)');
  return new Promise<string>((resolve, reject) => {
    pendingRequest = (response) => resolve(response.access_token);
    pendingError = (err) => reject(err);
    tokenClient?.requestAccessToken({ prompt, hint: accountHint ?? undefined });
  });
}

/** Thu hồi token trên Google + xóa bản địa. */
export async function revokeAccessToken(): Promise<void> {
  const token = readSessionToken();
  clearCachedToken();
  if (!token) return;
  try {
    const google = await loadGis();
    google.accounts.oauth2.revoke(token.accessToken);
  } catch {
    // offline: chỉ xóa bản địa
  }
}

export function isGoogleConfigured(clientId: string | null | undefined): boolean {
  return typeof clientId === 'string' && clientId.trim().length > 20;
}
