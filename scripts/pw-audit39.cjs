/* pw-audit39 (LOG #039-6): audit toàn trình — quét lỗi render/interaction trên mọi luồng chính */
const path = require('path');
const { chromium } = require('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core');

const BASE = 'http://localhost:4173';
let passed = 0;
const failures = [];
const pageErrors = [];
function check(id, ok, detail = '') {
  if (ok) { passed++; console.log(`PASS ${id} ${detail}`); }
  else { failures.push(id); console.log(`FAIL ${id} ${detail}`); }
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true });
  page.on('pageerror', (e) => pageErrors.push(`${e.message}`));
  await page.goto(`${BASE}/lich-viet-pro/`, { waitUntil: 'load' });
  await page.waitForTimeout(2500);

  // A1. Dashboard tải + agenda/quick actions
  check('AU-01 dashboard tải', await page.locator('.bottom-nav').isVisible());
  const dashErrs0 = pageErrors.length;

  // A2. Calendar 4 view + chọn ngày
  await page.locator('.bottom-nav a[href$="calendar"]').click();
  await page.waitForTimeout(800);
  for (const v of ['Ngày', 'Tuần', 'Tháng', 'Năm']) {
    await page.locator('.seg.cal-switch .seg-item', { hasText: v }).first().click();
    await page.waitForTimeout(400);
  }
  await page.locator('.seg.cal-switch .seg-item', { hasText: 'Tháng' }).first().click();
  await page.waitForTimeout(400);
  check('AU-02 4 view lịch không văng', (await page.locator('.bottom-nav').isVisible()) && pageErrors.length === dashErrs0);
  await page.locator('.month-grid .cal-cell').nth(10).click();
  await page.waitForTimeout(500);

  // A3. Tạo event chi tiết (giờ + nhắc + màu + ghi chú) → lưu
  await page.locator('.fab:visible').first().click();
  await page.waitForTimeout(600);
  await page.locator('#ev-title').fill('Audit event A3');
  await page.locator('.sheet .chip', { hasText: '30 phút' }).first().click().catch(() => {});
  await page.locator('.sheet .color-dot').nth(2).click().catch(() => {});
  await page.locator('#ev-notes').fill('ghi chú audit').catch(() => {});
  await page.locator('.sheet .btn.primary').click();
  await page.waitForTimeout(900);
  check('AU-03 tạo event đầy đủ thuộc tính', !(await page.locator('.sheet').isVisible()));

  // A4. Sửa event từ panel (bấm vào ngày → event item → Sửa)
  await page.locator('.event-item, .selected-day-panel .event-item').first().click();
  await page.waitForTimeout(600);
  const detailOpen = await page.locator('.sheet, [role="dialog"]').last().isVisible().catch(() => false);
  check('AU-04 chi tiết event mở', detailOpen);
  // Bấm Sửa nếu có — CHỐT: nút Sửa nằm trong sheet chi tiết (.sheet .btn.primary);
  // locator toàn trang sẽ bắt nhầm nút "Sửa" của CategoriesSection (Settings ẩn
  // trong pager ngang — 9A) gây timeout click (log #045).
  const editBtn = page.locator('.sheet .btn.primary', { hasText: /Sửa|Edit/ }).first();
  if (await editBtn.isVisible().catch(() => false)) {
    await editBtn.click();
    await page.waitForTimeout(500);
    await page.locator('#ev-title').fill('Audit event A3 sửa');
    await page.locator('.sheet .btn.primary').click();
    await page.waitForTimeout(900);
  }
  const bodyA4 = await page.locator('body').textContent();
  check('AU-05 sửa event OK', /Audit event A3 sửa/.test(bodyA4 ?? ''));

  // A5. Xóa event
  await page.locator('.event-item, .selected-day-panel .event-item').first().click();
  await page.waitForTimeout(500);
  const delBtn = page.locator('.sheet button', { hasText: /Xóa|Delete/ }).last();
  if (await delBtn.isVisible().catch(() => false)) {
    await delBtn.click();
    await page.waitForTimeout(400);
    // confirm sheet nếu có
    const confirmBtn = page.locator('.confirm-sheet button, [role="dialog"] button', { hasText: /Xóa|Delete/ }).last();
    if (await confirmBtn.isVisible().catch(() => false)) {
      await confirmBtn.click();
      await page.waitForTimeout(600);
    }
  }
  check('AU-06 xóa event không văng', await page.locator('.bottom-nav').isVisible());

  // A6. Tasks: tạo + tick
  await page.locator('.bottom-nav a[href$="tasks"]').click();
  await page.waitForTimeout(700);
  const taskInput = page.locator('.task-input input, input[type="text"]').first();
  if (await taskInput.isVisible().catch(() => false)) {
    await taskInput.fill('Audit task');
    await taskInput.press('Enter');
    await page.waitForTimeout(500);
  }
  check('AU-07 tasks không văng', await page.locator('.bottom-nav').isVisible());

  // A7. Agenda
  await page.locator('.bottom-nav a[href$="agenda"]').click();
  await page.waitForTimeout(700);
  check('AU-08 agenda không văng', await page.locator('.bottom-nav').isVisible());

  // A8. Đổi ngôn ngữ EN → mọi tab không văng → đổi lại VI
  await page.locator('.bottom-nav a[href$="settings"]').click();
  await page.waitForTimeout(700);
  const langBtn = page.locator('.settings-card .seg-item', { hasText: /English/ }).first();
  if (await langBtn.isVisible().catch(() => false)) {
    await langBtn.click();
    await page.waitForTimeout(700);
  }
  let enOk = true;
  for (const idx of [0, 1, 2, 3]) {
    await page.locator('.bottom-nav a, .bottom-nav button').nth(idx).click();
    await page.waitForTimeout(400);
    if (!(await page.locator('.bottom-nav').isVisible())) enOk = false;
  }
  check('AU-09 EN mọi tab không văng', enOk);
  await page.locator('.bottom-nav a[href$="settings"]').click();
  await page.waitForTimeout(500);
  const viBtn = page.locator('.settings-card .seg-item', { hasText: /Tiếng Việt/ }).first();
  if (await viBtn.isVisible().catch(() => false)) {
    await viBtn.click();
    await page.waitForTimeout(500);
  }

  // A9. Theme dark → lịch
  const darkBtn = page.locator('.settings-card .seg-item', { hasText: /Tối|Dark/ }).first();
  if (await darkBtn.isVisible().catch(() => false)) {
    await darkBtn.click();
    await page.waitForTimeout(500);
  }
  await page.locator('.bottom-nav a[href$="calendar"]').click();
  await page.waitForTimeout(500);
  check('AU-10 dark mode lịch không văng', await page.locator('.bottom-nav').isVisible());
  const lightBtn = page.locator('.bottom-nav a[href$="settings"]');
  await lightBtn.click();
  await page.waitForTimeout(400);
  // Phase D: Backup-Restore card ở tab Nâng cao — set-adv trước khi export (bấm 2 lần an toàn)
  const advSeg = page.locator('[data-testid="set-adv"]');
  if (await advSeg.isVisible().catch(() => false)) {
    await advSeg.click();
    await page.waitForTimeout(400);
  }
  const sysBtn = page.locator('.settings-card .seg-item', { hasText: /Hệ thống|System/ }).first();
  if (await sysBtn.isVisible().catch(() => false)) {
    await sysBtn.click();
    await page.waitForTimeout(300);
  }

  // A10. Backup export file (label riêng "Sao lưu ra file" — LOG #039-1)
  const backupRow = page.locator('button, .btn', { hasText: /Sao lưu ra file|Back up to file/ }).first();
  const dl = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
  if (await backupRow.isVisible().catch(() => false)) await backupRow.click();
  const download = await dl;
  check('AU-11 export backup tải được file', download !== null);

  // Tổng kết lỗi trang bắt được
  check('AU-12 KHÔNG có pageerror nào trong toàn phiên', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

  console.log(`\nAUDIT39: ${passed} passed, ${failures.length} failed`);
  await browser.close();
  process.exit(failures.length ? 1 : 0);
})().catch((e) => { console.error('SCRIPT FAIL:', e.message); process.exit(1); });
