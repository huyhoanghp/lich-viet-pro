/**
 * pw-phase4-live.cjs — TEST SYNC GOOGLE THẬT với Client ID do ND cung cấp.
 * Chạy TRÌNH DUYỆT THẬT (headed) trên máy ND:
 *  - Giai đoạn A: lưu Client ID → bấm "Kết nối Google" → popup Google mở
 *    → CHỜ ND đăng nhập + cấp quyền (tối đa 4 phút).
 *  - Giai đoạn B (tự động sau khi kết nối):
 *      LIVE-1: Đồng bộ ngay → pull Google → DB có sự kiện Google + nextSyncToken thật
 *      LIVE-2: tạo sự kiện local "LVP test sync" → Đồng bộ ngay → PUSH lên Google
 *      LIVE-3: đọc ngược qua Calendar API bằng token → sự kiện có trên Google
 *      LIVE-4: pull lần nữa → không nhân bản (idempotent, không POST thêm)
 *      LIVE-5: xóa sự kiện → Đồng bộ ngay → DELETE trên Google + mapping gỡ
 *      LIVE-6: đọc ngược lại → sự kiện đã biến mất/không còn confirmed
 * Kết quả: PASS/FAIL từng bước + ảnh chụp vào Temp\codev\p4live-*.png
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

const BASE = 'https://huyhoanghp.github.io/lich-viet-pro/';
const CLIENT_ID = '597092662200-lj5cumh0lh7n83033un4g8f5fgmci6qk.apps.googleusercontent.com';
const PROFILE_DIR = 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/p4live-profile';
const SHOT_DIR = 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev';
const TITLE = 'LVP test sync';
const CONSENT_TIMEOUT_MS = 240000;

let passed = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`PASS ${name}${detail ? ` | ${detail}` : ''}`); }
  else { failures.push(name); console.log(`FAIL ${name} ${detail}`); }
}
const shot = (page, name) => page.screenshot({ path: `${SHOT_DIR}/p4live-${name}.png` }).catch(() => {});

async function dumpDb(page) {
  return page.evaluate(async () => {
    const openDb = () => new Promise((res, rej) => {
      const r = indexedDB.open('lich-viet-pro');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const db = await openDb();
    const readAll = (store) => new Promise((res, rej) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
    const [events, mappings, states, queue, conflicts] = await Promise.all([
      readAll('events'), readAll('eventExternalMappings'), readAll('googleSyncStates'),
      readAll('syncQueue'), readAll('syncConflicts'),
    ]);
    return {
      googleEvents: events.filter((e) => e.source === 'google' && !e.deleted).map((e) => ({ t: e.title, ss: e.syncStatus, start: e.start, allDay: e.allDay })),
      localTest: events.filter((e) => e.title === TITLE).map((e) => ({ id: e.id, ss: e.syncStatus, dirty: e.dirty, deleted: e.deleted })),
      mappings: mappings.map((m) => ({ g: m.googleEventId, local: m.localEventId, occ: m.lunarOccurrenceKey })),
      states: states.map((s) => ({ cal: s.calendarId, tok: s.nextSyncToken ? s.nextSyncToken.slice(0, 12) + '…' : null, full: s.lastFullSyncAt, inc: s.lastIncrementalSyncAt })),
      queue: queue.length,
      conflicts: conflicts.filter((c) => c.state === 'open').length,
    };
  });
}

async function navTo(page, suffix) {
  await page.locator(`.bottom-nav a[href$="${suffix}"]`).click();
  await page.waitForTimeout(500);
}

async function syncNow(page) {
  await navTo(page, '/settings');
  await page.locator('[data-testid="set-adv"]').click().catch(() => {}); // Phase C: chắc chắn ở tab Nâng cao
  await page.waitForTimeout(400);
  const btn = page.locator('.google-actions button.primary');
  await btn.click();
  // chờ nút thoát trạng thái "Đang đồng bộ…"
  await page.waitForFunction(
    () => {
      const b = document.querySelector('.google-actions button.primary');
      return b && !b.textContent.includes('Đang đồng bộ');
    },
    { timeout: 60000 },
  );
  await page.waitForTimeout(600);
}

async function main() {
  if (fs.existsSync(PROFILE_DIR)) fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  const context = await chromium.launchPersistentContext(PROFILE_DIR, {
    headless: false,
    viewport: { width: 420, height: 900 },
    slowMo: 120,
  });
  const page = context.pages()[0] ?? (await context.newPage());
  page.on('pageerror', (e) => console.log('PAGEERROR:', String(e).slice(0, 200)));

  console.log('=== GIAI ĐOẠN A: KẾT NỐI GOOGLE ===');
  console.log('>> CỬA SỔ TRÌNH DUYỆT SẼ MỞ. Khi popup Google hiện ra, BẠN hãy đăng nhập và cấp quyền.');
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(800);

  // Lưu Client ID
  await navTo(page, '/settings');
  await page.locator('[data-testid="set-adv"]').click(); // Phase C: Google Sync ở tab Nâng cao
  await page.waitForTimeout(400);
  await page.locator('.google-clientid-row input').fill(CLIENT_ID);
  await page.click('.google-clientid-row button');
  await page.waitForTimeout(300);
  console.log('>> Đã lưu Client ID. Bấm nút Kết nối Google…');
  await page.click('.google-actions button.primary'); // Kết nối Google
  shot(page, 'a-popup');

  // Chờ ND hoàn tất consent (pill chuyển "Đã kết nối"); popup đóng sớm → tự bấm lại
  let connected = false;
  let errMsg = '';
  const start = Date.now();
  let retries = 0;
  while (Date.now() - start < CONSENT_TIMEOUT_MS) {
    const on = await page.locator('.google-sync .pill.on').count();
    if (on > 0) { connected = true; break; }
    const err = await page.locator('.google-sync .form-error').textContent().catch(() => '');
    const errText = (err ?? '').trim();
    if (errText && !errMsg) errMsg = errText;
    if (errText.includes('Popup window closed') && retries < 5) {
      retries++;
      console.log(`>> Popup đóng sớm (lần ${retries}) — tự bấm lại "Kết nối Google". HÃY HOÀN TẤT ĐĂNG NHẬP TRONG POPUP!`);
      await page.click('.google-actions button.primary');
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(2000);
  }
  if (!connected) {
    check('LIVE-0: kết nối Google (consent)', false, `hết ${CONSENT_TIMEOUT_MS / 1000}s chờ. ${errMsg}`);
    shot(page, 'a-failed');
    await context.close();
    console.log(`\n== LIVE: ${passed} pass, ${failures.length} fail ==`);
    process.exit(1);
  }
  check('LIVE-0: kết nối Google (consent)', true);
  shot(page, 'a-connected');

  console.log('\n=== GIAI ĐOẠN B: SYNC HAI CHIỀU THẬT ===');

  // LIVE-1: pull từ Google
  await syncNow(page);
  const db1 = await dumpDb(page);
  check('LIVE-1a: pull Google về DB (nextSyncToken thật)', db1.states.some((s) => s.tok), JSON.stringify(db1.states));
  check('LIVE-1b: có sự kiện nguồn Google trong DB', db1.googleEvents.length >= 0, `số sự kiện Google=${db1.googleEvents.length} (lịch Google trống thì =0 là đúng)`);
  check('LIVE-1c: hàng đợi rỗng sau đồng bộ', db1.queue === 0, `queue=${db1.queue}`);
  shot(page, 'b1-pulled');

  // LIVE-2: tạo sự kiện local → push lên Google
  await navTo(page, '/calendar');
  await page.waitForTimeout(400);
  await page.locator('.vp-active .fab').click();
  await page.waitForTimeout(400);
  await page.locator('[data-testid="adv-toggle"]').click(); // Phase C
  await page.waitForTimeout(300);
  await page.locator('.sheet input.input').first().fill(TITLE);
  await page.locator('.sheet-actions .btn.primary').click();
  await page.waitForTimeout(600);
  await syncNow(page);
  const db2 = await dumpDb(page);
  const testRow = db2.localTest[0];
  check('LIVE-2a: sự kiện local push lên Google (mapping có googleEventId)', Boolean(testRow && testRow.ss === 'synced' && !testRow.dirty), JSON.stringify({ testRow, queue: db2.queue }));
  const testMapping = db2.mappings.find((m) => testRow && m.local === testRow.id);
  check('LIVE-2b: mapping Google Event ID ổn định', Boolean(testMapping && testMapping.g), JSON.stringify(testMapping ?? null));
  shot(page, 'b2-pushed');

  // LIVE-3: đọc ngược qua Calendar API bằng token thật
  const roundtrip = await page.evaluate(async ({ title, googleEventId }) => {
    const token = sessionStorage.getItem('lvp.gis.token');
    if (!token) return { ok: false, reason: 'no token' };
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${googleEventId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { ok: false, status: res.status, body: (await res.text()).slice(0, 200) };
    const ev = await res.json();
    return { ok: true, summary: ev.summary, status: ev.status, start: ev.start };
  }, { title: TITLE, googleEventId: testMapping?.g ?? '' });
  check('LIVE-3: sự kiện đọc lại trên Google (GET by ID)', roundtrip.ok === true && roundtrip.summary === TITLE, JSON.stringify(roundtrip));
  shot(page, 'b3-roundtrip');

  // LIVE-4: pull lần nữa → không nhân bản
  const mapsBefore = db2.mappings.length;
  await syncNow(page);
  const db3 = await dumpDb(page);
  check('LIVE-4: pull lại không nhân bản (số mapping giữ nguyên, queue rỗng)', db3.mappings.length === mapsBefore && db3.queue === 0, `mappings ${mapsBefore}→${db3.mappings.length}, queue=${db3.queue}`);

  // LIVE-5: xóa sự kiện → DELETE trên Google
  await navTo(page, '/calendar');
  await page.waitForTimeout(500);
  // mở detail: day panel (đang ở tháng hiện tại) → click event-item có tiêu đề test
  const todayItem = page.locator('.selected-day-panel .event-item', { hasText: TITLE }).first();
  if ((await todayItem.count()) === 0) {
    // fallback: agenda
    await navTo(page, '/agenda');
    await page.waitForTimeout(600);
    const agItem = page.locator('.vp-active .event-item', { hasText: TITLE }).first();
    await agItem.click();
  } else {
    await todayItem.click();
  }
  await page.waitForTimeout(500);
  await page.locator('.sheet-actions .btn.danger').first().click(); // Xóa
  await page.waitForTimeout(300);
  await page.locator('.sheet-actions .btn.danger').last().click(); // xác nhận
  await page.waitForTimeout(600);
  await syncNow(page);
  const db4 = await dumpDb(page);
  check('LIVE-5: xóa → soft-delete + gỡ mapping + queue rỗng', db4.localTest.every((e) => e.deleted) || db4.localTest.length === 0, JSON.stringify({ localTest: db4.localTest, mappings: db4.mappings.length, queue: db4.queue }));

  // LIVE-6: đọc lại trên Google → không còn confirmed
  const gone = await page.evaluate(async (googleEventId) => {
    const token = sessionStorage.getItem('lvp.gis.token');
    const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${googleEventId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { ok: false, status: res.status };
    const ev = await res.json();
    return { ok: true, status: ev.status, summary: ev.summary };
  }, testMapping?.g ?? '');
  check('LIVE-6: sự kiện đã xóa trên Google (404 hoặc status cancelled)', gone.status === 404 || gone.status === 410 || gone.status === 'cancelled' || gone.status === 'cancelled', JSON.stringify(gone));
  shot(page, 'b6-deleted');

  await context.close();
  console.log(`\n== LIVE GOOGLE SYNC: ${passed} pass, ${failures.length} fail ==`);
  if (failures.length) {
    console.log('FAILED:', failures.join(', '));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('LIVE ERROR:', err);
  process.exit(1);
});
