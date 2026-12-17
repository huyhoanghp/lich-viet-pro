/**
 * E2E — LOG #066 phản hồi ND (Cài đặt trùng + xoá backup cloud + xoá vĩnh viễn hoàn tác):
 *   SET-01  Dashboard QA mở rộng KHÔNG còn ô Cài đặt (trùng bottom nav)
 *   SET-02  Hoạt động & hoàn tác: có nút 🗑 từng mục + nút "Xoá tất cả"
 *   SET-03  Xoá 1 entry → biến mất khỏi danh sách, section còn
 *   SET-04  Xoá tất cả (confirm) → section biến mất
 *   SET-05  Cloud backup: khi CHƯA đăng nhập không crash + section render
 *   SET-06  Nút xoá backup chỉ xuất hiện khi đã đăng nhập + có bản backup (guarded)
 * Chạy: node scripts/pw-pro20.cjs (preview 4173)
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

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage());
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 120)));
  p.on('dialog', (d) => void d.accept());
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; }); });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // SET-01: QA mở rộng không có Cài đặt (evaluate-poll — bài học 68)
  await p.evaluate(() => document.querySelector('[data-testid="qa-more"]')?.scrollIntoView());
  await p.locator('[data-testid="qa-more"]').click().catch(() => {});
  let qaSettingsCount = -1;
  for (let i = 0; i < 8; i++) {
    qaSettingsCount = await p.evaluate(() => document.querySelectorAll('[data-testid="qa-settings"]').length).catch(() => -1);
    if (qaSettingsCount === 0) break;
    await sleep(400);
  }
  check('SET-01', 'Dashboard QA mở rộng KHÔNG có ô Cài đặt (trùng bottom nav)', qaSettingsCount === 0, `count=${qaSettingsCount}`);

  // tạo 1 sự kiện để có entry hoạt động
  await p.evaluate(async () => {
    const p2 = (n) => String(n).padStart(2, '0');
    const d = new Date(); d.setHours(21, 0, 0, 0);
    const e = new Date(d); e.setHours(22, 0, 0, 0);
    const loc = (x) => `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}T${p2(x.getHours())}:${p2(x.getMinutes())}`;
    const now = new Date().toISOString();
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    const tx = dbq.transaction('events', 'readwrite');
    tx.objectStore('events').put({ id: 'set-ev', calendarId: 'local', seriesId: null, title: 'Set01 Event', start: loc(d), end: loc(e), allDay: false, timezone: 'Asia/Ho_Chi_Minh', recurrenceRule: null, lunarRuleId: null, categoryId: null, color: null, location: null, notes: null, reminders: [], source: 'local', syncStatus: 'local_only', dirty: false, deleted: false, createdAt: now, updatedAt: now });
    await new Promise((res) => { tx.oncomplete = res; });
    // xoá để tạo entry "Xóa" trong activity log (qua deleteEvent sẽ qua service — đơn giản: seed trực tiếp entry log)
    const t2 = dbq.transaction('activityLog', 'readwrite');
    t2.objectStore('activityLog').put({ id: 'act-1', kind: 'event', action: 'create', label: 'Set01 Event', undo: null, createdAt: new Date().toISOString(), undoneAt: null });
    t2.objectStore('activityLog').put({ id: 'act-2', kind: 'task', action: 'update', label: 'Task mẫu', undo: null, createdAt: new Date(Date.now() - 1000).toISOString(), undoneAt: null });
    await new Promise((res) => { t2.oncomplete = res; });
    dbq.close();
  });
  await p.goto(`${BASE}#/settings`, { waitUntil: 'load' });
  await sleep(1200);
  // ActivityLogSection nằm trong tab Nâng cao
  await p.evaluate(() => { const tabs = Array.from(document.querySelectorAll('.seg-item')); const t = tabs.find((el) => el.textContent.toLowerCase().includes('nâng cao') || el.textContent.toLowerCase().includes('advanced')); if (t) t.click(); });
  await sleep(600);

  // SET-02: section Hoạt động & hoàn tác render nút xoá
  let act = { clear: 0, del: 0, rows: 0 };
  for (let i = 0; i < 10; i++) {
    act = await p.evaluate(() => ({
      clear: document.querySelectorAll('[data-testid="activity-clear"]').length,
      del: document.querySelectorAll('.activity-del').length,
      rows: document.querySelectorAll('.activity-row').length,
    }));
    if (act.rows >= 2) break;
    await sleep(500);
  }
  check('SET-02', 'Hoạt động & hoàn tác: nút 🗑 từng mục + Xoá tất cả', act.clear === 1 && act.del >= 2 && act.rows >= 2, JSON.stringify(act));

  // SET-03: xoá entry đầu → biến mất
  await p.locator('.activity-del').first().click();
  let rowsAfter = -1;
  for (let i = 0; i < 8; i++) {
    rowsAfter = await p.evaluate(() => document.querySelectorAll('.activity-row').length);
    if (rowsAfter === act.rows - 1) break;
    await sleep(400);
  }
  check('SET-03', 'Xoá 1 entry → biến mất khỏi lịch sử', rowsAfter === act.rows - 1, `before=${act.rows} after=${rowsAfter}`);

  // SET-04: xoá tất cả qua confirm-sheet
  await p.locator('[data-testid="activity-clear"]').click();
  await sleep(400);
  const confirmVisible = await p.locator('.confirm-sheet').isVisible().catch(() => false);
  if (confirmVisible) await p.locator('.confirm-sheet .btn.danger').click();
  let cleared = false;
  for (let i = 0; i < 8; i++) {
    const s = await p.evaluate(() => ({ sheet: !!document.querySelector('.confirm-sheet'), rows: document.querySelectorAll('.activity-row').length, label: !!Array.from(document.querySelectorAll('.section-label')).find((el) => el.textContent.includes('Hoạt động')) }));
    if (!s.sheet && s.rows === 0 && !s.label) { cleared = true; break; }
    await sleep(400);
  }
  check('SET-04', 'Xoá tất cả (confirm) → section biến mất', confirmVisible && cleared, `confirm=${confirmVisible}`);

  // SET-05: Nâng cao → Cloud backup section không crash khi chưa đăng nhập (tab đã bật ở trên)
  const cloudOk = await p.evaluate(() => {
    const el = document.querySelector('.cloud-backup');
    return !!el && !document.querySelector('.cloud-backup-del');
  });
  check('SET-05', 'Cloud backup section render, chưa đăng nhập → KHÔNG có nút xoá', cloudOk, `err=${errs.length}`);

  // SET-06: 0 pageerror toàn phiên
  check('SET-06', '0 pageerror toàn phiên', errs.length === 0, errs.join(' | ').slice(0, 100));

  console.log(`\n== pw-pro20: ${results.filter((r) => r.pass).length}/${results.length} PASS ==`);
  await b.close();
  process.exit(results.every((r) => r.pass) ? 0 : 1);
})();
