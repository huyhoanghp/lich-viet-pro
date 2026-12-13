/**
 * Google Tasks 2 chiều (8.1, KI-012 — LOG #041 duyệt).
 * - PULL: tasks từ list mặc định của ND → upsert vào db.tasks theo googleTaskId.
 * - PUSH: task app chưa có googleTaskId → insert; có và local mới hơn (updatedAt
 *   > googleUpdatedAt) → patch; Google mới hơn sẽ được PULL ghi đè.
 * - v1 trung thực: KHÔNG đồng bộ xóa (xóa ở một bên không xóa bên kia) —
 *   tombstone Google cần hàng đợi riêng, đánh giá sau nếu ND cần.
 * Token: silent-first qua syncBridge (không popup tự nhiên); lỗi 401 → re-auth
 * silent 1 lần.
 */

import { db } from '../../db/db';
import type { Task } from '../../db/types';
import {
  appTaskToGoogleBody,
  getFirstTaskListId,
  googleTaskToPatch,
  insertGoogleTask,
  listAllTasks,
  newerSide,
  patchGoogleTask,
  type GoogleTask,
} from '../google/tasksApi';
import { getCachedToken, getCachedTokenScopes, clearCachedToken, initTokenClient, requestAccessToken, isGoogleConfigured } from '../google/gis';
import { getStoredAccountEmail, getStoredClientId } from './syncBridge';

export interface TasksSyncResult {
  pulled: number;
  pushed: number;
  updated: number;
  errors: string[];
}

const TASK_SCOPE = 'auth/tasks';

/** Token cache còn hạn nhưng có thể cấp TRƯỚC khi app thêm scope tasks (0.13.0) → 403. */
function cachedTokenHasTaskScope(): boolean {
  const cached = getCachedToken();
  if (!cached) return false;
  const scopes = getCachedTokenScopes();
  return scopes === null ? false : scopes.includes(TASK_SCOPE);
}

/**
 * Xin token: cache (đủ scope tasks) → silent → (nếu force) consent popup.
 * LOG #043b: token cache KHÔNG rõ scope (cấp từ consent cũ) phải bỏ —
 * Google trả 403 insufficientPermissions khi gọi Tasks API bằng nó.
 */
async function obtainToken(force: boolean): Promise<string> {
  if (cachedTokenHasTaskScope()) return getCachedToken() as string;
  const clientId = await getStoredClientId();
  if (!isGoogleConfigured(clientId)) throw new Error('missing_client_id');
  const hint = await getStoredAccountEmail();
  await initTokenClient(clientId as string, hint);
  return requestAccessToken(force ? 'consent' : '');
}

async function tokenWithRetry(force: boolean): Promise<string> {
  try {
    return await obtainToken(force);
  } catch (err) {
    // token cũ hết hạn giữa phiên → clear + thử silent 1 lần
    if (!force && getCachedToken() === null) {
      clearCachedToken();
      return obtainToken(false);
    }
    throw err;
  }
}

export async function syncGoogleTasks(force = false): Promise<TasksSyncResult> {
  const result: TasksSyncResult = { pulled: 0, pushed: 0, updated: 0, errors: [] };
  let token = await tokenWithRetry(force);
  let listId: string | null;
  try {
    listId = await getFirstTaskListId(token);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.startsWith('tasks_insufficient_scope')) {
      // token thiếu quyền Tasks → xin lại với consent (popup 1 lần, ND chủ động bấm)
      clearCachedToken();
      token = await obtainToken(true);
      listId = await getFirstTaskListId(token);
    } else {
      throw err;
    }
  }
  if (!listId) {
    result.errors.push('no_task_list');
    return result;
  }

  // ---- PULL ----
  const googleTasks: GoogleTask[] = await listAllTasks(token, listId);
  const locals = await db.tasks.toArray();
  const byGoogleId = new Map<string, Task>();
  for (const t of locals) if (t.googleTaskId) byGoogleId.set(t.googleTaskId, t);

  for (const g of googleTasks) {
    if (!g.id) continue;
    const local = byGoogleId.get(g.id);
    if (!local) {
      const now = new Date().toISOString();
      await db.tasks.put({
        id: crypto.randomUUID(),
        title: g.title?.trim() || '(Không tên)',
        notes: g.notes ?? null,
        dueAt: g.due ? g.due.slice(0, 10) : null,
        lunarDue: null,
        priority: 'medium',
        categoryId: null,
        done: g.status === 'completed',
        completedAt: g.status === 'completed' ? g.completed ?? now : null,
        reminderAt: null,
        createdAt: now,
        updatedAt: now,
        googleTaskId: g.id,
        googleUpdatedAt: g.updated ?? null,
      } satisfies Task);
      result.pulled += 1;
    } else if (newerSide(local.updatedAt, g.updated ?? null) === 'google') {
      const patch = googleTaskToPatch(g);
      const now = new Date().toISOString();
      await db.tasks.update(local.id, {
        ...patch,
        completedAt: patch.done ? (local.completedAt ?? now) : null,
        updatedAt: now,
        googleUpdatedAt: g.updated ?? null,
      });
      result.updated += 1;
    }
  }

  // ---- PUSH ----
  const afterPull = await db.tasks.toArray();
  for (const t of afterPull) {
    try {
      if (!t.googleTaskId) {
        const created = await insertGoogleTask(token, listId, appTaskToGoogleBody(t));
        await db.tasks.update(t.id, {
          googleTaskId: created.id,
          googleUpdatedAt: created.updated ?? new Date().toISOString(),
        });
        result.pushed += 1;
      } else {
        const g = googleTasks.find((x) => x.id === t.googleTaskId);
        const side = newerSide(t.updatedAt, g?.updated ?? t.googleUpdatedAt ?? null);
        if (side === 'local' && g) {
          const patched = await patchGoogleTask(token, listId, g.id, appTaskToGoogleBody(t));
          await db.tasks.update(t.id, { googleUpdatedAt: patched.updated ?? new Date().toISOString() });
          result.pushed += 1;
        }
      }
    } catch (err) {
      result.errors.push(err instanceof Error ? err.message : String(err));
      if (result.errors.length >= 5) break;
    }
  }
  return result;
}
