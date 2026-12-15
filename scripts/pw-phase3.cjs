/* Kiểm tra live Phase 3 (ad-hoc) — EVT-LIVE-01..08 — chạy sau `npx vite preview --port 4173` */
const { chromium } = require('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const results = [];
  const check = (id, name, ok, extra = '') =>
    results.push({ id, name, ok, extra });

  await page.goto('http://localhost:4173/lich-viet-pro/#/calendar', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);

  // EVT-LIVE-01: FAB hiển thị trên trang Lịch
  const fab = page.locator('.vp-active .fab');
  check('EVT-LIVE-01', 'FAB hiển thị', (await fab.count()) === 1);

  // EVT-LIVE-02: tap FAB → Event Editor mở với các section
  await fab.click();
  await page.waitForTimeout(400);
  const sheetTitle = await page.locator('.sheet-title').innerText().catch(() => '');
  const sections = await page.locator('.sheet .section-label').count();
  check('EVT-LIVE-02', 'Event Editor mở', /Tạo sự kiện/.test(sheetTitle) && sections >= 4, `sections=${sections}`);

  // EVT-LIVE-03: tạo sự kiện đơn hôm nay → lưu → hiện trong Day view
  await page.locator('.sheet input.input').first().fill('Họp live test');
  await page.locator('.sheet-actions .btn.primary').click();
  await page.waitForTimeout(600);
  await page.getByRole('tab', { name: 'Ngày' }).click();
  await page.waitForTimeout(500);
  const dayEvents = await page.locator('.day-view .event-item').count();
  const hasEvent = await page.locator('.day-view .event-item', { hasText: 'Họp live test' }).count();
  check('EVT-LIVE-03', 'Sự kiện vừa tạo hiện trong DayView', dayEvents >= 1 && hasEvent === 1, `events=${dayEvents}`);

  // EVT-LIVE-04: sự kiện lặp hằng ngày → chấm event trên Month grid (compact mặc định)
  await page.getByRole('tab', { name: 'Tháng' }).click();
  await page.waitForTimeout(400);
  const monthDots = await page.locator('.cal-day .event-dot').count();
  check('EVT-LIVE-04', 'Chấm sự kiện trên MonthView (compact)', monthDots >= 1, `dots=${monthDots}`);

  // EVT-LIVE-05: EventDetail mở khi tap sự kiện trong DayView
  await page.getByRole('tab', { name: 'Ngày' }).click();
  await page.waitForTimeout(400);
  await page.locator('.day-view .event-item').first().click();
  await page.waitForTimeout(400);
  const detailTitle = await page.locator('.sheet-title').innerText().catch(() => '');
  check('EVT-LIVE-05', 'EventDetailSheet mở', /Chi tiết sự kiện/.test(detailTitle), detailTitle);
  await page.locator('.icon-btn[aria-label="Đóng"]').click();
  await page.waitForTimeout(300);

  // EVT-LIVE-06: tạo sự kiện âm lịch (rằm tháng Giêng = 03/03/2026 dương) → hiện đúng ngày
  await page.locator('.vp-active .fab').click();
  await page.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await page.waitForTimeout(400);
  await page.locator('.sheet input.input').first().fill('Rằm tháng Giêng test');
  // chuyển sang Âm lịch
  await page.locator('.sheet .seg .seg-item', { hasText: 'Âm lịch' }).click();
  await page.waitForTimeout(200);
  // ngày âm 15 tháng 1 — set lunarDay=15, lunarMonth=1
  const dayInput = page.locator('.sheet input[type="number"]').first();
  await dayInput.fill('15');
  const monthInput = page.locator('.sheet input[type="number"]').nth(1);
  await monthInput.fill('1');
  await page.locator('.sheet-actions .btn.primary').click();
  await page.waitForTimeout(600);
  // Month view đang là 12/2026 → chuyển sang 03/2026 bằng nút prev ×9
  await page.getByRole('tab', { name: 'Tháng' }).click();
  await page.waitForTimeout(300);
  for (let i = 0; i < 9; i++) {
    await page.locator('.cal-period-nav .icon-btn').first().click();
    await page.waitForTimeout(120);
  }
  const mar3 = page.locator('.cal-day[aria-label*="3/3/2026"]');
  const mar3Dots = await mar3.locator('.event-dot').count();
  check('EVT-LIVE-06', 'Sự kiện âm 15/1 hiện đúng 03/03/2026 (rằm Giêng)', mar3Dots >= 1, `dots=${mar3Dots}`);

  // EVT-LIVE-07: Tasks CRUD
  await page.goto('http://localhost:4173/lich-viet-pro/#/tasks', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.locator('.task-compose input.input').first().fill('Mua hoa Tet');
  await page.locator('.task-compose .btn.primary').click();
  await page.waitForTimeout(500);
  const taskCount = await page.locator('.task-item').count();
  check('EVT-LIVE-07', 'Thêm task → hiện trong danh sách', taskCount >= 1, `tasks=${taskCount}`);

  // EVT-LIVE-08: persist sau reload (IndexedDB)
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const taskAfterReload = await page.locator('.task-item', { hasText: 'Mua hoa Tet' }).count();
  await page.goto('http://localhost:4173/lich-viet-pro/#/calendar', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.getByRole('tab', { name: 'Ngày' }).click();
  await page.waitForTimeout(500);
  const eventAfterReload = await page.locator('.day-view .event-item', { hasText: 'Họp live test' }).count();
  check('EVT-LIVE-08', 'Dữ liệu giữ nguyên sau reload (IndexedDB)', taskAfterReload === 1 && eventAfterReload === 1, `task=${taskAfterReload} event=${eventAfterReload}`);

  const pass = results.filter((r) => r.ok).length;
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.id} — ${r.name}${r.extra ? ' | ' + r.extra : ''}`);
  }
  console.log(`\n${pass}/${results.length} passed`);
  await browser.close();
  process.exit(pass === results.length ? 0 : 1);
})();
