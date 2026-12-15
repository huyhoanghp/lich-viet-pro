/**
 * E2E — LOG #056 Phase C (UI Foundation):
 *   DASH-01  Dashboard 8 khối hiển thị đúng (overview/timeline/tasks/quick/productivity + search/focus entry)
 *   DASH-02  FAB menu → tạo nhanh sự kiện → hero "Sự kiện tiếp theo" hiện
 *   DASH-03  Cài đặt ▸ Trang chủ: tắt/bật khối "Tổng quan hôm nay" → dashboard ẩn/hiện
 *   FAB-01   FAB menu 4 loại: task → /tasks, note → /notebook, doc → /docs (coming soon)
 *   EVT-ADV  Editor tạo mới thu gọn phần nâng cao; sửa thì mở sẵn
 *   SET-01   Settings 2 tab Cơ bản/Nâng cao — phân vùng đúng
 *   SYNC-01  #/sync — Trung tâm đồng bộ hiển thị trạng thái 3 dịch vụ
 *   SOON-01  #/notebook + #/docs trang coming soon trung thực
 * Chạy: node scripts/pw-pro11.cjs  (cần preview 4173)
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
  const p = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 120)));

  // dọn IDB để deterministic
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => {
    const dbs = await indexedDB.databases();
    for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; });
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // tạo 1 việc (khối E Priority Tasks chỉ render khi có việc)
  await p.goto(BASE + '#/tasks', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('.task-compose input.input[placeholder]').first().fill('PRO11 Việc ưu tiên');
  await p.locator('.task-compose .btn.primary').click();
  await sleep(600);
  const taskDb = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const all = await new Promise((res) => { const tx = db.transaction('tasks', 'readonly'); const r = tx.objectStore('tasks').getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all.length;
  });
  console.log(`[probe] tasks in db after compose: ${taskDb}`);
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await sleep(1200);

  // ==== DASH-01: 8 khối hiển thị ====
  const ids = ['dash-overview', 'dash-timeline', 'dash-tasks', 'dash-quick', 'dash-productivity', 'focus-entry', 'search-entry'];
  let found = 0;
  for (const id of ids) if ((await p.locator(`[data-testid="${id}"]`).count()) >= 1) found++;
  check('DASH-01', 'Dashboard: 7 khối/entry Phase C hiển thị', found === ids.length, `found=${found}/${ids.length}`);

    // ==== DASH-02: FAB menu → tạo sự kiện (+30') → hero next-event ====
  // B-5 lặp #4/#5: giờ chạy bất kỳ — fill CẢ start lẫn end; +90' qua nửa đêm thì dùng slot
  // 23:30–23:59 HÔM NAY (hero hiện cả "Đang diễn ra", panel hôm nay vẫn có event cho EVT-ADV-03).
  const nowD = new Date();
  let startH = new Date(nowD.getTime() + 90 * 60 * 1000);
  let forceLate = false;
  if (startH.getDate() !== nowD.getDate() || startH.getMonth() !== nowD.getMonth()) {
    startH = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate(), 23, 30);
    forceLate = true;
  }
  const endH = forceLate
    ? new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate(), 23, 59)
    : new Date(startH.getTime() + 30 * 60 * 1000);
  const snap = (d) => `${`${d.getHours()}`.padStart(2, '0')}:${d.getMinutes() < 30 ? '00' : '30'}`;
  const hhmm = snap(startH);
  const hhmmEnd = forceLate ? '23:59' : snap(endH);
  await p.locator('.vp-active .fab').click();
  await sleep(400);
  await p.locator('[data-testid="fab-event"]').click();
  await sleep(600);
  await p.locator('.sheet input.input').first().fill('PRO11 Kế tiếp');
  // mở phần nâng cao để chỉnh giờ (giờ nằm trong adv-body)
  await p.locator('[data-testid="adv-toggle"]').click();
  await sleep(300);
  await p.locator('.sheet input[type="time"]').first().fill(hhmm);
  await p.locator('.sheet input[type="time"]').nth(1).fill(hhmmEnd);
  await p.locator('.sheet-actions .btn.primary').click();
  await sleep(900);
  const nextVisible = await p.locator('[data-testid="next-event"]').isVisible().catch(() => false);
  const nextTxt = nextVisible ? await p.locator('[data-testid="next-event"]').innerText() : '';
  check('DASH-02', `Hero "tiếp theo" hiện sự kiện vừa tạo (${hhmm})`, nextVisible && nextTxt.includes('PRO11 Kế tiếp'), nextTxt.split('\n')[0] ?? 'none');

  // ==== FAB-01: menu 4 loại + điều hướng ====
  await p.locator('.vp-active .fab').click();
  await sleep(400);
  const menuItems = await p.locator('.fab-item').count();
  check('FAB-01a', 'FAB menu mở với 4 mục', menuItems === 4, `items=${menuItems}`);
  await p.locator('[data-testid="fab-task"]').click();
  await sleep(700);
  check('FAB-01b', 'Chọn Việc → /tasks', p.url().includes('#/tasks'), p.url());
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('.vp-active .fab').click();
  await sleep(400);
  await p.locator('[data-testid="fab-note"]').click();
  await sleep(700);
  const nbTxt = await p.locator('.page, .vp-page').first().innerText();
  check('FAB-01c', 'Chọn Ghi chú → /notebook (trang thật từ Phase D)', p.url().includes('#/notebook') && nbTxt.includes('Sổ ghi chép'), p.url());
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('.vp-active .fab').click();
  await sleep(400);
  await p.locator('[data-testid="fab-doc"]').click();
  await sleep(700);
  const docTxt = await p.locator('.page, .vp-page').first().innerText();
  check('FAB-01d', 'Chọn Giấy tờ → /docs Sổ hạn giấy tờ thật (Phase E v1.9.0)', p.url().includes('#/docs') && (docTxt.includes('Sổ hạn giấy tờ') || docTxt.includes('giấy tờ')), p.url());

  // ==== EVT-ADV: tạo mới thu gọn / sửa mở sẵn ====
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1200);
  await p.locator('.vp-active .fab').click();
  await sleep(600);
  const advClosedOnNew = !(await p.locator('.sheet #ev-startdate').isVisible().catch(() => false));
  check('EVT-ADV-01', 'Editor tạo mới: phần nâng cao THU GỌN (ngày ẩn)', advClosedOnNew);
  await p.locator('[data-testid="adv-toggle"]').click();
  await sleep(300);
  check('EVT-ADV-02', 'Bấm nút nâng cao → ngày hiện', await p.locator('.sheet #ev-startdate').isVisible());
  await p.locator('.sheet .icon-btn, .sheet-head button').first().click().catch(() => {});
  await sleep(500);
  // sửa: click sự kiện hôm nay trong panel
  await p.locator('.selected-day-panel .event-item', { hasText: 'PRO11 Kế tiếp' }).first().click();
  await sleep(700);
  await p.locator('.sheet button', { hasText: 'Sửa' }).first().click();
  await sleep(700);
  const advOpenOnEdit = await p.locator('.sheet #ev-startdate').isVisible().catch(() => false);
  check('EVT-ADV-03', 'Editor SỬA: phần nâng cao MỞ SẴN', advOpenOnEdit);
  await p.locator('.sheet .icon-btn, .sheet-head button').first().click().catch(() => {});
  await sleep(400);

  // ==== SET-01: 2 tab settings ====
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1200);
  const catBasic = await p.locator('[data-testid="categories-section"]').isVisible();
  const cloudHiddenBasic = (await p.locator('.cloud-backup').count()) === 0;
  check('SET-01a', 'Tab mặc định Cơ bản: Danh mục hiện, cloud ẩn', catBasic && cloudHiddenBasic, `cat=${catBasic} cloud=0?${cloudHiddenBasic}`);
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const catGone = (await p.locator('[data-testid="categories-section"]').count()) === 0;
  const cloudShown = (await p.locator('.cloud-backup').count()) >= 1;
  check('SET-01b', 'Tab Nâng cao: cloud hiện, Danh mục ẩn', catGone && cloudShown, `catGone=${catGone} cloud=${cloudShown}`);
  await p.locator('[data-testid="set-basic"]').click();
  await sleep(300);

  // ==== DASH-03: tắt/bật khối Trang chủ ====
  const row = p.locator('[data-testid="home-blocks"] .settings-row', { hasText: 'Tổng quan hôm nay' }).first();
  check('DASH-03a', 'Card "Trang chủ" có hàng Tổng quan hôm nay', (await row.count()) === 1);
  await row.locator('.toggle').first().click();
  await sleep(500);
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await sleep(1000);
  const ovGone = (await p.locator('[data-testid="dash-overview"]').count()) === 0;
  check('DASH-03b', 'Tắt Tổng quan → khối biến mất khỏi Trang chủ', ovGone);
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('[data-testid="home-blocks"] .settings-row', { hasText: 'Tổng quan hôm nay' }).first().locator('.toggle').first().click();
  await sleep(500);
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await sleep(1000);
  check('DASH-03c', 'Bật lại → khối quay lại', (await p.locator('[data-testid="dash-overview"]').count()) === 1);

  // ==== SYNC-01: trang đồng bộ ====
  await p.goto(BASE + '#/sync', { waitUntil: 'load' });
  await sleep(1200);
  const syncTitle = await p.locator('.page-title').innerText().catch(() => '');
  const syncBody = await p.locator('.page, .vp-page').first().innerText();
  check(
    'SYNC-01',
    '#/sync: tiêu đề + 3 dịch vụ + nút Mở Cài đặt',
    syncTitle.includes('Đồng bộ') && syncBody.includes('đa thiết bị') && syncBody.includes('Sao lưu đám mây') && syncBody.includes('Google') && syncBody.includes('Mở Cài đặt'),
    `title="${syncTitle}"`,
  );

  // ==== SOON-01: #/docs giờ là trang thật Sổ hạn giấy tờ (Phase E v1.9.0 — pw-pro13) ====
  await p.goto(BASE + '#/docs', { waitUntil: 'load' });
  await sleep(1200);
  const docPage = await p.locator('.page, .vp-page').first().innerText();
  check(
    'SOON-01',
    '#/docs: Sổ hạn giấy tờ thật (Phase E v1.9.0)',
    docPage.includes('Sổ hạn giấy tờ') || docPage.includes('giấy tờ'),
  );

  check('ERR-01', 'Không pageerror trong toàn bộ Phase C flow', pageErrors.length === 0, pageErrors.join('; ').slice(0, 100));

  await p.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/pro11-final.png' });
  await b.close();
  const pass = results.filter((r) => r.pass).length;
  console.log(`\n== PW-PRO11 (Phase C): ${pass} pass, ${results.length - pass} fail ==`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });
