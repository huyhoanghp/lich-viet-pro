/**
 * Google Tasks REST API v1 (8.1, KI-012 — LOG #041 duyệt).
 * Browser Token Model (ADR-003): fetch trực tiếp với access token GIS.
 * Mappers thuần tách riêng để unit test (RT-likes pattern).
 */

const TASKS_BASE = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists';

/**
 * Phân loại lỗi Google Tasks (LOG #043b): body JSON của Google có
 * error.message/errors — phân biệt API CHƯA BẬT (ND cần bật trong Cloud
 * Console) với thiếu quyền scope (app tự xin lại token) với lỗi khác.
 */
export type TasksApiErrorKind = 'api_disabled' | 'insufficient_scope' | 'other';

export function classifyTasksError(status: number, bodyText: string): TasksApiErrorKind {
  const lower = bodyText.toLowerCase();
  if (status === 403 || status === 404) {
    if (
      lower.includes('has not been used') ||
      lower.includes('disabled') ||
      lower.includes('api not enabled') ||
      lower.includes('servicedisabled') ||
      lower.includes('tasks api has not')
    ) {
      return 'api_disabled';
    }
    if (lower.includes('insufficient') || lower.includes('not authorized') || lower.includes('permission')) {
      return 'insufficient_scope';
    }
  }
  if (status === 401 && lower.includes('insufficient')) return 'insufficient_scope';
  return 'other';
}

/** Message lỗi thân thiện kèm lý do gốc của Google (nếu đọc được). */
export async function tasksHttpError(res: Response): Promise<Error> {
  let bodyText = '';
  try {
    bodyText = await res.text();
  } catch {
    // không đọc được body
  }
  const kind = classifyTasksError(res.status, bodyText);
  if (kind === 'api_disabled') {
    return new Error(`tasks_api_disabled:${res.status}:${bodyText.slice(0, 300)}`);
  }
  if (kind === 'insufficient_scope') {
    return new Error(`tasks_insufficient_scope:${res.status}`);
  }
  return new Error(`Google Tasks HTTP ${res.status}`);
}

export interface GoogleTask {
  id: string;
  title?: string;
  notes?: string;
  /** RFC3339 hoặc date — app dùng YYYY-MM-DD */
  due?: string;
  status?: 'needsAction' | 'completed';
  completed?: string;
  updated?: string;
  deleted?: boolean;
}

export interface TaskListResult {
  items?: GoogleTask[];
  nextPageToken?: string;
}

export interface AppTaskLike {
  id: string;
  title: string;
  notes: string | null;
  dueAt: string | null;
  done: boolean;
  updatedAt: string;
  googleTaskId?: string | null;
  googleUpdatedAt?: string | null;
}

/** Google Task → dữ liệu cập nhật app Task (đúng RFC: due có thể là date-only). */
export function googleTaskToPatch(g: GoogleTask): Partial<AppTaskLike> {
  return {
    title: g.title?.trim() || '(Không tên)',
    notes: g.notes ?? null,
    dueAt: g.due ? g.due.slice(0, 10) : null,
    done: g.status === 'completed',
    googleTaskId: g.id,
    googleUpdatedAt: g.updated ?? null,
  };
}

/** App Task → body tạo/cập nhật Google Task. */
export function appTaskToGoogleBody(t: AppTaskLike): Record<string, unknown> {
  const body: Record<string, unknown> = {
    title: t.title,
    notes: t.notes ?? undefined,
  };
  if (t.dueAt) body.due = `${t.dueAt}T00:00:00.000Z`;
  if (t.done) {
    body.status = 'completed';
    body.completed = new Date().toISOString();
  } else {
    body.status = 'needsAction';
    body.completed = undefined;
  }
  return body;
}

/** Quá hạn so sánh updatedAt chuỗi ISO — trả 'local' nếu app mới hơn, 'google' nếu Google mới hơn, 'equal'. */
export function newerSide(localUpdatedAt: string | null | undefined, googleUpdatedAt: string | null | undefined): 'local' | 'google' | 'equal' {
  const l = localUpdatedAt ?? '';
  const g = googleUpdatedAt ?? '';
  if (l === g) return 'equal';
  return l > g ? 'local' : 'google';
}

async function getJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw await tasksHttpError(res);
  return (await res.json()) as T;
}

/** Danh sách task list đầu tiên (dùng list mặc định của ND). */
export async function getFirstTaskListId(token: string): Promise<string | null> {
  const data = await getJson<{ items?: Array<{ id: string }> }>(`${TASKS_BASE}?maxResults=1`, token);
  return data.items?.[0]?.id ?? null;
}

/** Đọc toàn bộ tasks (kể cả hoàn thành, ≤5 trang × 100). */
export async function listAllTasks(token: string, listId: string): Promise<GoogleTask[]> {
  const out: GoogleTask[] = [];
  let pageToken: string | undefined;
  for (let i = 0; i < 5; i++) {
    const url = `https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks?maxResults=100&showCompleted=true&showHidden=true${pageToken ? `&pageToken=${pageToken}` : ''}`;
    const data = await getJson<TaskListResult>(url, token);
    for (const t of data.items ?? []) if (!t.deleted) out.push(t);
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }
  return out;
}

export async function insertGoogleTask(token: string, listId: string, body: Record<string, unknown>): Promise<GoogleTask> {
  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await tasksHttpError(res);
  return (await res.json()) as GoogleTask;
}

export async function patchGoogleTask(token: string, listId: string, taskId: string, body: Record<string, unknown>): Promise<GoogleTask> {
  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw await tasksHttpError(res);
  return (await res.json()) as GoogleTask;
}
