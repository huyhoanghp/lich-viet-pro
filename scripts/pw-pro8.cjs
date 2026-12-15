/**
 * E2E — LOG #052: fix không vuốt được ở Khối giờ TUẦN (ND báo ảnh).
 *   PRO-E2E-24a: vuốt ngang trên lưới tuần → đổi tuần (‹ ±7 ngày)
 *   PRO-E2E-24b: vuốt dọc trên cột → .tg-scroll CUỘN được (bị chặn trước khi fix)
 *   PRO-E2E-24c: chạm cột vẫn tạo nhanh được (không thoái hóa 23d-2)
 *   PRO-E2E-24d: chế độ Ngày vẫn vuốt đổi ngày
 * Chạy: node scripts/pw-pro8.cjs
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

/** Title tuần (thứ 2 — CN) của offsetWeek so với tuần hiện tại — LOG #055: tính động, không hardcode ngày. */
const weekTitle = (offset) => {
  const now = new Date();
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  const f = (d) => `${`${d.getDate()}`.padStart(2, '0')}-${`${d.getMonth() + 1}`.padStart(2, '0')}`;
  return `${f(mon)} — ${f(sun)}`;
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
  await sleep(400);
  await p.locator('[data-testid="tg-mode"] .seg-item', { hasText: 'Tuần' }).click();
  await sleep(500);

  const cdp = await p.context().newCDPSession(p);

  // ==== 24a: vuốt ngang trên lưới tuần → đổi tuần ====
  const title1 = await p.locator('.cal-period-title').textContent();
  const zone = await p.locator('.cal-swipe-zone.tg-zone').boundingBox();
  const midY = zone.y + Math.min(zone.height / 2, 400); // tránh đáy viewport
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: zone.x + zone.width - 30, y: midY, id: 1 }] });
  await sleep(80);
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: zone.x + zone.width - 30 - (i * 200) / 8, y: midY + i * 2, id: 1 }] });
  await sleep(80);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(900);
  const title2 = await p.locator('.cal-period-title').textContent();
  check('PRO-E2E-24a', `vuốt ngang trái trên lưới tuần → tuần kế (${title1} → ${title2})`, (title1 ?? '').includes(weekTitle(0)) && (title2 ?? '').includes(weekTitle(1)) && title1 !== title2, `${title1}→${title2}`);

  // ==== 24b: vuốt dọc trên cột → .tg-scroll cuộn được ====
  const before = await p.locator('.tg-scroll').evaluate((el) => el.scrollTop);
  const scrollBox = await p.locator('.tg-scroll').boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: scrollBox.x + scrollBox.width / 2, y: scrollBox.y + 400, id: 1 }] });
  await sleep(80);
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: scrollBox.x + scrollBox.width / 2, y: scrollBox.y + 400 - (i * 250) / 8, id: 1 }] });
  await sleep(80);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(600);
  const after = await p.locator('.tg-scroll').evaluate((el) => el.scrollTop);
  check('PRO-E2E-24b', 'vuốt dọc trên cột tuần → lưới cuộn lên được', after > before + 100, `scrollTop ${before}→${after}`);

  // vuốt ngang phải quay lại tuần sau (về tuần hiện tại)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: zone.x + 30, y: midY, id: 1 }] });
  await sleep(80);
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: zone.x + 30 + (i * 200) / 8, y: midY + i * 2, id: 1 }] });
  await sleep(80);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(900);
  const title3 = await p.locator('.cal-period-title').textContent();
  check('PRO-E2E-24a-2', `vuốt ngang phải → về tuần hiện tại (${weekTitle(0)})`, (title3 ?? '').includes(weekTitle(0)) && title3 !== title2, `${title2}→${title3}`);

  // ==== 24c: chạm cột vẫn tạo nhanh được ====
  const grid = await p.locator('.tg-grid-week').boundingBox();
  const colW = (grid.width - 44) / 7;
  await p.touchscreen.tap(grid.x + 44 + 2.5 * colW, grid.y + (480 / 60) * 56);
  await sleep(600);
  // Phase C: giờ nằm trong phần nâng cao thu gọn — mở trước khi đọc
  await p.locator('[data-testid="adv-toggle"]').click().catch(() => {});
  await sleep(300);
  const startT = await p.locator('.sheet input[type="time"]').first().inputValue().catch(() => 'x');
  check('PRO-E2E-24c', 'chạm cột thứ-3 08:00 vẫn mở editor tạo nhanh', startT === '08:00', `t=${startT}`);
  await p.locator('.sheet .sheet-close, .sheet-head button').first().click().catch(() => {});
  await sleep(400);

  // ==== 24d: chế độ Ngày vẫn vuốt đổi ngày ====
  await p.locator('[data-testid="tg-mode"] .seg-item', { hasText: /Ngày/ }).first().click();
  await sleep(400);
  const d1 = await p.locator('.cal-period-title').textContent();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: zone.x + zone.width - 30, y: midY, id: 1 }] });
  await sleep(80);
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: zone.x + zone.width - 30 - (i * 200) / 8, y: midY + i * 2, id: 1 }] });
  await sleep(80);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(900);
  const d2 = await p.locator('.cal-period-title').textContent();
  check('PRO-E2E-24d', `chế độ Ngày vuốt trái → hôm qua (${d1} → ${d2})`, d1 !== d2, `${d1}→${d2}`);

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO8: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
