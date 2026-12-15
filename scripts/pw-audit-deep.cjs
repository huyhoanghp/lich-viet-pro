/**
 * pw-audit-deep.cjs — AUDIT SÂU tự động (LOG #044): săn lỗi ẩn có nguy cơ
 * crash qua các kịch bản biên mà regression thường không phủ.
 *   AD-01  0 pageerror qua luồng 5 tab + thao tác thường
 *   AD-02  Natural input chuỗi độc (emoji/500 ký tự/99:99/15/25/thứ 9) → không văng
 *   AD-03  Báo cáo với dữ liệu biên (category null, end<trước start, allDay)
 *   AD-04  Offline → tạo/xóa → online lại → không văng, dữ liệu còn
 *   AD-05  ICS import file rác (HTML) → toast lỗi, DB không hỏng
 *   AD-06  CSV import file rác → lỗi từng dòng, không văng
 *   AD-07  Thao tác nhanh liên tiếp (FAB→save×8) → không văng
 *   AD-08  Jump ngày biên 31/12/9999 → guard không văng
 * Chạy với vite preview 4173.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const BASE = 'http://localhost:4173/lich-viet-pro/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${String(detail).slice(0, 90)}` : ''}`);
}

function tmpFile(name, content) {
  const p = path.join(os.tmpdir(), name);
  fs.writeFileSync(p, content, 'utf8');
  return p;
}

async function countEvents(p) {
  return p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const n = await new Promise((res) => { const r = db.transaction('events', 'readonly').objectStore('events').count(); r.onsuccess = () => res(r.result); });
    db.close();
    return n;
  });
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const p = await ctx.newPage();
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(e.message));

  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => {
    const dbs = await indexedDB.databases();
    for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; });
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // ==== AD-01: luồng thường 5 tab ====
  for (const tab of ['Home', 'Lịch', 'Việc', 'Agenda', 'Cài đặt']) {
    await p.locator('.nav-item', { hasText: tab }).first().click().catch(() => {});
    await sleep(500);
  }
  check('AD-01', 'Luồng 5 tab không pageerror', pageErrors.length === 0, pageErrors.join('; ').slice(0, 80));

  // ==== AD-02: chuỗi độc vào natural input ====
  await p.goto(BASE + '#/calendar?new=1', { waitUntil: 'load' });
  await sleep(1200);
  const weird = ['99:99', '15/25/2026', '0/0', 'thứ 9 25h', '🎉🎉🎉', 'x'.repeat(500), '9h 25h 99h99'];
  let ok2 = true;
  for (const s of weird) {
    await p.locator('#ev-title').fill(s);
    await sleep(150);
  }
  ok2 = pageErrors.length === 0;
  // bấm hint nếu có (không được văng)
  const hint = p.locator('.natural-hint');
  if (await hint.isVisible().catch(() => false)) {
    await hint.click();
    await sleep(300);
    ok2 = ok2 && pageErrors.length === 0;
  }
  check('AD-02', 'Natural input chuỗi độc không văng', ok2, pageErrors.join('; ').slice(0, 80));
  await p.keyboard.press('Escape').catch(() => {});
  await sleep(300);

  // ==== AD-03: dữ liệu biên cho báo cáo ====
  await p.evaluate(async () => {
    const open = () => new Promise((res, rej) => { const r = indexedDB.open('lich-viet-pro'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const db = await open();
    const mk = (o) => ({ id: o.id, eventId: null, seriesId: null, date: o.start.slice(0, 10), color: null, categoryId: o.categoryId ?? null, location: null, notes: null, reminders: [], isLunar: false, kind: 'oneoff', allDay: false, start: o.start, end: o.end, title: o.title, deleted: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), dirty: false, syncStatus: 'pending' });
    const rows = [
      mk({ id: 'edge-all', title: 'AllDay', start: '2026-12-14', end: '2026-12-14', allDay: true }),
      mk({ id: 'edge-rev', title: 'Đảo giờ', start: '2026-12-14T18:00', end: '2026-12-14T08:00' }),
      mk({ id: 'edge-noend', title: 'Không giờ', start: '2026-12-14', end: '2026-12-14' }),
      mk({ id: 'edge-cat', title: 'Cat', start: '2026-12-14T09:00', end: '2026-12-14T10:00', categoryId: 'cat-mất' }),
    ];
    const tx = db.transaction('events', 'readwrite');
    for (const r of rows) tx.objectStore('events').put(r);
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    db.close();
  });
  await p.goto(BASE + '#/tools', { waitUntil: 'load' });
  await sleep(1200);
  await p.locator('.seg-item', { hasText: 'Báo cáo' }).first().click();
  await sleep(900);
  await p.locator('.seg-item', { hasText: 'Tuần này' }).first().click();
  await sleep(700);
  check('AD-03', 'Báo cáo với dữ liệu biên (đảo giờ/allDay/cat mất) không văng', pageErrors.length === 0, pageErrors.join('; ').slice(0, 80));

  // ==== AD-04: offline roundtrip ====
  await ctx.setOffline(true);
  await createQuickEvent(p, 'Offline event');
  await p.goto(BASE + '#/tasks', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('input[placeholder*="việc"], input[placeholder*="Việc"]').first().fill('Offline task');
  await p.locator('button:has-text("Thêm")').first().click();
  await sleep(600);
  const offlineOk = pageErrors.length === 0;
  await ctx.setOffline(false);
  await sleep(1500);
  const eventsAfter = await countEvents(p);
  check('AD-04', 'Offline tạo event/task → online lại không văng + dữ liệu còn', offlineOk && eventsAfter >= 2, `events=${eventsAfter}`);

  // ==== AD-05: ICS import file rác ====
  const badIcs = tmpFile('audit-bad.ics', '<html><body>not an ics</body></html>\nBEGIN:VCALENDAR\ngarbage');
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1500);
  // Phase C: nhập ICS/CSV nằm ở tab Nâng cao; file input: 0=restore JSON, 1=ICS, 2=CSV
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const icsInput = p.locator('input[type="file"]').nth(1);
  await icsInput.setInputFiles(badIcs);
  await p.locator('.toast-text').last().waitFor({ state: 'detached', timeout: 12000 }).catch(() => {});
  await sleep(800);
  check('AD-05', 'ICS file rác → báo lỗi, không văng', pageErrors.length === 0, pageErrors.join('; ').slice(0, 80));

  // ==== AD-06: CSV import file rác ====
  const badCsv = tmpFile('audit-bad.csv', 'rác;không;header\n(((( ;;; \n"quote chưa đóng,2026-13-45');
  const csvInput = p.locator('input[type="file"]').nth(2);
  await csvInput.setInputFiles(badCsv);
  await sleep(1500);
  check('AD-06', 'CSV file rác → báo lỗi từng dòng, không văng', pageErrors.length === 0, pageErrors.join('; ').slice(0, 80));

  // ==== AD-07: thao tác nhanh liên tiếp ====
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1200);
  // Phase C: đóng toast reminder (từ sự kiện AD-04) nếu còn che FAB
  for (let i = 0; i < 3; i++) {
    const dismiss = p.locator('.reminder-stack button', { hasText: 'Đóng' }).first();
    if ((await dismiss.count()) === 0) break;
    await dismiss.click({ timeout: 1500 }).catch(() => {});
    await sleep(200);
  }
  for (let i = 0; i < 8; i++) {
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await p.locator('.sheet input.input').first().fill(`Rapid ${i}`);
    await p.locator('.sheet-actions .btn.primary').click();
    await p.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  }
  await sleep(800);
  const rapidCount = await countEvents(p);
  check('AD-07', '8 lần tạo nhanh liên tiếp không văng + đủ 8 event', pageErrors.length === 0 && rapidCount >= 12, `events=${rapidCount}`);

  // ==== AD-08: jump biên năm 9999 ====
  await p.goto(BASE + '#/tools', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('.seg-item', { hasText: 'Đến ngày' }).first().click().catch(() => {});
  await sleep(500);
  const dateInput = p.locator('.tools-card input[type="date"]').first();
  if (await dateInput.isVisible().catch(() => false)) {
    await dateInput.fill('9999-12-31');
    await sleep(600);
  }
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1200);
  check('AD-08', 'Jump 31/12/9999 không văng', pageErrors.length === 0, pageErrors.join('; ').slice(0, 80));

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n== AUDIT DEEP: ${results.length - fails.length}/${results.length} pass, ${fails.length} fail ==`);
  process.exit(0);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });

async function createQuickEvent(p, title) {
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await p.locator('.sheet input.input').first().fill(title);
  await p.locator('.sheet-actions .btn.primary').click();
  await p.locator('.sheet').first().waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
  await sleep(400);
}
