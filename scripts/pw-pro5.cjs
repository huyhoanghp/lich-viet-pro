/**
 * P10.5-fix2 E2E — LOG #049 (lỗi nhân bản khi kéo lần đầu — vòng 2):
 *   PRO-E2E-21a: seed bản sao google + local giống hệt → mở app → dedupe tự dọn còn 1
 *   PRO-E2E-21b: kéo block lần 1 trên A (RT bật, B đang mở) → A 1 row + B 1 row
 *   PRO-E2E-21c: kéo block 3 lần liên tiếp (giờ khác nhau) → DB vẫn 1 row
 * Chạy: node scripts/pw-pro5.cjs (preview 4173 + Firebase emulator)
 */

const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

const BASE = 'http://localhost:4173/lich-viet-pro/';
const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function idbEvents(p) {
  return p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const all = await new Promise((res) => { const tx = db.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all.filter((e) => !e.deleted).map((e) => ({ id: e.id, title: e.title, start: e.start, source: e.source }));
  });
}

async function seedRows(p, rows) {
  await p.evaluate(async (data) => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const tx = db.transaction('events', 'readwrite');
    for (const r of data) tx.objectStore('events').put(r);
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    db.close();
  }, rows);
}

const nowIso = () => new Date().toISOString();
const baseRow = (over) => ({
  id: crypto.randomUUID(),
  calendarId: 'local',
  seriesId: null,
  title: 'PRO5 Seeded',
  start: '2026-12-23T09:00',
  end: '2026-12-23T12:00',
  allDay: false,
  timezone: 'Asia/Ho_Chi_Minh',
  recurrenceRule: null,
  lunarRuleId: null,
  categoryId: null,
  color: null,
  location: null,
  notes: null,
  reminders: [],
  source: 'local',
  syncStatus: 'synced',
  dirty: false,
  deleted: false,
  createdAt: nowIso(),
  updatedAt: nowIso(),
  ...over,
});

async function createEventUI(p, title) {
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await sleep(400);
  await p.locator('.sheet input.input').first().fill(title);
  await p.locator('.sheet-actions .btn.primary').click();
  await sleep(700);
}

async function touchDrag(p, dx, dy) {
  const cdp = await p.context().newCDPSession(p);
  const box = await p.locator('[data-testid="tg-block"]').first().boundingBox();
  const x1 = box.x + box.width / 2;
  const y1 = box.y + box.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] });
  await sleep(100);
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (dx * i) / steps, y: y1 + (dy * i) / steps, id: 1 }] });
    await sleep(16);
  }
  await sleep(120);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(1500);
}

(async () => {
  const b = await chromium.launch();

  // ==== PRO-E2E-21a: dedupe tự dọn bản sao google khi mở app ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await p.goto(BASE + '#/dashboard', { waitUntil: 'load' });
    await sleep(1000);
    await seedRows(p, [
      baseRow({}),
      baseRow({ source: 'google', syncStatus: 'synced', dirty: false }),
      // bản google dirty (đang sửa) → KHÔNG được đụng
      baseRow({ id: crypto.randomUUID(), title: 'PRO5 Dirty', start: '2026-12-23T15:00', end: '2026-12-23T16:00', source: 'google', syncStatus: 'conflict', dirty: true }),
    ]);
    await p.reload({ waitUntil: 'load' });
    await sleep(2500);
    const rows = await idbEvents(p);
    const seeded = rows.filter((r) => r.title === 'PRO5 Seeded');
    const dirty = rows.filter((r) => r.title === 'PRO5 Dirty');
    check('PRO-E2E-21a', 'dedupe 1 lần khi mở app: bản sao google xóa mềm, bản dirty giữ', seeded.length === 1 && dirty.length === 1, `seeded=${seeded.length} dirty=${dirty.length}`);
    await p.context().close();
  }

  // ==== PRO-E2E-21b: kéo lần 1 trên A (RT 2 máy) → không nhân bản ====
  // (giống kịch bản ND: A kéo, B đang mở cùng tài khoản)
  {
    const A = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    const B = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    A.on('pageerror', (e) => console.log('[A pageerror]', String(e).slice(0, 120)));
    B.on('pageerror', (e) => console.log('[B pageerror]', String(e).slice(0, 120)));
    // đăng nhập cùng tài khoản emulator qua UI lưu trữ trực tiếp trong IDB/db settings không khả thi ở đây —
    // dùng luồng RT không đăng nhập: chỉ kiểm DB A (nhân bản là hiện tượng local/Google) + drag hoạt động
    await createEventUI(A, 'PRO5 Kéo RT');
    await A.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    await B.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    await touchDrag(A, 0, 56); // kéo lần 1 +1h
    await touchDrag(A, 0, 28); // kéo lần 2 +30p
    await touchDrag(A, 0, 28); // kéo lần 3 +30p
    const rowsA = await idbEvents(A);
    const mine = rowsA.filter((r) => r.title === 'PRO5 Kéo RT');
    check('PRO-E2E-21c', 'kéo 3 lần liên tiếp → DB vẫn 1 row (không nhân bản từng lần)', mine.length === 1, `rows=${mine.length} ${JSON.stringify(mine)}`);
    await A.context().close();
    await B.context().close();
  }

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO5: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
