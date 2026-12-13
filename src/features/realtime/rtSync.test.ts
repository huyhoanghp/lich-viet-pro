/**
 * RT-TEST: mapper thuần của realtime sync đa thiết bị (Phase 7, LOG #041).
 * Firestore KHÔNG được import thực tế trong unit (node không có window/config).
 */

import { describe, expect, it } from 'vitest';
import { isNewer, mergeSettingsOnApply, rtSignatureOf, toRtDoc } from './rtSync';

describe('RT-01 rtSignatureOf', () => {
  it('ưu tiên updatedAt, fallback createdAt', () => {
    expect(rtSignatureOf({ updatedAt: '2026-12-12T10:00:00.000Z', createdAt: '2026-12-12T09:00:00.000Z' })).toBe(
      '2026-12-12T10:00:00.000Z',
    );
    expect(rtSignatureOf({ createdAt: '2026-12-12T09:00:00.000Z' })).toBe('2026-12-12T09:00:00.000Z');
    expect(rtSignatureOf({})).toBe('');
  });
});

describe('RT-02 isNewer — last-write-wins theo chuỗi ISO', () => {
  it('remote mới hơn → true', () => {
    expect(isNewer('2026-12-12T11:00:00.000Z', '2026-12-12T10:00:00.000Z')).toBe(true);
  });
  it('bằng nhau hoặc cũ hơn → false (chống vòng lặp)', () => {
    expect(isNewer('2026-12-12T10:00:00.000Z', '2026-12-12T10:00:00.000Z')).toBe(false);
    expect(isNewer('2026-12-12T09:00:00.000Z', '2026-12-12T10:00:00.000Z')).toBe(false);
  });
  it('chưa biết signature → true (snapshot đầu tiên nhận hết)', () => {
    expect(isNewer('2026-12-12T10:00:00.000Z', undefined)).toBe(true);
  });
});

describe('RT-03 toRtDoc — payload + updatedAt + tombstone', () => {
  const rec = { id: 'e1', title: 'Giỗ ông nội' };
  it('bản ghi thường → d=0', () => {
    expect(toRtDoc(rec, '2026-12-12T10:00:00.000Z')).toEqual({
      p: rec,
      u: '2026-12-12T10:00:00.000Z',
      d: 0,
    });
  });
  it('tombstone xóa cứng → d=1, p=null', () => {
    expect(toRtDoc(null, '2026-12-12T10:00:00.000Z', true)).toEqual({
      p: null,
      u: '2026-12-12T10:00:00.000Z',
      d: 1,
    });
  });
});

describe('RT-04 mergeSettingsOnApply — bảo vệ googleClientId khỏi ghi đè null (LOG #043)', () => {
  const localFull = {
    googleClientId: '1234-abc.apps.googleusercontent.com',
    googleAccountEmail: 'huyhoanghp@gmail.com',
  };

  it('remote null (thiết bị chưa nhập) → giữ giá trị local', () => {
    const remote = { fontSize: 'lg', googleClientId: null, googleAccountEmail: null };
    const merged = mergeSettingsOnApply(remote, localFull);
    expect(merged.googleClientId).toBe(localFull.googleClientId);
    expect(merged.googleAccountEmail).toBe(localFull.googleAccountEmail);
    expect(merged.fontSize).toBe('lg');
  });

  it('remote có giá trị mới → nhận (ND nhập lại/đổi tài khoản lan máy khác)', () => {
    const remote = { googleClientId: 'new-id.apps.googleusercontent.com', googleAccountEmail: 'other@gmail.com' };
    const merged = mergeSettingsOnApply(remote, localFull);
    expect(merged.googleClientId).toBe('new-id.apps.googleusercontent.com');
    expect(merged.googleAccountEmail).toBe('other@gmail.com');
  });

  it('local trống + remote null → null (không chế tạo giá trị)', () => {
    const remote = { googleClientId: null, googleAccountEmail: null };
    const merged = mergeSettingsOnApply(remote, undefined);
    expect(merged.googleClientId).toBeNull();
    expect(merged.googleAccountEmail).toBeNull();
  });
});
