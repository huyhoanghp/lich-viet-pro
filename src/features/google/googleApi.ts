/**
 * Google Calendar API v3 — REST wrappers mỏng (§7.2).
 * Transport dùng fetch trực tiếp từ trình duyệt với access_token (ADR-003).
 * Mọi hàm nhận token — engine quyết định khi nào xin token mới.
 */

export interface GoogleCalendarRef {
  id: string;
  summary: string;
  primary?: boolean;
  backgroundColor?: string;
  accessRole?: string;
}

export interface GoogleEventDateTime {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}

export interface GoogleEvent {
  id?: string;
  summary?: string;
  description?: string;
  location?: string;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  etag?: string;
  updated?: string;
  start?: GoogleEventDateTime;
  end?: GoogleEventDateTime;
  recurrence?: string[];
  /** Lần gốc của instance recurring (có = instance lẻ) */
  originalStart?: string;
  extendedProperties?: { private?: Record<string, string> };
}

export interface ListEventsResult {
  items: GoogleEvent[];
  nextSyncToken?: string;
  nextPageToken?: string;
}

export class GoogleApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'GoogleApiError';
  }
}

const BASE = 'https://www.googleapis.com/calendar/v3';

/** Transport injectable — unit test thay bằng fetch mock (không gọi mạng thật). */
export type ApiTransport = (url: string, init?: RequestInit) => Promise<Response>;
let transport: ApiTransport = (url, init) => fetch(url, init);
export function setApiTransport(fn: ApiTransport): void {
  transport = fn;
}
export function resetApiTransport(): void {
  transport = (url, init) => fetch(url, init);
}

async function call<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await transport(`${BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new GoogleApiError(0, 'Không có kết nối tới Google (offline?)');
  }
  if (!res.ok) {
    let message = `Google API ${res.status}`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // body không phải JSON
    }
    throw new GoogleApiError(res.status, message);
  }
  const text = await res.text();
  if (!text.trim()) return {} as T;
  // Audit A-1 (LOG #044): 200 với body KHÔNG phải JSON (HTML từ proxy/captive
  // portal) từng throw SyntaxError thô trong luồng sync — gói thành
  // GoogleApiError để các đường sync/undo xử lý được thay vì văng.
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new GoogleApiError(res.status, 'Phản hồi Google không đúng định dạng JSON');
  }
}

/** Danh sách lịch của tài khoản (§7.2 — Lấy danh sách lịch). */
export async function listCalendars(token: string): Promise<GoogleCalendarRef[]> {
  const data = await call<{ items?: GoogleCalendarRef[] }>(token, '/users/me/calendarList?minAccessRole=reader');
  return data.items ?? [];
}

interface ListEventsParams {
  syncToken?: string;
  timeMin?: string;
  timeMax?: string;
  pageToken?: string;
  maxResults?: number;
}

/** Events.list — pagination + syncToken (§7.3). 410 ném GoogleApiError(410). */
export async function listEvents(token: string, calendarId: string, params: ListEventsParams = {}): Promise<ListEventsResult> {
  const q = new URLSearchParams();
  q.set('maxResults', String(params.maxResults ?? 250));
  if (params.syncToken) q.set('syncToken', params.syncToken);
  else {
    if (params.timeMin) q.set('timeMin', params.timeMin);
    if (params.timeMax) q.set('timeMax', params.timeMax);
    q.set('orderBy', 'updated');
  }
  if (params.pageToken) q.set('pageToken', params.pageToken);
  q.set('showDeleted', 'true');
  const data = await call<ListEventsResult>(
    token,
    `/calendars/${encodeURIComponent(calendarId)}/events?${q.toString()}`,
  );
  return {
    items: data.items ?? [],
    nextSyncToken: data.nextSyncToken,
    nextPageToken: data.nextPageToken,
  };
}

/** Instances của 1 sự kiện định kỳ (cửa sổ thời gian) — cho series google-raw. */
export async function listInstances(
  token: string,
  calendarId: string,
  eventId: string,
  timeMin: string,
  timeMax: string,
): Promise<GoogleEvent[]> {
  const q = new URLSearchParams({ timeMin, timeMax, maxResults: '250' });
  const items: GoogleEvent[] = [];
  let pageToken: string | undefined;
  do {
    if (pageToken) q.set('pageToken', pageToken);
    const data = await call<ListEventsResult>(
      token,
      `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}/instances?${q.toString()}`,
    );
    items.push(...(data.items ?? []));
    pageToken = data.nextPageToken;
  } while (pageToken);
  return items;
}

export async function insertEvent(token: string, calendarId: string, event: GoogleEvent): Promise<GoogleEvent> {
  return call<GoogleEvent>(token, `/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: 'POST',
    body: JSON.stringify(event),
  });
}

export async function patchEvent(
  token: string,
  calendarId: string,
  eventId: string,
  patch: GoogleEvent,
): Promise<GoogleEvent> {
  return call<GoogleEvent>(
    token,
    `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    { method: 'PATCH', body: JSON.stringify(patch) },
  );
}

export async function deleteEvent(token: string, calendarId: string, eventId: string): Promise<void> {
  await call<unknown>(
    token,
    `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    { method: 'DELETE' },
  );
}
