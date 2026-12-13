/**
 * Sync Bridge — cầu nối UI ↔ Sync Engine (P4-09).
 * Client ID lấy từ Settings DB, fallback env build VITE_GOOGLE_CLIENT_ID (§XV).
 * Token: GIS silent-first, chỉ hiện popup khi ND bấm kết nối/đồng bộ chủ động.
 */

import { db } from '../../db/db';
import { GoogleApiError } from '../google/googleApi';
import {
  clearCachedToken,
  getCachedToken,
  initTokenClient,
  isGoogleConfigured,
  requestAccessToken,
  revokeAccessToken,
} from '../google/gis';
import { connectGoogle, openConflicts, resolveConflict, setQueueChangedCallback, syncAll, type SyncAllResult } from './syncEngine';
import { scheduleRtPush } from '../realtime/rtSync';
import { scheduleCloudBackup } from '../cloud/cloudBackup';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export async function getStoredClientId(): Promise<string | null> {
  const s = await db.settings.get('app');
  const fromDb = s?.googleClientId?.trim() ?? '';
  if (fromDb) return fromDb;
  const fromEnv = env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';
  return fromEnv || null;
}

export async function saveClientId(clientId: string): Promise<void> {
  const trimmed = clientId.trim();
  await db.settings.update('app', {
    googleClientId: trimmed || null,
    updatedAt: new Date().toISOString(),
  });
  clearCachedToken();
  // LOG #043: Client ID phải lên cloud/RT ngay — nếu không, thiết bị khác
  // push settings (googleClientId:null) sẽ ghi đè mất cấu hình này.
  scheduleRtPush();
  scheduleCloudBackup();
}

/** Email tài khoản Google đã từng kết nối (hint cho GIS — LOG #039-2). */
export async function getStoredAccountEmail(): Promise<string | null> {
  const s = await db.settings.get('app');
  return s?.googleAccountEmail ?? null;
}

/** Lưu email tài khoản (từ lịch chính — id chính là email). */
async function rememberAccountEmail(): Promise<void> {
  try {
    const sources = await db.calendarSources.where('type').equals('google').toArray();
    const primary = sources.find((s) => s.sortOrder === 0) ?? sources[0];
    if (!primary?.externalId) return;
    const email = primary.externalId.includes('@') ? primary.externalId : null;
    if (!email) return;
    const s = await db.settings.get('app');
    if (s && s.googleAccountEmail !== email) {
      await db.settings.update('app', { googleAccountEmail: email, updatedAt: new Date().toISOString() });
    }
  } catch {
    // không chặn kết nối vì lỗi lưu email
  }
}

export interface GoogleUiState {
  configured: boolean;
  connected: boolean;
}

export async function probeGoogle(): Promise<GoogleUiState> {
  const clientId = await getStoredClientId();
  const configured = isGoogleConfigured(clientId);
  const connected = configured && getCachedToken() !== null;
  return { configured, connected };
}

/** ND bấm "Kết nối Google": consent popup → CalendarList → sources + states. */
export async function connectFlow(): Promise<{ ok: boolean; error?: string }> {
  const clientId = await getStoredClientId();
  if (!isGoogleConfigured(clientId)) return { ok: false, error: 'missing_client_id' };
  try {
    const hint = await getStoredAccountEmail();
    await initTokenClient(clientId!, hint);
    const token = await requestAccessToken('consent');
    await connectGoogle(token);
    await rememberAccountEmail();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Re-auth SILENT (GIS prompt:'' + hint tài khoản đã chọn — LOG #039-2):
 * có hint + session Google còn → không hiện chọn tài khoản nữa.
 * Timeout 15s chống treo (popup bị đóng ép — KI-011).
 */
async function silentToken(clientId: string): Promise<string | null> {
  try {
    const hint = await getStoredAccountEmail();
    await initTokenClient(clientId, hint);
    const token = await Promise.race([
      requestAccessToken(''),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error('silent timeout')), 15000)),
    ]);
    return token as string;
  } catch {
    return null;
  }
}

/**
 * Đồng bộ khi MỞ APP (LOG #039-2): CHỈ dùng token cache. Không gọi GIS
 * khi chưa có hint → không bao giờ bật trang chọn tài khoản lúc mới mở app.
 * Có hint → xin im lặng (session còn thì vô hình, chết thì bỏ qua).
 */
export async function syncOnAppStart(): Promise<void> {
  const clientId = await getStoredClientId();
  if (!isGoogleConfigured(clientId)) return;
  let token = getCachedToken();
  if (!token) {
    const hint = await getStoredAccountEmail();
    if (!hint) return; // chưa từng biết tài khoản → không mở popup tự nhiên
    token = await silentToken(clientId!);
    if (!token) return;
  }
  try {
    await syncAll(token, { manual: false });
  } catch {
    // bỏ qua — ND bấm "Đồng bộ ngay" khi cần
  }
}

/** Silent-first đồng bộ; trả null nếu cần ND xác thực lại (không popup tự nhiên). */
export async function syncNowSilent(manual = false): Promise<SyncAllResult | null> {
  const clientId = await getStoredClientId();
  if (!isGoogleConfigured(clientId)) return null;
  let token = getCachedToken();
  if (!token) {
    token = await silentToken(clientId!);
    if (!token) return null;
  }
  try {
    const res = await syncAll(token, { manual });
    if (res.errors.some((e) => /401|invalid credentials/i.test(e))) {
      // Token hết hạn giữa phiên — re-auth silent 1 lần rồi thử lại
      clearCachedToken();
      const retry = await silentToken(clientId!);
      if (!retry) return null;
      return await syncAll(retry, { manual });
    }
    return res;
  } catch (err) {
    if (err instanceof GoogleApiError && err.status === 401) {
      clearCachedToken();
      const retry = await silentToken(clientId!);
      if (!retry) return null;
      return await syncAll(retry, { manual });
    }
    throw err;
  }
}

/** ND bấm "Đồng bộ ngay": cho phép popup nếu chưa có token + retry cả 'failed'. */
export async function syncNowInteractive(): Promise<SyncAllResult | 'auth' | { error: string }> {
  const clientId = await getStoredClientId();
  if (!isGoogleConfigured(clientId)) return { error: 'missing_client_id' };
  try {
    const hint = await getStoredAccountEmail();
    await initTokenClient(clientId!, hint);
    const token = await requestAccessToken('');
    const res = await syncAll(token, { manual: true });
    await rememberAccountEmail();
    return res;
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

let autoSyncTimer: ReturnType<typeof setTimeout> | null = null;
let autoSyncInstalled = false;

/**
 * Auto-sync sau mutation: eventService enqueue → đợi 6s (gom cụm thao tác)
 * → sync silent (chỉ khi online + có token cache — không popup).
 */
export function installAutoSync(): void {
  if (autoSyncInstalled) return;
  autoSyncInstalled = true;
  setQueueChangedCallback(() => {
    if (autoSyncTimer) clearTimeout(autoSyncTimer);
    autoSyncTimer = setTimeout(() => {
      autoSyncTimer = null;
      if (!navigator.onLine) return;
      void syncNowSilent().catch(() => undefined);
    }, 6000);
  });
}

export async function disconnectFlow(): Promise<void> {
  await revokeAccessToken();
  const sources = await db.calendarSources.where('type').equals('google').toArray();
  for (const s of sources) {
    await db.calendarSources.update(s.id, { visible: false });
  }
}

export { openConflicts, resolveConflict };
