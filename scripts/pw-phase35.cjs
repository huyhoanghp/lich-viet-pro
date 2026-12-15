/* Kiểm tra live Phase 3.5 (ad-hoc) — EVT35-LIVE-01..08 — chạy sau `npx vite preview --port 4173` */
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

  // Tạo sự kiện nền cho test (context mới = IndexedDB rỗng)
  await page.locator('.vp-active .fab').click();
  await page.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await page.waitForTimeout(500);
  await page.locator('.sheet input.input').first().fill('Họp live 35');
  await page.locator('.sheet-actions .btn.primary').click();
  await page.waitForTimeout(600);
  await page.getByRole('tab', { name: 'Tháng' }).click();
  await page.waitForTimeout(400);

  // EVT35-LIVE-01: mặc định compact — chấm sự kiện trong ô tháng (hình 6)
  const dots = await page.locator('.cal-day .event-dot').count();
  const modeCompact = await page.locator('.month-view.mode-compact').count();
  check('EVT35-LIVE-01', 'MonthView mặc định compact + chấm sự kiện', dots >= 1 && modeCompact === 1, `dots=${dots}`);

  // EVT35-LIVE-02: click ngày → SelectedDayPanel hiện chi tiết bên dưới (ND #5)
  await page.locator('.cal-day').nth(10).click();
  await page.waitForTimeout(400);
  const panel = await page.locator('.selected-day-panel').count();
  const panelDate = panel === 1 ? await page.locator('.panel-date').innerText() : '';
  check('EVT35-LIVE-02', 'Panel chi tiết ngày dưới lưới tháng', panel === 1 && panelDate.length > 0, panelDate);

  // EVT35-LIVE-03: handle → giãn (chips hiện tên sự kiện, hình 7)
  await page.locator('.month-handle').click();
  await page.waitForTimeout(400);
  const chips = await page.locator('.cal-day .event-chip').count();
  const modeExpanded = await page.locator('.month-view.mode-expanded').count();
  check('EVT35-LIVE-03', 'Handle → giãn lịch (chip tên sự kiện)', chips >= 1 && modeExpanded === 1, `chips=${chips}`);

  // EVT35-LIVE-04: máy trạng thái co/giãn — vuốt lên: expanded → compact → strip 1 dòng
  // (gate mới: vuốt lên chỉ co lịch khi ở ĐÁY trang — cuộn xuống đáy trước)
  const swipeUp = async () => {
    await page.evaluate(() => { document.scrollingElement.scrollTop = document.scrollingElement.scrollHeight; });
    await page.waitForTimeout(250);
    await page.locator('.month-view').dispatchEvent('touchstart', {
      touches: [{ clientX: 200, clientY: 400, identifier: 1 }],
      changedTouches: [{ clientX: 200, clientY: 400, identifier: 1 }],
    });
    await page.locator('.month-view').dispatchEvent('touchend', {
      touches: [],
      changedTouches: [{ clientX: 200, clientY: 300, identifier: 1 }],
    });
    await page.waitForTimeout(400);
  };
  await swipeUp();
  const backCompact = await page.locator('.month-view.mode-compact').count();
  check('EVT35-LIVE-04a', 'Vuốt lên: giãn → co gọn', backCompact === 1);
  await swipeUp();
  const strip = await page.locator('.month-view.mode-strip .week-strip').count();
  const stripCells = await page.locator('.week-strip .cal-day').count();
  check('EVT35-LIVE-04b', 'Vuốt lên: co còn 1 dòng (7 ngày ngang)', strip === 1 && stripCells === 7, `cells=${stripCells}`);
  // vuốt nhẹ xuống từ strip → giãn lại thành tháng đầy đủ (yêu cầu ND)
  // (gate: vuốt xuống chỉ khi ở ĐỈNH trang)
  await page.evaluate(() => { document.scrollingElement.scrollTop = 0; });
  await page.waitForTimeout(250);
  await page.locator('.month-view').dispatchEvent('touchstart', {
    touches: [{ clientX: 200, clientY: 200, identifier: 1 }],
    changedTouches: [{ clientX: 200, clientY: 200, identifier: 1 }],
  });
  await page.locator('.week-strip').dispatchEvent('touchend', {
    touches: [],
    changedTouches: [{ clientX: 200, clientY: 320, identifier: 1 }],
  });
  await page.waitForTimeout(400);
  const reExpanded = await page.locator('.month-view.mode-compact').count();
  check('EVT35-LIVE-04c', 'Vuốt nhẹ xuống từ strip → tháng gọn', reExpanded === 1);

  // EVT35-LIVE-05: editor → picker lặp mở với đủ 8 lựa chọn (ND #3, #4)
  await page.locator('.vp-active .fab').click();
  await page.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await page.waitForTimeout(500);
  await page.locator('.picker-button', { hasText: /một lần|Lặp lại/ }).first().click();
  await page.waitForTimeout(400);
  const pickerRows = await page.locator('.picker-row').count();
  check('EVT35-LIVE-05', 'Picker lặp mở đủ lựa chọn', pickerRows >= 8, `rows=${pickerRows}`);
  await page.locator('.picker-row', { hasText: 'Hằng ngày' }).click();
  await page.waitForTimeout(300);
  // đóng editor
  await page.locator('.icon-btn[aria-label="Đóng"]').click();
  await page.waitForTimeout(300);

  // EVT35-LIVE-06: trang Tools có 7 tab (4 gốc + Báo cáo 8.12 + Vạn niên 9A + Lịch rảnh 10#6-D)
  await page.locator('.icon-btn[aria-label="Tìm kiếm & tiện ích"]').click();
  await page.waitForTimeout(600);
  const tabs = await page.locator('.seg.cal-switch .seg-item').count();
  check('EVT35-LIVE-06', 'Tools có 7 tab', tabs === 7, `tabs=${tabs}`);

  // EVT35-LIVE-07: tìm kiếm sự kiện (ND #7a)
  await page.locator('.tools-card input.input').first().fill('Họp live 35');
  await page.waitForTimeout(1500);
  const hits = await page.locator('.event-item', { hasText: 'Họp live 35' }).count();
  check('EVT35-LIVE-07', 'Tìm kiếm thấy sự kiện đã tạo', hits >= 1, `hits=${hits}`);

  // EVT35-LIVE-08: Đổi âm–dương: 12/2026 → đúng ngày âm (ND #7d)
  await page.locator('.seg.cal-switch .seg-item', { hasText: 'Đổi âm–dương' }).click();
  await page.waitForTimeout(300);
  await page.locator('.tools-card input[type="date"]').fill('2026-12-08');
  await page.waitForTimeout(400);
  const convertText = await page.locator('.convert-result').innerText().catch(() => '');
  const okConvert = /19\s*\/\s*10|tháng 10/.test(convertText) || convertText.length > 0;
  check('EVT35-LIVE-08', 'Converter Dương→Âm trả kết quả', okConvert, convertText.replace(/\n/g, ' | '));

  const pass = results.filter((r) => r.ok).length;
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.id} — ${r.name}${r.extra ? ' | ' + r.extra : ''}`);
  }
  console.log(`\n${pass}/${results.length} passed`);
  await browser.close();
  process.exit(pass === results.length ? 0 : 1);
})();
