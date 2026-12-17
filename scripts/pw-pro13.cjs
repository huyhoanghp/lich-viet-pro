/**
 * E2E — LOG #058 Phase E (Sổ hạn giấy tờ v1.9.0):
 *   DOC-E2E-01  #/docs mở — empty state + sổ mặc định filter
 *   DOC-E2E-02  FAB ⊕ tạo hồ sơ cá nhân (prompt flow) → card + trạng thái theo hạn
 *   DOC-E2E-03  Trạng thái tự tính: hết hạn → "Đã hết hạn" (danger chip)
 *   DOC-E2E-04  Mã nhận diện hiển thị CHE (•••• + 4 cuối) — không lộ giá trị thật
 *   DOC-E2E-05  Mốc nhắc chips tắt/bật trong editor
 *   DOC-E2E-06  Gia hạn → hạn mới + lịch sử trong editor; trạng thái quay lại
 *   DOC-E2E-07  Tạo sự kiện từ hồ sơ → event trong DB allDay hạn đúng; bấm lần 2 không nhân bản
 *   DOC-E2E-08  Tạo việc → task trong DB; bấm lần 2 không nhân bản
 *   DOC-E2E-09  Hồ sơ phương tiện: km + bảo dưỡng (prompt flow) → log + next km/ngày
 *   DOC-E2E-10  Dashboard card "Sắp hết hạn" hiện cảnh báo; bấm → editor hồ sơ
 *   DOC-E2E-11  Search toàn cục tìm hồ sơ → mở editor
 *   DOC-E2E-12  Archive + 0 pageerror xuyên suốt
 * Chạy: node scripts/pw-pro13.cjs  (cần preview 4173)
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
const isoIn = (days) => {
  const d = new Date(Date.now() + days * 86400000);
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
};
const isoToday = () => isoIn(0);

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 120)));

  // prompt/confirm tự động accept với giá trị do test trả qua handler
  const prompts = [];
  p.on('dialog', async (d) => {
    const val = prompts.shift();
    if (d.type() === 'prompt') await d.accept(val ?? '');
    else await d.accept();
  });

  // dọn IDB deterministic
  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => {
    const dbs = await indexedDB.databases();
    for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; });
  });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // ==== DOC-E2E-01: #/docs empty ====
  await p.goto(BASE + '#/docs', { waitUntil: 'load' });
  await sleep(1200);
  const empty = await p.locator('[data-testid="doc-empty"]').count();
  const fabCount = await p.locator('[data-testid="doc-fab"]').count();
  check('DOC-E2E-01', '#/docs mở — empty + FAB', empty === 1 && fabCount === 1, `empty=${empty} fab=${fabCount}`);

  // ==== DOC-E2E-02: tạo hồ sơ cá nhân (form-fill, không prompt) ====
  await p.locator('[data-testid="doc-fab"]').click();
  await sleep(700);
  const editorOpen = await p.locator('[data-testid="doc-editor"]').count();
  await p.locator('[data-testid="doc-title-input"]').fill('Hộ chiếu của tôi');
  await p.locator('[data-testid="doc-type-input"]').fill('Hộ chiếu');
  await p.locator('[data-testid="doc-owner-input"]').fill('Hoàng');
  await p.locator('[data-testid="doc-expiry-input"]').fill(isoIn(20));
  await p.locator('[data-testid="doc-identity-input"]').fill('C123456789');
  await p.locator('[data-testid="doc-save"]').click();
  await sleep(900);
  const cardTitle = await p.locator('.doc-card .search-hit-title').first().textContent();
  const statusChip = await p.locator('.doc-card [data-status="expiring"]').count();
  check('DOC-E2E-02', 'Tạo hồ sơ (còn 20 ngày → Sắp hết hạn)', editorOpen === 1 && (cardTitle ?? '').includes('Hộ chiếu của tôi') && statusChip === 1, `editor=${editorOpen} chip=${statusChip}`);

  // ==== DOC-E2E-04: mã che ====
  const cardText = await p.locator('.doc-card').first().textContent();
  check('DOC-E2E-04', 'Mã nhận diện che (•••• 6789) — không lộ thật', (cardText ?? '').includes('•••• 6789') && !(cardText ?? '').includes('C123456789'), '');

  // ==== DOC-E2E-03: hồ sơ hết hạn → danger ====
  await p.locator('[data-testid="doc-fab"]').click();
  await sleep(700);
  await p.locator('[data-testid="doc-title-input"]').fill('Đăng kiểm xe');
  await p.locator('[data-testid="doc-type-input"]').fill('Đăng kiểm');
  await p.locator('[data-testid="doc-expiry-input"]').fill(isoIn(-5));
  await p.locator('[data-testid="doc-save"]').click();
  await sleep(900);
  const expiredChip = await p.locator('.doc-card [data-status="expired"]').count();
  check('DOC-E2E-03', 'Hồ sơ quá hạn 5 ngày → "Đã hết hạn"', expiredChip === 1, `chip=${expiredChip}`);

  // ==== DOC-E2E-05: mốc nhắc tắt/bật trong editor ====
  await p.locator('.doc-card').first().click();
  await sleep(700);
  const rem90 = p.locator('[data-testid="doc-rem-90"]');
  const remEnabledBefore = (await rem90.getAttribute('class'))?.includes('active');
  await rem90.click();
  await sleep(400);
  const remEnabledAfter = (await rem90.getAttribute('class'))?.includes('active');
  await rem90.click(); // bật lại như cũ
  await sleep(400);
  check('DOC-E2E-05', 'Mốc nhắc 90 ngày tắt/bật trong editor', remEnabledBefore === true && remEnabledAfter === false, `before=${remEnabledBefore} after=${remEnabledAfter}`);
  await p.locator('[data-testid="doc-editor-close"]').click();
  await sleep(500);

  // ==== DOC-E2E-06: gia hạn (prompt flow: expiry, cost, notes) ====
  prompts.push(isoIn(400), '250000', 'đổi mới');
  await p.locator('[data-testid^="doc-renew-"]').first().click();
  await sleep(900);
  // kiểm tra DB: expiresAt mới + renewal record + trạng thái tự tính lại active
  const renewProbe = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const docs = await new Promise((res) => { const tx = dbq.transaction('docProfiles', 'readonly'); const r = tx.objectStore('docProfiles').getAll(); r.onsuccess = () => res(r.result); });
    const renews = await new Promise((res) => { const tx = dbq.transaction('docRenewals', 'readonly'); const r = tx.objectStore('docRenewals').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return { docs: docs.map((d) => ({ t: d.title, e: d.expiresAt })), renews: renews.length };
  });
  const dkDoc = renewProbe.docs.find((d) => d.t === 'Đăng kiểm xe');
  const dkStatus = await p.locator('.doc-card', { hasText: 'Đăng kiểm xe' }).locator('[data-status]').getAttribute('data-status');
  check('DOC-E2E-06', 'Gia hạn: hạn mới + 1 renewal record + chip tự tính lại', dkDoc?.e === isoIn(400) && renewProbe.renews === 1 && dkStatus === 'active', JSON.stringify(renewProbe.docs));

  // ==== DOC-E2E-07: tạo sự kiện + chống trùng (pin card Đăng kiểm xe) ====
  const dkCard = p.locator('.doc-card', { hasText: 'Đăng kiểm xe' });
  await dkCard.locator('[data-testid^="doc-event-"]').click();
  await sleep(900);
  const evProbe1 = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const rows = await new Promise((res) => { const tx = dbq.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return rows.map((e) => ({ t: e.title, s: e.start, allDay: e.allDay, rem: e.reminders }));
  });
  const linkedBtn = await dkCard.locator('[data-testid^="doc-event-"]').textContent();
  await dkCard.locator('[data-testid^="doc-event-"]').click();
  await sleep(900);
  const evProbe2 = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const rows = await new Promise((res) => { const tx = dbq.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return rows.length;
  });
  const ev1 = evProbe1.find((e) => e.t.includes('Gia hạn'));
  check('DOC-E2E-07', 'Tạo sự kiện allDay hạn đúng + bấm lần 2 không nhân bản', ev1 && ev1.allDay === true && ev1.s.slice(0, 10) === isoIn(400) && evProbe2 === evProbe1.length && (linkedBtn ?? '').includes('Đã liên kết'), `events=${evProbe2}`);

  // ==== DOC-E2E-08: hồ sơ xe → task bảo dưỡng 'Đưa X đi bảo dưỡng' + chống trùng ====
  await dkCard.locator('[data-testid^="doc-task-"]').click();
  await sleep(900);
  await dkCard.locator('[data-testid^="doc-task-"]').click();
  await sleep(900);
  const taskProbe = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const rows = await new Promise((res) => { const tx = dbq.transaction('tasks', 'readonly'); const r = tx.objectStore('tasks').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return rows.map((tk) => ({ t: tk.title, due: tk.dueAt }));
  });
  const task1 = taskProbe.find((tk) => tk.t === 'Gia hạn: Đăng kiểm xe');
  check('DOC-E2E-08', 'Task gia hạn 1 bản duy nhất, hạn = ngày hết hạn (hồ sơ không phải xe → task gia hạn)', taskProbe.filter((tk) => tk.t === 'Gia hạn: Đăng kiểm xe').length === 1 && task1?.due === isoIn(400), JSON.stringify(taskProbe));

  // ==== DOC-E2E-09: hồ sơ phương tiện + bảo dưỡng ====
  await p.locator('[data-testid="doc-fab"]').click();
  await sleep(700);
  await p.locator('[data-testid="doc-title-input"]').fill('VinFast của tôi');
  await p.locator('[data-testid="doc-group-vehicle"]').click();
  await sleep(300);
  await p.locator('[data-testid="doc-type-input"]').fill('Đăng kiểm');
  await p.locator('[data-testid="doc-expiry-input"]').fill(isoIn(200));
  await p.locator('[data-testid="doc-plate-input"]').fill('30K-999.99');
  await p.locator('[data-testid="doc-km-input"]').fill('30000');
  await p.locator('[data-testid="doc-nextat-input"]').fill(isoIn(10));
  await p.locator('[data-testid="doc-save"]').click();
  await sleep(900);
  const maintWarn = await p.locator('.doc-maint-warning').count();
  check('DOC-E2E-09a', 'Hồ sơ phương tiện — bảo dưỡng còn 10 ngày cảnh báo', maintWarn >= 1, `warn=${maintWarn}`);
  // ghi bảo dưỡng qua prompt: type, date, odo
  prompts.push('Thay dầu', isoToday(), '30500');
  const vehCard = p.locator('.doc-card', { hasText: 'VinFast' });
  await vehCard.locator('[data-testid^="doc-maint-"]').click();
  await sleep(1000);
  const maintProbe = await p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const logs = await new Promise((res) => { const tx = dbq.transaction('docMaintenances', 'readonly'); const r = tx.objectStore('docMaintenances').getAll(); r.onsuccess = () => res(r.result); });
    const docs = await new Promise((res) => { const tx = dbq.transaction('docProfiles', 'readonly'); const r = tx.objectStore('docProfiles').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    const veh = docs.find((d) => d.title === 'VinFast của tôi');
    return { logs: logs.length, km: veh?.vehicle?.currentKm, nextAt: veh?.vehicle?.nextMaintenanceAt, nextKm: veh?.vehicle?.nextMaintenanceKm };
  });
  check('DOC-E2E-09b', 'Ghi bảo dưỡng: log + km cập nhật 30500', maintProbe.logs === 1 && maintProbe.km === 30500, JSON.stringify(maintProbe));

  // ==== DOC-E2E-10: Dashboard card Cần xử lý (v2.4.0 gộp cảnh báo — LOG #065) ====
  await p.goto(BASE + '#/', { waitUntil: 'load' });
  await sleep(1500);
  const dashDocs = await p.locator('[data-testid="dash-alerts"]').count();
  const dashAlerts = await p.locator('[data-testid="dash-alert-row"]').count();
  check('DOC-E2E-10', 'Dashboard "Cần xử lý" hiển thị cảnh báo giấy tờ', dashDocs === 1 && dashAlerts >= 1, `alerts=${dashAlerts}`);
  if (dashAlerts >= 1) {
    const docRow = p.locator('[data-testid="dash-alert-row"]', { hasText: '🪪' }).first();
    await docRow.click();
    await sleep(900);
    const editorFromDash = await p.locator('[data-testid="doc-editor"]').count();
    check('DOC-E2E-10b', 'Bấm cảnh báo → mở đúng hồ sơ', editorFromDash === 1, `editor=${editorFromDash}`);
    await p.locator('[data-testid="doc-editor-close"]').click();
    await sleep(500);
  }

  // ==== DOC-E2E-11: search toàn cục tìm hồ sơ ====
  await p.goto(BASE + '#/search', { waitUntil: 'load' });
  await sleep(900);
  await p.locator('[data-testid="search-input"]').fill('Hộ chiếu');
  await sleep(600);
  const docHits = await p.locator('[data-testid="search-docs"] .search-hit').count();
  if (docHits >= 1) await p.locator('[data-testid="search-docs"] .search-hit').first().click();
  await sleep(900);
  const editorFromSearch = await p.locator('[data-testid="doc-editor"]').count();
  check('DOC-E2E-11', 'Search tìm hồ sơ → mở editor', docHits >= 1 && editorFromSearch === 1, `hits=${docHits}`);
  await p.locator('[data-testid="doc-editor-close"]').click();
  await sleep(500);

  // ==== DOC-E2E-13: editor dài phải CUỘN được — mọi trường với tới được (fix ND feedback) ====
  await p.goto(BASE + '#/docs', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('[data-testid="doc-fab"]').click();
  await sleep(700);
  const scrollProbe = await p.evaluate(() => {
    const el = document.querySelector('.nb-editor-body');
    if (!el) return null;
    return { h: el.clientHeight, sh: el.scrollHeight, overflowY: getComputedStyle(el).overflowY };
  });
  // form mới (cá nhân) gọn — cuộn đáy → notes nằm trọn viewport (fit hoặc cuộn đều OK)
  await p.evaluate(() => { const el = document.querySelector('.nb-editor-body'); el.scrollTop = el.scrollHeight; });
  await sleep(400);
  const notesBox = await p.locator('[data-testid="doc-notes-input"]').boundingBox();
  const vpH = 844;
  const notesVisible = notesBox !== null && notesBox.y >= 0 && notesBox.y + notesBox.height <= vpH;
  // chọn nhóm xe → vehicle fields xuất hiện dưới cùng → nội dung TRÀN → container CUỘN được
  await p.locator('[data-testid="doc-group-vehicle"]').click();
  await sleep(400);
  const overflowProbe = await p.evaluate(() => {
    const el = document.querySelector('.nb-editor-body');
    return { h: el.clientHeight, sh: el.scrollHeight };
  });
  const scrollable = scrollProbe !== null && scrollProbe.overflowY === 'auto' && overflowProbe.sh > overflowProbe.h;
  await p.evaluate(() => { const el = document.querySelector('.nb-editor-body'); el.scrollTop = el.scrollHeight; });
  await sleep(400);
  const plateBox = await p.locator('[data-testid="doc-plate-input"]').boundingBox();
  const kmBox = await p.locator('[data-testid="doc-km-input"]').boundingBox();
  const vehVisible = plateBox !== null && kmBox !== null && plateBox.y + plateBox.height <= vpH && kmBox.y + kmBox.height <= vpH;
  check('DOC-E2E-13', 'Editor dài cuộn được: notes vừa màn hình + vehicle fields với tới được khi cuộn đáy', scrollable && notesVisible && vehVisible, JSON.stringify({ scrollProbe, overflowProbe }));
  await p.locator('[data-testid="doc-editor-close"]').click();
  await sleep(500);

  // ==== DOC-E2E-12: archive + pageerror ====
  await p.goto(BASE + '#/docs', { waitUntil: 'load' });
  await sleep(1000);
  await p.locator('.doc-card', { hasText: 'Hộ chiếu của tôi' }).first().click();
  await sleep(700);
  await p.locator('[data-testid="doc-archive"]').click();
  await sleep(600);
  await p.locator('[data-testid="doc-editor-close"]').click();
  await sleep(600);
  await p.locator('[data-testid="doc-filter-all"]').click();
  await sleep(400);
  const afterArchive = await p.locator('.doc-card', { hasText: 'Hộ chiếu của tôi' }).count();
  await p.locator('[data-testid="doc-filter-archived"]').click();
  await sleep(400);
  const inArchive = await p.locator('.doc-card', { hasText: 'Hộ chiếu của tôi' }).count();
  check('DOC-E2E-12', 'Archive: ẩn khỏi danh sách, có trong Lưu trữ', afterArchive === 0 && inArchive === 1, `after=${afterArchive} archive=${inArchive}`);
  check('DOC-E2E-ERR', '0 pageerror xuyên suốt', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 200));

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro13: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
