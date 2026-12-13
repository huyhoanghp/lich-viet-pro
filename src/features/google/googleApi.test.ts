import { afterEach, describe, expect, it } from 'vitest';
import { GoogleApiError, listCalendars, resetApiTransport, setApiTransport } from './googleApi';

function jsonRes(status: number, bodyText: string): Response {
  return new Response(bodyText, { status, headers: { 'Content-Type': 'text/html' } });
}

describe('AUDIT A-1 googleApi.call — body không phải JSON (LOG #044)', () => {
  afterEach(() => resetApiTransport());

  it('AUD-01: 200 body HTML/proxy → GoogleApiError rõ ràng, KHÔNG throw SyntaxError', async () => {
    setApiTransport(async () => jsonRes(200, '<html>captive portal</html>'));
    await expect(listCalendars('tok')).rejects.toMatchObject({
      name: 'GoogleApiError',
      status: 200,
      message: 'Phản hồi Google không đúng định dạng JSON',
    });
  });

  it('AUD-02: 200 body rỗng/whitespace → không throw, caller nhận mảng rỗng', async () => {
    setApiTransport(async () => jsonRes(200, '   '));
    await expect(listCalendars('tok')).resolves.toEqual([]);
  });

  it('AUD-03: lỗi GoogleApiError giữ nguyên class cho các đường sync bắt status', async () => {
    setApiTransport(async () => jsonRes(403, '{"error":{"message":"disabled"}}'));
    let caught: unknown = null;
    try {
      await listCalendars('tok');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(GoogleApiError);
    expect((caught as GoogleApiError).status).toBe(403);
  });
});
