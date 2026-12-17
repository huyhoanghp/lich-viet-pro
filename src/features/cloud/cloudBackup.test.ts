/**
 * CLD-TEST: helper thuần của cloud backup — parse config, chunk, dedupe,
 * guard auto-backup trong node. Firebase SDK KHÔNG được import thực tế
 * (mọi op Firestore đều dynamic import + cần account/emulator).
 */

import { describe, expect, it, vi, afterEach } from 'vitest';
import {
  CHUNK_SIZE,
  AUTO_BACKUP_ID,
  contentChecksumOf,
  joinChunks,
  metaAfterDelete,
  runAutoBackup,
  scheduleCloudBackup,
  shouldSkipAuto,
  splitChunks,
} from './cloudBackup';
import { parseFirebaseConfig, tolerantParseObject } from './firebase';
import { db } from '../../db/db';

describe('CLD-01 tolerantParseObject', () => {
  it('JSON thuần', () => {
    expect(tolerantParseObject('{"a":1}')).toEqual({ a: 1 });
  });
  it('JS literal dán từ console (nháy đơn + key không ngoặc)', () => {
    const snippet = `const firebaseConfig = {
      apiKey: "AIza-x",
      authDomain: 'demo.firebaseapp.com',
      projectId: 'demo',
    };`;
    expect(tolerantParseObject(snippet)).toEqual({
      apiKey: 'AIza-x',
      authDomain: 'demo.firebaseapp.com',
      projectId: 'demo',
    });
  });
  it('rác → null', () => {
    expect(tolerantParseObject('không có object ở đây')).toBeNull();
    expect(tolerantParseObject('')).toBeNull();
    expect(tolerantParseObject('[]{')).toBeNull();
  });
});

describe('CLD-02 parseFirebaseConfig', () => {
  const valid = JSON.stringify({
    apiKey: 'AIzaTest',
    authDomain: 'demo.firebaseapp.com',
    projectId: 'demo',
    appId: '1:1:web:abc',
  });
  it('config hợp lệ', () => {
    expect(parseFirebaseConfig(valid)).toMatchObject({ projectId: 'demo' });
  });
  it('thiếu appId → null', () => {
    expect(
      parseFirebaseConfig('{"apiKey":"a","authDomain":"d","projectId":"p"}'),
    ).toBeNull();
  });
  it('authDomain thiếu → tự suy từ projectId', () => {
    const c = parseFirebaseConfig('{"apiKey":"a","projectId":"proj","appId":"x"}');
    expect(c?.authDomain).toBe('proj.firebaseapp.com');
  });
  it('snippet console JS parse được', () => {
    const c = parseFirebaseConfig(`const firebaseConfig = { apiKey: 'a', projectId: 'proj', appId: 'x' };`);
    expect(c?.projectId).toBe('proj');
  });
});

describe('CLD-03 splitChunks/joinChunks', () => {
  it('round-trip nguyên vẹn', () => {
    const json = JSON.stringify({ events: Array.from({ length: 500 }, (_, i) => ({ id: `e${i}`, title: 'Sự kiện âm lịch' })) });
    const parts = splitChunks(json, 1000);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => p.length <= 1000)).toBe(true);
    expect(joinChunks(parts)).toBe(json);
  });
  it('rỗng → mảng rỗng', () => {
    expect(splitChunks('')).toEqual([]);
  });
  it('không cắt giữa surrogate pair (emoji)', () => {
    const json = 'a'.repeat(CHUNK_SIZE - 1) + '😀'.repeat(4);
    const parts = splitChunks(json, CHUNK_SIZE);
    for (const p of parts) {
      for (let i = 0; i < p.length; i++) {
        const code = p.charCodeAt(i);
        if (code >= 0xd800 && code <= 0xdbff) {
          expect(i + 1).toBeLessThan(p.length); // low surrogate phải nằm cùng chunk
        }
      }
    }
    expect(joinChunks(parts)).toBe(json);
  });
});

describe('CLD-04 contentChecksumOf — dedupe', () => {
  const data = { events: [{ id: 'e1', title: 'Họp' }] };
  it('cùng data khác exportedAt → checksum GIỐNG nhau', async () => {
    const a = await contentChecksumOf({ schemaVersion: 1, data });
    const b = await contentChecksumOf({ schemaVersion: 1, data });
    expect(a).toBe(b);
  });
  it('đổi data → checksum khác', async () => {
    const a = await contentChecksumOf({ schemaVersion: 1, data });
    const b = await contentChecksumOf({ schemaVersion: 1, data: { events: [{ id: 'e1', title: 'Họp lý' }] } });
    expect(a).not.toBe(b);
  });
});

describe('CLD-05 shouldSkipAuto — auto backup ghi đè 1 bản (LOG #040)', () => {
  const cs = 'checksum-nội-dung';

  it('nội dung trùng + bản cuối là auto → BỎ QUA (không ghi)', () => {
    expect(shouldSkipAuto(cs, AUTO_BACKUP_ID, cs)).toBe(true);
  });

  it('nội dung trùng nhưng bản cuối là manual → KHÔNG bỏ qua (auto phải có bản riêng)', () => {
    expect(shouldSkipAuto(cs, 'abc123-x', cs)).toBe(false);
    expect(shouldSkipAuto(cs, null, cs)).toBe(false);
  });

  it('nội dung đổi → KHÔNG bỏ qua (ghi đè bản auto)', () => {
    expect(shouldSkipAuto(cs, AUTO_BACKUP_ID, 'checksum-mới')).toBe(false);
    expect(shouldSkipAuto(null, AUTO_BACKUP_ID, cs)).toBe(false);
  });
});

describe('CLD-06 auto-backup guard (node/window)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('scheduleCloudBackup an toàn khi không có window (node test)', () => {
    expect(() => scheduleCloudBackup()).not.toThrow();
  });

  it('runAutoBackup: chưa đăng nhập → không ném, không gọi Firestore', async () => {
    // db.settings có 'app' mặc định (cloudAutoBackup: true) nhưng getCloudAccount
    // không config Firebase → trả null → thoát sớm, không dynamic import SDK.
    await expect(runAutoBackup()).resolves.toBeUndefined();
  });

  it('runAutoBackup: cloudAutoBackup=false → không làm gì', async () => {
    await db.settings.update('app', { cloudAutoBackup: false });
    await expect(runAutoBackup()).resolves.toBeUndefined();
    await db.settings.update('app', { cloudAutoBackup: true });
  });
});

describe('CLD-07 metaAfterDelete (LOG #066 xoá backup cloud)', () => {
  const full = {
    lastBackupAt: '2026-12-17T10:00:00.000Z',
    lastChecksum: 'cs-123',
    lastId: 'auto',
    lastSizeBytes: 1234,
  };

  it('xoá đúng bản cuối (lastId) → clear dedupe để auto chạy lại', () => {
    expect(metaAfterDelete(full, 'auto')).toEqual({
      lastBackupAt: null,
      lastChecksum: null,
      lastId: null,
      lastSizeBytes: null,
    });
  });

  it('xoá bản khác bản cuối → meta giữ nguyên (checksum dedupe vẫn hợp lệ)', () => {
    const manual = { ...full, lastId: 'manual-1' };
    expect(metaAfterDelete(manual, 'other-id')).toBe(manual);
  });
});
