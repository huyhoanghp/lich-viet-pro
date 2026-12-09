/**
 * Sync Bridge — cầu nối UI ↔ Sync Engine (P4-09).
 * Client ID lấy từ Settings DB, fallback env build VITE_GOOGLE_CLIENT_ID (§XV).
 * Token: GIS silent-first, chỉ hiện popup khi ND bấm kết nối/đồng bộ chủ động.
 */

import { db } from '../../db/db';
import {
  clearCachedToken,
  getCachedToken,
  initTokenClient,
  isGoogleConfigured,
  requestAccessToken,
  revokeAccessToken,
} from '../google/gis';
import { connectGoogle, openConflicts, resolveConflict, setQueueChangedCallback, syncAll, type SyncAllResult } from './syncEngine';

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
    await initTokenClient(clientId!);
    const token = await requestAccessToken('consent');
    await connectGoogle(token);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Silent-first đồng bộ; trả null nếu cần ND xác thực lại (không popup tự nhiên). */
export async function syncNowSilent(manual = false): Promise<SyncAllResult | null> {
  const clientId = await getStoredClientId();
  if (!isGoogleConfigured(clientId)) return null;
  const cached = getCachedToken();
  if (!cached) return null;
  return syncAll(cached, { manual });
}

/** ND bấm "Đồng bộ ngay": cho phép popup nếu chưa có token + retry cả 'failed'. */
export async function syncNowInteractive(): Promise<SyncAllResult | 'auth' | { error: string }> {
  const clientId = await getStoredClientId();
  if (!isGoogleConfigured(clientId)) return { error: 'missing_client_id' };
  try {
    await initTokenClient(clientId!);
    const token = await requestAccessToken('');
    return await syncAll(token, { manual: true });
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
