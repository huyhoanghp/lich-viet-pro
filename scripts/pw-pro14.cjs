/**
 * E2E — LOG #059 Phase F (Smart Planner v2.0.0):
 *   PLAN-01  Dashboard quick 🤖 → /planner mở
 *   PLAN-02  Ví dụ mẫu → Phân tích → chips 3 việc + cấm + khung tuần
 *   PLAN-03  3 phương án + chip khuyến nghị ở Cân bằng
 *   PLAN-04  Deadline option: khối chia nhỏ (1/2) hiện trong preview
 *   PLAN-05  Bỏ 1 khối → nút Áp giảm count + ghi chú đã bỏ
 *   PLAN-06  Áp → events trong DB đúng giờ + notes 'Smart Planner'
 *   PLAN-07  Hủy phương án KHÔNG ghi DB (count giữ nguyên)
 *   PLAN-08  Việc quá lớn → card "Chưa xếp được" + lý do
 *   PLAN-09  Footer minh bạch (phân tích cục bộ, không cloud AI)
 *   PLAN-ERR 0 pageerror xuyên suốt
 * Chạy: node scripts/pw-pro14.cjs  (cần preview 4173)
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
const eventsCount = async (p) =>
  p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const rows = await new Promise((res) => { const tx = dbq.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return rows;
  });

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 120)));

  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; }); });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // ==== PLAN-01: Dashboard quick → /planner ====
  await p.locator('[data-testid="dash-quick"] .qa', { hasText: 'Planner' }).click();
  await sleep(1000);
  const onPlanner = p.url().includes('#/planner');
  const inputVisible = await p.locator('[data-testid="planner-input"]').isVisible();
  check('PLAN-01', 'Dashboard quick Planner → /planner mở', onPlanner && inputVisible, p.url());

  // ==== PLAN-02: ví dụ + phân tích → chips ====
  await p.locator('[data-testid="planner-example"]').click();
  await sleep(200);
  await p.locator('[data-testid="planner-analyze"]').click();
  await sleep(800);
  const itemCount = await p.locator('[data-testid^="planner-item-"]').count();
  const parsedTxt = itemCount > 0 ? await p.locator('[data-testid="planner-parsed"]').innerText() : '';
  const hasAvoid = parsedTxt.includes('tối thứ sáu');
  const hasHorizon = parsedTxt.includes('Khung lập lịch');
  check('PLAN-02', 'Phân tích: 3 việc + cấm tối thứ Sáu + khung tuần', itemCount === 3 && hasAvoid && hasHorizon, `items=${itemCount} avoid=${hasAvoid}`);

  // ==== PLAN-03: 3 phương án + khuyến nghị ====
  const optBal = await p.locator('[data-testid="planner-option-balanced"]').count();
  const optDl = await p.locator('[data-testid="planner-option-deadline"]').count();
  const optFocus = await p.locator('[data-testid="planner-option-focus"]').count();
  const recChip = await p.locator('[data-testid="planner-option-balanced"] .chip.brand').count();
  check('PLAN-03', '3 phương án + chip khuyến nghị ở Cân bằng', optBal === 1 && optDl === 1 && optFocus === 1 && recChip === 1, '');

  // ==== PLAN-04: deadline option — khối chia nhỏ ====
  await p.locator('[data-testid="planner-option-deadline"]').click();
  await sleep(500);
  const dlTxt = await p.locator('[data-testid="planner-preview"]').innerText();
  const hasSplit = dlTxt.includes('(1/2)') || dlTxt.includes('(2/2)');
  check('PLAN-04', 'Deadline option: có khối chia nhỏ (n/N)', hasSplit, dlTxt.split('\n').slice(0, 6).join(' | ').slice(0, 160));

  // ==== PLAN-05: bỏ 1 khối ====
  const before = await p.locator('[data-testid="planner-apply"]').innerText();
  await p.locator('[data-testid^="planner-remove-"]').first().click();
  await sleep(400);
  const after = await p.locator('[data-testid="planner-apply"]').innerText();
  const removedNote = await p.locator('.planner-removed-note').count();
  check('PLAN-05', 'Bỏ khối → nút Áp giảm + ghi chú', before !== after && removedNote === 1, `"${(before ?? '').trim()}" → "${(after ?? '').trim()}"`);

  // ==== PLAN-06: Áp → events trong DB ====
  const mApply = (after ?? '').match(/\d+/);
  const expectN = mApply ? Number(mApply[0]) : -1;
  await p.locator('[data-testid="planner-apply"]').click();
  await sleep(1500);
  const doneVisible = await p.locator('[data-testid="planner-done"]').isVisible().catch(() => false);
  const rows = await eventsCount(p);
  const smartRows = rows.filter((e) => e.notes === 'Smart Planner');
  check('PLAN-06', `Áp ${expectN} khối → ${smartRows.length} event trong DB + done card`, doneVisible && smartRows.length === expectN, `db=${smartRows.length}/${rows.length} expect=${expectN}`);

  // ==== PLAN-07: Hủy phương án KHÔNG ghi DB ====
  const countAfterApply = (await eventsCount(p)).length;
  await p.locator('[data-testid="planner-done"] .btn.secondary').click();
  await sleep(400);
  await p.locator('[data-testid="planner-example"]').click();
  await sleep(200);
  await p.locator('[data-testid="planner-analyze"]').click();
  await sleep(800);
  await p.locator('[data-testid="planner-cancel"]').click();
  await sleep(500);
  const backToInput = await p.locator('[data-testid="planner-input"]').isVisible();
  const countAfterCancel = (await eventsCount(p)).length;
  check('PLAN-07', 'Hủy phương án → về input + DB không đổi', backToInput && countAfterCancel === countAfterApply, `db=${countAfterCancel}/${countAfterApply}`);

  // ==== PLAN-08: việc quá lớn → chưa xếp được ====
  await p.locator('[data-testid="planner-input"]').fill('Tuần tới tôi cần viết luận án 40 giờ.');
  await p.locator('[data-testid="planner-analyze"]').click();
  await sleep(800);
  const unschedVisible = await p.locator('[data-testid="planner-unscheduled"]').isVisible().catch(() => false);
  const unschedTxt = unschedVisible ? await p.locator('[data-testid="planner-unscheduled"]').innerText() : '';
  check('PLAN-08', 'Việc 40h → "Chưa xếp được" + lý do no_slot', unschedVisible && unschedTxt.includes('Không có khung rảnh đủ dài'), unschedTxt.slice(0, 100));

  // ==== PLAN-09: footer minh bạch ====
  const trans = await p.locator('[data-testid="planner-transparency"]').innerText();
  check('PLAN-09', 'Footer minh bạch: phân tích cục bộ, không cloud AI', trans.includes('thuật toán cục bộ') && trans.includes('không dùng AI đám mây'), trans.slice(0, 80));

  check('PLAN-ERR', '0 pageerror xuyên suốt', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 200));

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro14: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
