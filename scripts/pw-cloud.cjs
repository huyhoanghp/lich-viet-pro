/**
 * P5 E2E — Cloud backup (Phase 5.1–5.3, LOG #037).
 * Chạy với Firebase Emulator Suite (auth 9099 + firestore 8080, project demo-lich):
 *   npx firebase-tools emulators:start --only auth,firestore --project demo-lich
 * Kịch bản:
 *   CLD-E2E-01: card "Sao lưu đám mây" hiển thị trong Cài đặt
 *   CLD-E2E-02: dán config → Lưu → "Đã lưu"
 *   CLD-E2E-03: đăng nhập Google (popup emulator) → pill hiện email
 *   CLD-E2E-04: tạo sự kiện → Sao lưu ngay → danh sách có bản backup
 *   CLD-E2E-05: backup lại khi không đổi → "bỏ qua" (dedupe theo checksum nội dung)
 *   CLD-E2E-06: MÁY MỚI (xóa IndexedDB) → đăng nhập lại → còn thấy backup cũ trên cloud
 *   CLD-E2E-07: Khôi phục → dữ liệu sự kiện quay lại
 */

const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

const BASE = 'http://localhost:4173/lich-viet-pro/';
const TITLE = 'Họp cloud backup test';
const EMAIL = 'nd@test.vn';
const DEMO_CONFIG = JSON.stringify({
  apiKey: 'demo-api-key',
  authDomain: 'demo-lich.firebaseapp.com',
  projectId: 'demo-lich',
  appId: '1:1:web:demoapp',
});

const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function wipeDevice(page) {
  await page.evaluate(async () => {
    const dbs = await indexedDB.databases();
    for (const d of dbs) {
      if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; });
    }
    localStorage.clear();
  });
}

async function configureAndSignIn(page) {
  await page.goto(BASE + '#/settings', { waitUntil: 'load' });
  await page.evaluate(() => window.localStorage.setItem('firebase-emulator', '1'));
  await page.reload({ waitUntil: 'load' });
  await sleep(1500);

  await page.locator('.cloud-config-row textarea').fill(DEMO_CONFIG);
  await page.locator('.cloud-config-row button').click();
  await sleep(400);
  check('CLD-E2E-02', 'Dán config → Lưu → "Đã lưu"', (await page.locator('.cloud-config-row button').textContent())?.includes('Đã lưu') === true);

  const popupPromise = page.waitForEvent('popup', { timeout: 15000 });
  await page.locator('.cloud-actions button.primary').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await popup.waitForTimeout(800);
  // Emulator: trang chọn tài khoản Google — thêm tài khoản giả lập mới
  const addBtn = popup.locator(':text("Add new account")').first();
  await addBtn.waitFor({ timeout: 10000 });
  await addBtn.click();
  await popup.waitForTimeout(500);
  const emailInput = popup.locator('#email-input');
  await emailInput.waitFor({ timeout: 10000 });
  await emailInput.fill(EMAIL);
  await popup.locator('button:has-text("Sign in with Google")').first().click();
  await popup.waitForEvent('close', { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const pill = await page.locator('.cloud-backup .pill').textContent();
  check('CLD-E2E-03', 'Đăng nhập Google (emulator) → pill hiện email', pill?.includes(EMAIL) === true, `pill="${pill?.trim()}"`);
}

async function countEventsByTitle(page, title) {
  return page.evaluate(async (t) => {
    const req = indexedDB.open('lich-viet-pro');
    const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
    const tx = db.transaction('events', 'readonly');
    const all = await new Promise((res) => { const r = tx.objectStore('events').getAll(); r.onsuccess = () => res(r.result); });
    db.close();
    return all.filter((e) => e.title === t && !e.deleted).length;
  }, title);
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });

  // ==== CLD-E2E-01: card hiển thị ====
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await p.evaluate(() => window.localStorage.setItem('firebase-emulator', '1'));
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  const cardCount = await p.locator('.cloud-backup').count();
  const label = await p.locator('.section-label').allTextContents();
  check('CLD-E2E-01', 'Card "Sao lưu đám mây" hiển thị', cardCount === 1 && label.some((l) => l.includes('Sao lưu đám mây')), `cards=${cardCount}`);

  // ==== CLD-E2E-02/03: config + đăng nhập ====
  await configureAndSignIn(p);

  // ==== CLD-E2E-04: tạo sự kiện → sao lưu ngay ====
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1800);
  await p.locator('.vp-active .fab').click();
  await p.locator('.sheet input.input').first().fill(TITLE);
  await p.locator('.sheet-actions .btn.primary').click();
  await sleep(800);

  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('.cloud-actions button.primary').click();
  await sleep(4000);
  let msg = await p.locator('.cloud-backup .form-error').textContent().catch(() => '');
  const rows = await p.locator('.cloud-backup-row').count();
  check('CLD-E2E-04', 'Sao lưu ngay → danh sách có bản backup', (msg?.includes('Đã sao lưu') || msg?.includes('bỏ qua')) && rows >= 1, `msg="${msg?.trim()}" rows=${rows}`);

  // ==== CLD-E2E-05: dedupe ====
  await p.locator('.cloud-actions button.primary').click();
  await sleep(4000);
  msg = await p.locator('.cloud-backup .form-error').textContent().catch(() => '');
  check('CLD-E2E-05', 'Backup lại không đổi → "bỏ qua" (dedupe)', msg?.includes('bỏ qua') === true, `msg="${msg?.trim()}"`);

  // ==== CLD-E2E-06: MÁY MỚI ====
  await wipeDevice(p);
  await configureAndSignIn(p);
  await sleep(1500);
  const rows2 = await p.locator('.cloud-backup-row').count();
  check('CLD-E2E-06', 'Máy mới (xóa IDB) → đăng nhập lại → thấy backup cũ trên cloud', rows2 >= 1, `rows=${rows2}`);

  // ==== CLD-E2E-07: khôi phục ====
  await p.locator('.cloud-backup-row').first().locator('button').click();
  await sleep(500);
  const sheetVisible = await p.locator('.confirm-sheet').count();
  await p.locator('.confirm-sheet .btn.danger').click();
  await sleep(5000);
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(2500);
  const evCount = await countEventsByTitle(p, TITLE);
  check('CLD-E2E-07', 'Khôi phục → sự kiện quay lại', sheetVisible === 1 && evCount >= 1, `sheet=${sheetVisible} events=${evCount}`);

  await p.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/cloud-final.png' });
  await b.close();

  const pass = results.filter((r) => r.pass).length;
  console.log(`\n== P5 CLOUD E2E: ${pass} pass, ${results.length - pass} fail ==`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
