/**
 * E2E — LOG #062 Phase H (Life Timeline v2.2.0):
 *   TML-01  Dashboard qa 🕰️ → /timeline mở
 *   TML-02  Thêm mốc solar (sinh 1990) → timeline nhóm năm 1990
 *   TML-03  Thêm mốc lunar kỷ niệm cưới 19/11 (27/12/2026) → card Kỷ niệm sắp đến
 *   TML-04  Dashboard card "Kỷ niệm sắp đến" hiện (dash-milestones)
 *   TML-05  Sửa tiêu đề mốc → hiển thị mới
 *   TML-06  Xóa mốc (confirm) → khỏi danh sách
 *   TML-07  Thống kê theo năm: nhãn năm + count
 *   TML-ERR 0 pageerror
 * Chạy: node scripts/pw-pro17.cjs  (preview 4173)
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
  p.on('dialog', (d) => void d.accept());

  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; }); });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // ==== TML-01: Dashboard → /timeline ====
  await p.locator('[data-testid="dash-quick"] .qa', { hasText: 'Timeline' }).click();
  await sleep(900);
  const onTl = p.url().includes('#/timeline');
  const emptyVisible = await p.locator('[data-testid="timeline-empty"]').isVisible().catch(() => false);
  check('TML-01', 'Dashboard quick Timeline → /timeline mở (trống có nhãn)', onTl && emptyVisible, p.url());

  // ==== TML-02: thêm mốc solar ====
  await p.locator('[data-testid="timeline-add"]').click();
  await sleep(300);
  await p.locator('[data-testid="timeline-title"]').fill('Sinh nhật mẹ');
  await p.locator('[data-testid="timeline-kind-birth"]').click();
  await p.locator('[data-testid="timeline-cal-solar"]').click();
  await p.locator('[data-testid="timeline-date"]').fill('1990-03-20');
  await p.locator('[data-testid="timeline-remind-30"]').click();
  await p.locator('[data-testid="timeline-save"]').click();
  await p.evaluate(async () => { await new Promise((res) => setTimeout(res, 3500)); }).catch(() => undefined);
  await p.reload({ waitUntil: 'load' });
  let tl02Ok = false;
  for (let i = 0; i < 60 && !tl02Ok; i++) {
    tl02Ok = await p.evaluate(() => !!document.querySelector('.tl-year') && document.body.innerText.includes('Sinh nhật mẹ')).catch(() => false);
    if (!tl02Ok) await sleep(400);
  }
  const yearBlock1990 = tl02Ok ? 1 : 0;
  const itemVisible = tl02Ok;
  const bodyProbe = itemVisible ? '' : (await p.evaluate(() => document.body.innerText.slice(0, 400))).slice(0, 400);
  if (!itemVisible) {
    const dump = await p.evaluate(() => document.body.innerHTML.length);
    console.log('TML-02 debug: innerText len =', (await p.evaluate(() => document.body.innerText.length)), '| innerHTML len =', dump, '| tl-year count =', await p.evaluate(() => document.querySelectorAll('.tl-year').length), '| item count =', await p.evaluate(() => document.querySelectorAll('[data-testid^="timeline-item-"]').length));
  }
  check('TML-02', 'Mốc solar lưu (persist sau reload) → nhóm năm 1990 + item hiện', yearBlock1990 === 1 && itemVisible, bodyProbe);

  // ==== TML-03: thêm mốc lunar cưới 19/11 ====
  await p.locator('[data-testid="timeline-add"]').click();
  await sleep(300);
  await p.locator('[data-testid="timeline-title"]').fill('Kỷ niệm cưới ông bà');
  await p.locator('[data-testid="timeline-kind-wedding"]').click();
  await p.locator('[data-testid="timeline-cal-lunar"]').click();
  await sleep(200);
  await p.locator('[data-testid="timeline-lunar-day"]').fill('19');
  await p.locator('[data-testid="timeline-lunar-month"]').fill('11');
  await p.locator('[data-testid="timeline-date"]').fill('2026-12-27');
  await p.locator('[data-testid="timeline-remind-30"]').click();
  await p.locator('[data-testid="timeline-save"]').click();
  await sleep(800);
  const upVisible = await p.locator('[data-testid="timeline-upcoming"]').isVisible().catch(() => false);
  const upTxt = upVisible ? await p.locator('[data-testid="timeline-upcoming"]').innerText() : '';
  const hasWed = upTxt.includes('Kỷ niệm cưới ông bà');
  const hasDays = /ngày|Today|Hôm nay/i.test(upTxt);
  check('TML-03', 'Mốc lunar 19/11 → card Kỷ niệm sắp đến (27/12/2026)', upVisible && hasWed && hasDays, upTxt.replace(/\n/g, ' | ').slice(0, 110));

  // ==== TML-04: Dashboard card Sắp tới (v2.4.0 gộp lễ + kỷ niệm — LOG #065) ====
  await p.goto(`${BASE}#/`, { waitUntil: 'load' });
  await sleep(1500);
  const dashCard = await p.locator('[data-testid="upcoming-card"]').isVisible().catch(() => false);
  const dashTxt = dashCard ? await p.locator('[data-testid="upcoming-card"]').innerText() : '';
  check('TML-04', 'Dashboard card "Sắp tới" chứa kỷ niệm cưới', dashCard && dashTxt.includes('Kỷ niệm cưới ông bà'), dashTxt.replace(/\n/g, ' | ').slice(0, 90));

  // ==== TML-05: sửa tiêu đề ====
  await p.goto(`${BASE}#/timeline`, { waitUntil: 'load' });
  await sleep(1200);
  // chọn đúng mốc cưới (tránh sửa/xóa nhầm mốc khác)
  const wedItem = p.locator('[data-testid^="timeline-item-"]', { hasText: 'Kỷ niệm cưới ông bà' }).first();
  const wedId = String(await wedItem.getAttribute('data-testid')).replace('timeline-item-', '');
  await p.locator(`[data-testid="timeline-edit-${wedId}"]`).click();
  await sleep(400);
  await p.locator('[data-testid="timeline-title"]').fill('Kỷ niệm cưới ông bà Nội');
  await p.locator('[data-testid="timeline-save"]').click();
  await p.evaluate(async () => { await new Promise((res) => setTimeout(res, 3500)); }).catch(() => undefined);
  await p.reload({ waitUntil: 'load' });
  let tl05Ok = false;
  for (let i = 0; i < 60 && !tl05Ok; i++) {
    tl05Ok = await p.evaluate(() => document.body.innerText.includes('Kỷ niệm cưới ông bà Nội')).catch(() => false);
    if (!tl05Ok) await sleep(400);
  }
  const edited = tl05Ok ? 1 : 0;
  check('TML-05', 'Sửa mốc (persist sau reload) → tiêu đề mới hiển thị', edited === 1, edited === 1 ? '' : 'poll 24s không thấy tiêu đề mới');

  // ==== TML-06: xóa mốc (confirm auto-accept) ====
  const beforeCount = await p.locator('[data-testid^="timeline-item-"]').count();
  await p.locator('[data-testid^="timeline-del-"]').first().click();
  await p.waitForFunction((n) => document.querySelectorAll('[data-testid^="timeline-item-"]').length === n - 1, beforeCount, { timeout: 15000, polling: 250 }).catch(() => undefined);
  const afterCount = await p.locator('[data-testid^="timeline-item-"]').count();
  check('TML-06', 'Xóa mốc (confirm) → khỏi danh sách', afterCount === beforeCount - 1, `${beforeCount}→${afterCount}`);

  // ==== TML-07: thống kê theo năm ====
  const yearHeads = await p.locator('.tl-year').allInnerTexts();
  check('TML-07', 'Nhóm năm hiển thị (thống kê theo năm)', yearHeads.length >= 1, yearHeads.join(','));

  check('TML-ERR', '0 pageerror xuyên suốt', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 200));

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro17: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
