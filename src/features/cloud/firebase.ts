/**
 * Firebase — cấu hình + lazy init (Phase 5.1, LOG #037).
 * Config lấy từ Settings DB (JSON ND dán từ console) với fallback env
 * VITE_FIREBASE_CONFIG — cùng pattern Client ID Google (§XV: không hardcode).
 * SDK chỉ import ĐỘNG khi có config — người không dùng không trả chi phí bundle.
 * Chấp nhận JSON thuần hoặc object JS dán từ snippet console ('firebaseConfig = {...}').
 */

import { db } from '../../db/db';

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  messagingSenderId?: string;
  storageBucket?: string;
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

/**
 * Config mặc định của project Lịch Việt Pro (thông tin CÔNG KHAI theo thiết kế
 * Firebase web — bảo mật do Firestore rules đảm bảo, không phải bí mật config).
 * Ưu tiên: Settings DB (ND dán) → env build → default này.
 */
export const DEFAULT_FIREBASE_CONFIG: FirebaseWebConfig = {
  apiKey: 'AIzaSyAeJLkbhw7g4xRKc-n6uXLr3-vVopk-liw',
  authDomain: 'lich-viet-pro-517123.firebaseapp.com',
  projectId: 'lich-viet-pro-517123',
  appId: '1:597092662200:web:021db439f2ff2fd25ced4d',
};

/** Parser khoan dung: JSON thuần hoăc JS literal (key không ngoặc, nháy đơn). */
export function tolerantParseObject(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let body = text.slice(start, end + 1);
  try {
    const direct = JSON.parse(body) as unknown;
    return direct && typeof direct === 'object' && !Array.isArray(direct)
      ? (direct as Record<string, unknown>)
      : null;
  } catch {
    /* thử biến đổi JS literal */
  }
  body = body
    .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
    .replace(/'((?:[^'\\]|\\.)*)'/g, '"$1"')
    .replace(/,(\s*[}\]])/g, '$1');
  try {
    const parsed = JSON.parse(body) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function validateConfig(obj: Record<string, unknown>): FirebaseWebConfig | null {
  const apiKey = typeof obj.apiKey === 'string' ? obj.apiKey.trim() : '';
  const projectId = typeof obj.projectId === 'string' ? obj.projectId.trim() : '';
  const appId = typeof obj.appId === 'string' ? obj.appId.trim() : '';
  const authDomain =
    typeof obj.authDomain === 'string' && obj.authDomain.trim()
      ? obj.authDomain.trim()
      : projectId && apiKey
        ? `${projectId}.firebaseapp.com`
        : '';
  if (!apiKey || !projectId || !appId || !authDomain) return null;
  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    ...(typeof obj.messagingSenderId === 'string' ? { messagingSenderId: obj.messagingSenderId } : {}),
    ...(typeof obj.storageBucket === 'string' ? { storageBucket: obj.storageBucket } : {}),
  };
}

/** Parse config từ raw string dán vào; null nếu không hợp lệ. */
export function parseFirebaseConfig(raw: string | null | undefined): FirebaseWebConfig | null {
  const text = raw?.trim() ?? '';
  if (!text) return null;
  const obj = tolerantParseObject(text);
  if (!obj) return null;
  return validateConfig(obj);
}

/** Config từ Settings DB, fallback env build, cuối cùng default project. */
export async function getStoredFirebaseConfig(): Promise<FirebaseWebConfig | null> {
  const s = await db.settings.get('app');
  const fromDb = parseFirebaseConfig(s?.firebaseConfig ?? null);
  if (fromDb) return fromDb;
  const fromEnv = parseFirebaseConfig(env.VITE_FIREBASE_CONFIG ?? null);
  if (fromEnv) return fromEnv;
  return DEFAULT_FIREBASE_CONFIG;
}

export async function saveFirebaseConfig(raw: string): Promise<{ ok: boolean; error?: string }> {
  const parsed = parseFirebaseConfig(raw);
  if (!parsed) return { ok: false, error: 'invalid_config' };
  await db.settings.update('app', {
    firebaseConfig: raw.trim() || null,
    updatedAt: new Date().toISOString(),
  });
  resetFirebaseRuntime();
  return { ok: true };
}

export function isCloudConfigured(config: FirebaseWebConfig | null): config is FirebaseWebConfig {
  return config !== null;
}

/** localStorage 'firebase-emulator' = '1' (E2E đặt qua addInitScript) hoặc env build. */
export function isEmulatorEnabled(): boolean {
  if (env.VITE_FIREBASE_EMULATOR === '1') return true;
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem('firebase-emulator') === '1';
  } catch {
    return false;
  }
}

interface FirebaseRuntime {
  app: unknown;
  auth: unknown;
  firestore: unknown;
}

let runtime: FirebaseRuntime | null = null;

/** Lazy init app + auth + firestore; connect emulator khi bật. */
export async function getFirebaseRuntime(): Promise<FirebaseRuntime> {
  if (runtime) return runtime;
  const config = await getStoredFirebaseConfig();
  if (!config) throw new Error('missing_firebase_config');
  const { initializeApp, getApps, getApp } = await import('firebase/app');
  const { getAuth, connectAuthEmulator, setPersistence, browserLocalPersistence } = await import(
    'firebase/auth'
  );
  const { getFirestore, connectFirestoreEmulator } = await import('firebase/firestore');
    const app = getApps().length > 0 ? getApp() : initializeApp(config);
    const auth = getAuth(app);
    const firestore = getFirestore(app);
    // BẮT BUỘC connect emulator TRƯỚC setPersistence: nếu persistence bật trước,
    // SDK khôi phục session (fake token của emulator) qua endpoint PRODUCTION →
    // token bị từ chối → tự đăng xuất khi reload (LOG #040).
    if (isEmulatorEnabled()) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(firestore, '127.0.0.1', 8080);
    }
    await setPersistence(auth, browserLocalPersistence);
  runtime = { app, auth, firestore };
  return runtime;
}

/** Sau khi đổi config → init lại từ đầu. */
export function resetFirebaseRuntime(): void {
  runtime = null;
}
