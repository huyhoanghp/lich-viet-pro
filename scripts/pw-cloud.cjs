/**
 * P5 E2E — Cloud backup (Phase 5.1–5.3, LOG #037; thiết kế lại LOG #040).
 * Chạy với Firebase Emulator Suite (auth 9099 + firestore 8080, project demo-lich):
 *   npx firebase-tools emulators:start --only auth,firestore --project demo-lich
 * Kịch bản:
 *   CLD-E2E-01: card "Sao lưu đám mây" hiển thị trong Cài đặt
 *   CLD-E2E-02: UI gọn — không còn hàng dán config
 *   CLD-E2E-03: đăng nhập Google (popup emulator) → pill hiện email
 *   CLD-E2E-04: tạo sự kiện → Sao lưu ngay → danh sách có bản "Lưu tay"
 *   CLD-E2E-05: "Sao lưu ngay" lần 2 → tạo thêm bản LƯU TAY (manual luôn snapshot)
 *   CLD-E2E-06: tạo sự kiện → 30s debounce → auto backup → 1 bản "Tự động"
 *   CLD-E2E-07: tạo sự kiện nữa → auto backup ghi ĐÈ → vẫn đúng 1 bản "Tự động"
 *   CLD-E2E-08: 6 lần "Sao lưu ngay" → prune giữ ≤5 bản lưu tay
 *   CLD-E2E-09: MÁY MỚI (xóa IndexedDB) → đăng nhập lại → còn thấy backup cũ
 *   CLD-E2E-10: Khôi phục → dữ liệu sự kiện quay lại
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

  // Phase C: card cloud nằm ở tab Nâng cao
  await page.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  // LOG #039-1: config NỘI TẠI — UI không còn textarea dán JSON nữa
  check('CLD-E2E-02', 'UI gọn — không còn hàng dán config', (await page.locator('.cloud-config-row textarea').count()) === 0);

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
  const pill = await page.locator('.cloud-status-row .pill').first().textContent();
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
  // Reset Firestore emulator (data lần chạy trước làm sai lệch đếm rows/prune)
  await fetch('http://127.0.0.1:8080/emulator/v1/projects/lich-viet-pro-517123/databases/(default)/documents', { method: 'DELETE' }).catch(() => {});

  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });

  // ==== CLD-E2E-01: card hiển thị ====
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await p.evaluate(() => window.localStorage.setItem('firebase-emulator', '1'));
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  // Phase C: tab Nâng cao trước khi đếm card cloud
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const cardCount = await p.locator('.cloud-backup').count();
  const label = await p.locator('.section-label').allTextContents();
  check('CLD-E2E-01', 'Card "Sao lưu đám mây" hiển thị', cardCount === 1 && label.some((l) => l.includes('Sao lưu đám mây')), `cards=${cardCount}`);

  // ==== CLD-E2E-02/03: config + đăng nhập ====
  await configureAndSignIn(p);

  // ==== CLD-E2E-04: tạo sự kiện → sao lưu ngay ====
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(1800);
  await p.locator('.vp-active .fab').click();
  await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await p.locator('.sheet input.input').first().fill(TITLE);
  await p.locator('.sheet-actions .btn.primary').click();
  await sleep(800);

  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1500);
  // Phase C: tab Nâng cao
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  await p.locator('.cloud-actions button.primary').click();
  await sleep(4000);
  let msg = await p.locator('.cloud-backup .form-error').textContent().catch(() => '');
  let rows = await p.locator('.cloud-backup-row').count();
  const manualLabels = await p.locator('.cloud-backup-row', { hasText: 'Lưu tay' }).count();
  check(
    'CLD-E2E-04',
    'Sao lưu ngay → danh sách có bản "Lưu tay"',
    msg?.includes('Đã sao lưu') === true && rows >= 1 && manualLabels >= 1,
    `msg="${msg?.trim()}" rows=${rows} manual=${manualLabels}`,
  );

  // ==== CLD-E2E-05: manual lần 2 → luôn tạo snapshot mới ====
  await p.locator('.cloud-actions button.primary').click();
  await sleep(4000);
  msg = await p.locator('.cloud-backup .form-error').textContent().catch(() => '');
  const rows5 = await p.locator('.cloud-backup-row').count();
  check(
    'CLD-E2E-05',
    'Sao lưu ngay lần 2 → tạo thêm bản LƯU TAY (manual luôn snapshot)',
    msg?.includes('Đã sao lưu') === true && rows5 === rows + 1,
    `msg="${msg?.trim()}" rows=${rows5}`,
  );

  // Helper: tạo sự kiện qua FAB calendar
  async function createEvent(title) {
    await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
    await sleep(1500);
    await p.locator('.vp-active .fab').click();
    await p.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
    await p.locator('.sheet input.input').first().fill(title);
    await p.locator('.sheet-actions .btn.primary').click();
    await sleep(800);
    await p.goto(BASE + '#/settings', { waitUntil: 'load' });
    await sleep(1200);
    await p.locator('[data-testid="set-adv"]').click(); // Phase C
    await sleep(300);
  }

  // ==== CLD-E2E-06: auto backup lần 1 (debounce 30s) → 1 bản "Tự động" ====
  await createEvent('Tự động một');
  await sleep(35000); // đợi debounce 30s + chạy
  await p.reload({ waitUntil: 'load' }); // danh sách chỉ load lúc mount — reload để thấy bản auto
  await sleep(1500);
  await p.locator('[data-testid="set-adv"]').click(); // Phase C: reload → tab về Cơ bản
  await sleep(400);
  const autoRows1 = await p.locator('.cloud-backup-row', { hasText: 'Tự động' }).count();
  check('CLD-E2E-06', 'Auto backup lần 1 → xuất hiện 1 bản "Tự động"', autoRows1 === 1, `autoRows=${autoRows1}`);

  // ==== CLD-E2E-07: auto lần 2 (nội dung đổi) → GHI ĐÈ, vẫn 1 bản "Tự động" ====
  await createEvent('Tự động hai');
  await sleep(35000);
  await p.reload({ waitUntil: 'load' });
  await sleep(1500);
  await p.locator('[data-testid="set-adv"]').click(); // Phase C: reload → tab về Cơ bản
  await sleep(400);
  const autoRows2 = await p.locator('.cloud-backup-row', { hasText: 'Tự động' }).count();
  check('CLD-E2E-07', 'Auto lần 2 → GHI ĐÈ bản auto (vẫn đúng 1)', autoRows2 === 1, `autoRows=${autoRows2}`);

  // ==== CLD-E2E-08: 6 lần manual → prune giữ ≤5 bản lưu tay ====
  for (let i = 0; i < 6; i++) {
    await p.locator('.cloud-actions button.primary').click();
    await sleep(2500);
  }
  await sleep(2000);
  const rows8 = await p.locator('.cloud-backup-row').count();
  const manualRows8 = await p.locator('.cloud-backup-row', { hasText: 'Lưu tay' }).count();
  check(
    'CLD-E2E-08',
    '6 lần lưu tay → prune giữ ≤5 bản LƯU TAY (+1 auto)',
    manualRows8 <= 5 && rows8 === manualRows8 + autoRows2,
    `rows=${rows8} manual=${manualRows8} auto=${autoRows2}`,
  );

  // ==== CLD-E2E-09: MÁY MỚI ====
  await wipeDevice(p);
  await configureAndSignIn(p);
  await sleep(1500);
  const rows2 = await p.locator('.cloud-backup-row').count();
  check('CLD-E2E-09', 'Máy mới (xóa IDB) → đăng nhập lại → thấy backup cũ trên cloud', rows2 >= 1, `rows=${rows2}`);

  // ==== CLD-E2E-10: khôi phục ====
  await p.locator('.cloud-backup-row').first().locator('button', { hasText: 'Khôi phục' }).click();
  await sleep(500);
  const sheetVisible = await p.locator('.confirm-sheet').count();
  await p.locator('.confirm-sheet .btn.danger').click();
  await sleep(5000);
  await p.goto(BASE + '#/calendar', { waitUntil: 'load' });
  await sleep(2500);
  const evCount = await countEventsByTitle(p, TITLE);
  check('CLD-E2E-10', 'Khôi phục → sự kiện quay lại', sheetVisible === 1 && evCount >= 1, `sheet=${sheetVisible} events=${evCount}`);

  // ==== CLD-E2E-12 (LOG #066): xoá vĩnh viễn 1 backup trên đám mây ====
  await p.goto(BASE + '#/settings', { waitUntil: 'load' });
  await sleep(1500);
  await p.locator('[data-testid="set-adv"]').click();
  await sleep(400);
  const delBtns = await p.locator('.cloud-backup-del').count();
  const before12 = await p.locator('.cloud-backup-row').count();
  if (delBtns > 0) {
    await p.locator('.cloud-backup-row').first().locator('.cloud-backup-del').click();
    await sleep(400);
    const delSheet = await p.locator('.confirm-sheet').count();
    await p.locator('.confirm-sheet .btn.danger').click();
    await sleep(4000);
    const after12 = await p.locator('.cloud-backup-row').count();
    check('CLD-E2E-12', 'Nút 🗑 → confirm → backup bị xoá khỏi danh sách (Firestore emulator)', delSheet === 1 && after12 === before12 - 1, `before=${before12} after=${after12}`);
  } else {
    check('CLD-E2E-12', 'Nút 🗑 → confirm → backup bị xoá khỏi danh sách (Firestore emulator)', false, `delBtns=0 rows=${before12}`);
  }

  await p.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/cloud-final.png' });
  await b.close();

  const pass = results.filter((r) => r.pass).length;
  console.log(`\n== P5 CLOUD E2E: ${pass} pass, ${results.length - pass} fail ==`);
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
