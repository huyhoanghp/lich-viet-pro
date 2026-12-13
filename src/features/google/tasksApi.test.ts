import { describe, expect, it } from 'vitest';
import { appTaskToGoogleBody, classifyTasksError, googleTaskToPatch, newerSide, type AppTaskLike } from './tasksApi';

const appTask = (over: Partial<AppTaskLike> = {}): AppTaskLike => ({
  id: 't1',
  title: 'Việc A',
  notes: 'ghi chú',
  dueAt: '2026-12-20',
  done: false,
  updatedAt: '2026-12-12T01:00:00.000Z',
  ...over,
});

describe('TASKS-8.1 mappers', () => {
  it('TASK-API-01 googleTaskToPatch: đủ trường', () => {
    const patch = googleTaskToPatch({
      id: 'g1',
      title: 'Gọi khách',
      notes: 'note',
      due: '2026-12-25T00:00:00.000Z',
      status: 'completed',
      updated: '2026-12-10T08:00:00.000Z',
    });
    expect(patch).toEqual({
      title: 'Gọi khách',
      notes: 'note',
      dueAt: '2026-12-25',
      done: true,
      googleTaskId: 'g1',
      googleUpdatedAt: '2026-12-10T08:00:00.000Z',
    });
  });

  it('TASK-API-02 googleTaskToPatch: thiếu notes/due + title rỗng → "(Không tên)"', () => {
    const patch = googleTaskToPatch({ id: 'g2', title: '   ', status: 'needsAction' });
    expect(patch.title).toBe('(Không tên)');
    expect(patch.notes).toBeNull();
    expect(patch.dueAt).toBeNull();
    expect(patch.done).toBe(false);
  });

  it('TASK-API-03 appTaskToGoogleBody: due date-only + done → completed', () => {
    const body = appTaskToGoogleBody(appTask({ done: true }));
    expect(body.title).toBe('Việc A');
    expect(body.notes).toBe('ghi chú');
    expect(body.due).toBe('2026-12-20T00:00:00.000Z');
    expect(body.status).toBe('completed');
    expect(typeof body.completed).toBe('string');
  });

  it('TASK-API-04 appTaskToGoogleBody: không due + needsAction (completed bỏ)', () => {
    const body = appTaskToGoogleBody(appTask({ dueAt: null, notes: null, done: false }));
    expect(body.due).toBeUndefined();
    expect(body.notes).toBeUndefined();
    expect(body.status).toBe('needsAction');
    expect(body.completed).toBeUndefined();
  });

  it('TASK-API-05 newerSide: local mới / Google mới / bằng', () => {
    expect(newerSide('2026-12-12T02:00:00.000Z', '2026-12-12T01:00:00.000Z')).toBe('local');
    expect(newerSide('2026-12-12T01:00:00.000Z', '2026-12-12T03:00:00.000Z')).toBe('google');
    expect(newerSide('x', 'x')).toBe('equal');
    expect(newerSide(null, null)).toBe('equal');
  });
});

describe('TASKS-8.1 classifyTasksError (LOG #043b — 403 phải phân biệt nguyên nhân)', () => {
  it('TASK-API-06a: body "has not been used"/disabled → api_disabled', () => {
    expect(
      classifyTasksError(403, '{"error":{"message":"Google Tasks API has not been used in project 597092662200 before or it is disabled."}}'),
    ).toBe('api_disabled');
    expect(classifyTasksError(403, '{"error":{"status":"PERMISSION_DENIED","message":"API disabled"}}')).toBe('api_disabled');
  });

  it('TASK-API-06b: insufficientPermissions → insufficient_scope', () => {
    expect(
      classifyTasksError(403, '{"error":{"message":"Request had insufficient authentication scopes."}}'),
    ).toBe('insufficient_scope');
  });

  it('TASK-API-06c: 403 nguyên nhân khác / 500 → other', () => {
    expect(classifyTasksError(403, '{"error":{"message":"quota exceeded"}}')).toBe('other');
    expect(classifyTasksError(500, 'boom')).toBe('other');
    expect(classifyTasksError(403, '')).toBe('other');
  });
});
