/**
 * Google Tasks REST API v1 (8.1, KI-012 — LOG #041 duyệt).
 * Browser Token Model (ADR-003): fetch trực tiếp với access token GIS.
 * Mappers thuần tách riêng để unit test (RT-likes pattern).
 */

const TASKS_BASE = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists';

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
  if (!res.ok) throw new Error(`Google Tasks HTTP ${res.status}`);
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
  if (!res.ok) throw new Error(`Google Tasks HTTP ${res.status}`);
  return (await res.json()) as GoogleTask;
}

export async function patchGoogleTask(token: string, listId: string, taskId: string, body: Record<string, unknown>): Promise<GoogleTask> {
  const res = await fetch(`https://tasks.googleapis.com/tasks/v1/lists/${listId}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Google Tasks HTTP ${res.status}`);
  return (await res.json()) as GoogleTask;
}
