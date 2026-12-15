/**
 * P10.5-fix E2E — LOG #047 (2 lỗi ND):
 *   PRO-E2E-20a: Khối giờ — bấm › → lưới chuyển ngày (block biến mất), ‹ → quay lại
 *   PRO-E2E-20b: View Ngày — bấm › → title + lưới chuyển ngày (bug cũ Phase 3.5)
 *   PRO-E2E-20c: Lịch tháng + số tuần — nhãn Thứ KHỚP cột ô lịch (trước đây lệch 1 cột)
 * Chạy: node scripts/pw-pro4.cjs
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

(async () => {
  const b = await chromium.launch();

  // ==== PRO-E2E-20a: Khối giờ chuyển ngày theo ‹ › ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await createEventUI(p, 'PRO4 Hôm nay');
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    const blocksBefore = await p.locator('[data-testid="tg-block"]').count();
    const titleBefore = await p.locator('.cal-period-title').textContent();
    await p.locator('.icon-btn[aria-label="→"]').click();
    await sleep(500);
    const titleAfter = await p.locator('.cal-period-title').textContent();
    const blocksAfter = await p.locator('[data-testid="tg-block"]').count();
    await p.locator('.icon-btn[aria-label="←"]').click();
    await sleep(500);
    const blocksBack = await p.locator('[data-testid="tg-block"]').count();
    const titleBack = await p.locator('.cal-period-title').textContent();
    const moved = titleAfter !== titleBefore && blocksBefore >= 1 && blocksAfter === 0 && blocksBack >= 1 && titleBack === titleBefore;
    check('PRO-E2E-20a', 'Khối giờ: › chuyển ngày (block mất), ‹ quay lại', moved, `before=${blocksBefore} after=${blocksAfter} back=${blocksBack} | "${titleBefore}"→"${titleAfter}"`);
    await p.context().close();
  }

  // ==== PRO-E2E-20b: View Ngày chuyển ngày theo ‹ › ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Ngày' }).first().click();
    await sleep(400);
    const t1 = await p.locator('.cal-period-title').textContent();
    await p.locator('.icon-btn[aria-label="→"]').click();
    await sleep(500);
    const t2 = await p.locator('.cal-period-title').textContent();
    // lưới ngày hiển thị ngày theo anchor: day-head-num đổi (khác số hôm nay)
    const headNum = await p.locator('.day-head-num').textContent();
    const expectedDay = t2?.split(' ')[0]; // "thứ hai, 14/12/2026" — không chắc format; so headNum với ngày trong title
    const dayInTitle = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t2 ?? '');
    const moved = t2 !== t1 && dayInTitle && headNum === dayInTitle[1];
    check('PRO-E2E-20b', 'View Ngày: › đổi title + day-head đúng ngày', moved, `"${t1}"→"${t2}" head=${headNum}`);
    await p.context().close();
  }

  // ==== PRO-E2E-20c: Tháng + số tuần — cột Thứ khớp cột lịch ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    await p.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1500);
    // bật hiển thị số tuần (ToggleRow: button.toggle role=switch aria-checked)
    const toggle = p.locator('button.toggle[aria-label="Hiện số tuần"]').first();
    const checked = await toggle.getAttribute('aria-checked');
    if (checked === 'false') {
      await toggle.click();
      await sleep(600);
    }
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    const headCells = p.locator('.month-grid .cal-row.cal-head .cal-cell');
    const headCount = await headCells.count();
    const firstHead = headCells.nth(1); // nhãn thứ đầu tiên (sau ô số tuần)
    const firstHeadBox = await firstHead.boundingBox();
    // hàng tuần đầu tiên: ô số tuần + 7 ngày
    const weekRow = p.locator('.month-grid .cal-row:not(.cal-head)').first();
    const weekCells = weekRow.locator('.cal-cell');
    const weekCount = await weekCells.count();
    const firstDay = weekCells.nth(1);
    const firstDayBox = await firstDay.boundingBox();
    const dx = firstDayBox && firstHeadBox ? Math.abs(firstDayBox.x - firstHeadBox.x) : 999;
    const wDiff = firstDayBox && firstHeadBox ? Math.abs(firstDayBox.width - firstHeadBox.width) : 999;
    check('PRO-E2E-20c', 'số tuần: head 8 ô + hàng 8 ô + nhãn Thứ khớp cột ô lịch', headCount === 8 && weekCount === 8 && dx <= 4 && wDiff <= 4, `head=${headCount} week=${weekCount} dx=${dx.toFixed(1)} wDiff=${wDiff.toFixed(1)}`);
    await p.context().close();
  }

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO4: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
