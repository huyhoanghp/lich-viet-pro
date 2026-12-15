/**
 * 10#6 E2E — LOG #050 (Cụm A: tạo nhanh + resize + undo toast):
 *   PRO-E2E-22a: chạm ô trống 10:00 → editor mở với 10:00–11:00; lưu → block 10:00
 *   PRO-E2E-22b: kéo mép dưới block +1h → DB end đổi
 *   PRO-E2E-22c: kéo mép trên block -1h → DB start đổi
 *   PRO-E2E-22d: kéo block → toast + Hoàn tác → DB về giờ cũ
 *   PRO-E2E-22e: chuột kéo ô trống 2h → editor mở với đúng khung
 * Chạy: node scripts/pw-pro6.cjs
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

/** ISO hôm nay — LOG #055: tính động, KHÔNG hardcode ngày (trôi ngày làm suite sai). */
const TODAY = (() => {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
})();

async function idbEvents(p) {
  return p.evaluate(async () => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const all = await new Promise((res) => { const tx = db.transaction('events', 'readonly'); const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all.filter((e) => !e.deleted).map((e) => ({ title: e.title, start: e.start, end: e.end }));
  });
}

async function openTimeGrid(p) {
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
  await sleep(400);
  const grid = await p.locator('.tg-grid').boundingBox();
  return grid;
}

/** y = phút trong ngày → clientY trong viewport */
const minY = (grid, min) => grid.y + (min / 60) * 56;

(async () => {
  const b = await chromium.launch();

  // ==== 22a: chạm ô trống 10:00 → editor 10:00–11:00 ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    const grid = await openTimeGrid(p);
    await p.touchscreen.tap(grid.x + grid.width / 2, minY(grid, 600)); // 10:00
    await sleep(600);
    const sheetOpen = await p.locator('.sheet').count();
    const startTime = await p.locator('.sheet input[type="time"]').first().inputValue().catch(() => 'x');
    const endTime = await p.locator('.sheet input[type="time"]').nth(1).inputValue().catch(() => 'x');
    await p.locator('.sheet input.input').first().fill('PRO6 Tap');
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(800);
    const rows = await idbEvents(p);
    const ev = rows.find((r) => r.title === 'PRO6 Tap');
    check('PRO-E2E-22a', 'chạm ô trống → editor 10:00–11:00 → lưu block 10:00', sheetOpen > 0 && startTime === '10:00' && endTime === '11:00' && ev?.start === `${TODAY}T10:00`, `t=${startTime}-${endTime} ev=${ev?.start}`);
    await p.context().close();
  }

  // ==== 22b+22c: resize mép dưới / mép trên ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await sleep(400);
    await p.locator('.sheet input.input').first().fill('PRO6 Resize');
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(800);
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    const cdp = await p.context().newCDPSession(p);
    const grid = await p.locator('.tg-grid').boundingBox();

    // kéo mép DƯỚI +1h (56px): handle-bottom nằm ~8px trên mép dưới block
    let block = await p.locator('[data-testid="tg-block"]').first().boundingBox();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: block.x + block.width / 2, y: block.y + block.height - 8, id: 1 }] });
    await sleep(100);
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: block.x + block.width / 2, y: block.y + block.height - 8 + (56 * i) / 8, id: 1 }] });
    await sleep(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(1500);
    let rows = await idbEvents(p);
    const afterB = rows.find((r) => r.title === 'PRO6 Resize');
    check('PRO-E2E-22b', 'kéo mép dưới +1h → end 11:00', afterB?.end === `${TODAY}T11:00`, `end=${afterB?.end}`);

    // kéo mép TRÊN -1h: handle-top nằm ~8px dưới mép trên
    block = await p.locator('[data-testid="tg-block"]').first().boundingBox();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: block.x + block.width / 2, y: block.y + 8, id: 1 }] });
    await sleep(100);
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: block.x + block.width / 2, y: block.y + 8 - (56 * i) / 8, id: 1 }] });
    await sleep(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(1500);
    rows = await idbEvents(p);
    const afterC = rows.find((r) => r.title === 'PRO6 Resize');
    // sau 22b block 09:00–11:00; kéo mép trên -1h → 08:00–11:00 (mép dưới giữ)
    check('PRO-E2E-22c', 'kéo mép trên -1h → start 08:00 (end 11:00 giữ)', afterC?.start === `${TODAY}T08:00` && afterC?.end === `${TODAY}T11:00`, `s=${afterC?.start} e=${afterC?.end}`);
    await p.context().close();
  }

  // ==== 22d: kéo block → toast + Hoàn tác ====
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await sleep(400);
    await p.locator('.sheet input.input').first().fill('PRO6 Undo');
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(800);
    await p.locator('.seg.cal-switch .seg-item', { hasText: 'Khối giờ' }).click();
    await sleep(400);
    const cdp = await p.context().newCDPSession(p);
    const block = await p.locator('[data-testid="tg-block"]').first().boundingBox();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: block.x + block.width / 2, y: block.y + block.height / 2, id: 1 }] });
    await sleep(100);
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: block.x + block.width / 2, y: block.y + block.height / 2 + (56 * i) / 8, id: 1 }] });
    await sleep(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(800);
    const toast = await p.locator('[data-testid="undo-toast"]').count();
    const rows1 = await idbEvents(p);
    const moved = rows1.find((r) => r.title === 'PRO6 Undo');
    await p.locator('.undo-toast-btn').click();
    await sleep(1000);
    const rows2 = await idbEvents(p);
    const restored = rows2.find((r) => r.title === 'PRO6 Undo');
    check('PRO-E2E-22d', 'kéo → toast hiện; Hoàn tác → về 09:00', toast > 0 && moved?.start === `${TODAY}T10:00` && restored?.start === `${TODAY}T09:00`, `moved=${moved?.start} restored=${restored?.start}`);
    await p.context().close();
  }

  // ==== 22e: chuột kéo ô trống 1h30 → editor khung 10:00–11:30 ====
  // (grid.y=189 → vùng nhìn thấy ≤ ~700 phút sau trừ bottom-nav 844px)
  {
    const p = await b.newContext({ viewport: { width: 390, height: 900 } }).then((c) => c.newPage());
    const grid = await openTimeGrid(p);
    await p.mouse.move(grid.x + grid.width / 2, minY(grid, 600)); // 10:00
    await p.mouse.down();
    for (let i = 1; i <= 8; i++) await p.mouse.move(grid.x + grid.width / 2, minY(grid, 600 + (90 * i) / 8));
    await p.mouse.up();
    await sleep(600);
    const startTime = await p.locator('.sheet input[type="time"]').first().inputValue().catch(() => 'x');
    const endTime = await p.locator('.sheet input[type="time"]').nth(1).inputValue().catch(() => 'x');
    check('PRO-E2E-22e', 'chuột kéo ô trống → editor 10:00–11:30', startTime === '10:00' && endTime === '11:30', `t=${startTime}-${endTime}`);
    await p.context().close();
  }

  await b.close();
  const fails = results.filter((r) => !r.pass);
  console.log(`\n==== PW-PRO6: ${results.length - fails.length}/${results.length} PASS ====`);
  if (fails.length > 0) {
    fails.forEach((f) => console.log(`  FAILED: ${f.id} ${f.desc}`));
    process.exit(1);
  }
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
