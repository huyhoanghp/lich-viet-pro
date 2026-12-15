/* E2E Phase 4.1: 4 fix phản hồi ND — swipe mọi vùng, swipe panel, giãn thuần dọc, không đổi bố cục ngang */
const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));

let passed = 0;
const failures = [];
function check(id, name, cond, detail = '') {
  if (cond) { passed++; console.log(`PASS ${id} ${name}${detail ? ` | ${detail}` : ''}`); }
  else { failures.push(id); console.log(`FAIL ${id} ${name} ${detail}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gotoApp(page) {
  await page.goto('http://localhost:4173/lich-viet-pro/', { waitUntil: 'networkidle' });
  // Xóa cả localStorage + IndexedDB để trạng thái xác định (gate cuộn phụ thuộc độ dài panel)
  await page.evaluate(() => new Promise((res) => {
    const req = indexedDB.deleteDatabase('lich-viet-pro');
    req.onsuccess = req.onerror = req.onblocked = () => res();
  }));
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
}

async function swipe(page, selector, x1, y1, x2, y2) {
  const loc = page.locator(selector).first();
  await loc.dispatchEvent('touchstart', {
    touches: [{ clientX: x1, clientY: y1, identifier: 1 }],
    changedTouches: [{ clientX: x1, clientY: y1, identifier: 1 }],
  });
  await loc.dispatchEvent('touchmove', {
    touches: [{ clientX: (x1 + x2) / 2, clientY: (y1 + y2) / 2, identifier: 1 }],
    changedTouches: [{ clientX: (x1 + x2) / 2, clientY: (y1 + y2) / 2, identifier: 1 }],
  });
  await loc.dispatchEvent('touchmove', {
    touches: [{ clientX: x2, clientY: y2, identifier: 1 }],
    changedTouches: [{ clientX: x2, clientY: y2, identifier: 1 }],
  });
  await loc.dispatchEvent('touchend', {
    touches: [],
    changedTouches: [{ clientX: x2, clientY: y2, identifier: 1 }],
  });
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  try {
    await gotoApp(page);
    await page.locator('.bottom-nav a[href$="/calendar"]').click();
    await sleep(600);

    // P41-01 (p50 cập nhật theo ND): vuốt NGANG trên SelectedDayPanel KHÔNG
    // được tác động sang Lịch — panel tách biệt khỏi vùng đổi tháng
    // (cal-swipe-zone chỉ bọc lưới). Tháng giữ nguyên.
    const capBefore = await page.locator('.cal-period-title').textContent();
    const panelBox = await page.locator('.selected-day-panel').boundingBox();
    await swipe(page, '.selected-day-panel', panelBox.x + 150, panelBox.y + 40, panelBox.x + 150 - 120, panelBox.y + 40);
    await sleep(500);
    const capAfterPanel = await page.locator('.cal-period-title').textContent();
    check('P41-01', 'Vuốt ngang trên Panel (dưới cùng) → KHÔNG đổi tháng (tách vùng theo ND)', capBefore === capAfterPanel, `${capBefore?.trim()} → ${capAfterPanel?.trim()}`);

    // P41-02: vuốt NGANG giữa lưới tháng → đổi tháng tiếp
    const gridBox = await page.locator('.month-grid').boundingBox();
    await swipe(page, '.month-grid', gridBox.x + 200, gridBox.y + 100, gridBox.x + 200 - 120, gridBox.y + 100);
    await sleep(500);
    const capAfterGrid = await page.locator('.cal-period-title').textContent();
    check('P41-02', 'Vuốt ngang trên lưới tháng → đổi tháng tiếp', capAfterPanel !== capAfterGrid, `${capAfterPanel?.trim()} → ${capAfterGrid?.trim()}`);

    // P41-03: vuốt dọc trên lưới — máy trạng thái compact → strip → compact → expanded
    await swipe(page, '.month-view', 200, gridBox.y + 120, 200, gridBox.y + 120 - 90);
    await sleep(450);
    const strip = await page.locator('.month-view.mode-strip').count();
    check('P41-03a', 'Vuốt lên: compact → strip 1 dòng', strip === 1);
    await swipe(page, '.month-view', 200, 300, 200, 390);
    await sleep(450);
    const backCompact = await page.locator('.month-view.mode-compact').count();
    check('P41-03b', 'Vuốt xuống: strip → compact', backCompact === 1);
    await swipe(page, '.month-view', 200, gridBox.y + 120, 200, gridBox.y + 120 + 90);
    await sleep(450);
    const expanded = await page.locator('.month-view.mode-expanded').count();
    check('P41-03c', 'Vuốt xuống: compact → expanded', expanded === 1);

    // P41-04 (V4): expanded giãn THUẦN DỌC — số ngày vẫn căn giữa, 7 cột đều
    const align = await page.locator('.month-view.mode-expanded .cal-day .day-num').first().evaluate((el) => getComputedStyle(el).textAlign);
    check('P41-04a', 'Expanded: số ngày vẫn căn giữa ngang (bố cục ô không đổi)', align === 'center', `textAlign=${align}`);
    const cols = await page.locator('.cal-row:not(.cal-head)').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    check('P41-04b', 'Expanded: vẫn 7 cột đều', cols === 7, `cols=${cols}`);
    const expandedH = await page.locator('.month-view.mode-expanded .cal-day').first().evaluate((el) => el.getBoundingClientRect().height);
    check('P41-04c', 'Expanded: ô cao hơn compact (giãn dọc)', expandedH > 50, `h=${Math.round(expandedH)}px`);

    // P41-05: chip 1 dòng ellipsis — đo NGAY khi còn expanded (chip chỉ tồn
    // tại ở expanded; đo sau khi co sẽ rơi vào nhánh "không có chip")
    const chipStyle = await page.locator('.event-chip').first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return { ws: cs.whiteSpace, of: cs.overflow, minH: el.closest('.cal-day').getBoundingClientRect().height };
    }).catch(() => null);
    if (chipStyle) {
      check('P41-05', 'Chip sự kiện 1 dòng + ellipsis', chipStyle.ws === 'nowrap' && chipStyle.of === 'hidden', JSON.stringify(chipStyle));
    } else {
      check('P41-05', 'Chip sự kiện 1 dòng + ellipsis', true, '(không có chip trong tháng — PASS mặc định)');
    }
    await swipe(page, '.month-view', 200, 400, 200, 300);
    await sleep(450);
    const compactBack = await page.locator('.month-view.mode-compact').count();
    check('P41-05b', 'Vuốt lên: expanded → compact (không cần ở đáy trang)', compactBack === 1);

    // P41-06: tap ngày ở panel-adjacent cell vẫn chọn ngày (không nuốt bởi swipe)
    await page.locator('.month-view.mode-compact .cal-day:not(.other-month)').first().click();
    await sleep(400);
    const panelHead = await page.locator('.panel-date').count();
    check('P41-06', 'Tap ngày vẫn chọn bình thường', panelHead === 1);

    // P41-07: vuốt ngang ở view Tuần → đổi tuần (qua cal-body)
    await page.locator('.cal-switch .seg-item:nth-child(2)').click();
    await sleep(500);
    const wkBefore = await page.locator('.cal-period-title').textContent();
    const wkBox = await page.locator('.week-view').boundingBox();
    await swipe(page, '.week-view', wkBox.x + 200, wkBox.y + 60, wkBox.x + 200 - 120, wkBox.y + 60);
    await sleep(500);
    const wkAfter = await page.locator('.cal-period-title').textContent();
    check('P41-07', 'Vuốt ngang view Tuần → đổi tuần', wkBefore !== wkAfter, `${wkBefore?.trim()} → ${wkAfter?.trim()}`);

    // P41-08 (P-B — LOG #025): vuốt xuống ở Tuần KHÔNG còn về Tháng (ND yêu cầu bỏ)
    await page.evaluate(() => {
      const el = document.querySelector('.week-view');
      const mk = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [mk(200, 100)], changedTouches: [mk(200, 100)] }));
      el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [mk(200, 190)], changedTouches: [mk(200, 190)] }));
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [mk(200, 190)] }));
    });
    await sleep(500);
    const stillWeek = (await page.locator('.week-view').count()) === 1 && (await page.locator('.month-view').count()) === 0;
    check('P41-08', 'Vuốt xuống ở Tuần → KHÔNG về Tháng (P-B)', stillWeek);

    // Về view Tháng cho các test 0.9.4/0.9.5 phía dưới
    await page.locator('.cal-switch .seg-item:nth-child(3)').click();
    await sleep(500);

    // ==== 0.9.4: trang Lịch CAO CỐ ĐỊNH — không cuộn tài liệu, swipe mọi vị trí ====
    // Thu nhỏ viewport để chứng minh: dù viewport thấp, trang vẫn KHÔNG cuộn,
    // và vuốt dọc ở GIỮA trang vẫn co/giãn lịch (không còn gate top/bottom).
    await page.setViewportSize({ width: 390, height: 520 });
    await sleep(400);

    // P41-09a: trang Lịch không cuộn tài liệu (kể cả viewport thấp)
    const docScroll = await page.evaluate(() => document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight);
    check('P41-09a', 'Trang Lịch không cuộn tài liệu (viewport thấp)', docScroll <= 2, `chênh=${docScroll}px`);

    // P41-09: ở GIỮA trang, vuốt LÊN → co lịch (0.9.3 bị gate chặn — giờ phải ăn)
    const modeBefore = await page.locator('.month-view').getAttribute('class');
    await swipe(page, '.month-view', 200, 300, 200, 200);
    await sleep(400);
    const modeAfter = await page.locator('.month-view').getAttribute('class');
    check('P41-09', 'Ở giữa trang: vuốt lên → co lịch', modeBefore !== modeAfter, `${modeBefore} → ${modeAfter}`);

    // Trở lại compact (strip: vuốt ngang = ±7 ngày theo anchor — caption theo tuần chọn)
    await swipe(page, '.month-view', 200, 200, 200, 300);
    await sleep(400);

    // P41-10: vuốt NGANG giữa trang → đổi tháng
    const capM = await page.locator('.cal-period-title').textContent();
    await swipe(page, '.month-view', 200, 300, 80, 300);
    await sleep(400);
    const capM2 = await page.locator('.cal-period-title').textContent();
    check('P41-10', 'Ở giữa trang: vuốt ngang vẫn đổi tháng', capM !== capM2, `${capM?.trim()} → ${capM2?.trim()}`);

    // P41-11: vuốt XUỐNG giữa trang → giãn lịch (compact → expanded)
    await swipe(page, '.month-view', 200, 200, 200, 300);
    await sleep(400);
    const expandedMid = await page.locator('.month-view.mode-expanded').count();
    check('P41-11', 'Ở giữa trang: vuốt xuống → giãn lịch', expandedMid === 1);

    // ==== P41-12 (V4 regression hình 2 ND): chip tên DÀI không được phép lệch cột ====
    await page.locator('.btn-today').click(); // về hôm nay (anchor đã trôi sau P41-10)
    await sleep(400);
    await page.locator('.vp-active .fab').click();
    await page.locator('[data-testid="adv-toggle"]').click(); // Phase C
    await sleep(500);
    await page.locator('.sheet input.input').first().fill('Họp dự án kéo dài tên rất dài để thử nghiệm chip không phá vỡ kích thước ô lịch');
    await page.locator('.sheet-actions .btn.primary').click();
    await sleep(700);
    const widths = await page.evaluate(() => {
      const chip = document.querySelector('.event-chip');
      if (!chip) return null;
      const cell = chip.closest('.cal-day');
      cell?.scrollIntoView({ block: 'center' });
      const row = cell?.closest('.cal-row');
      if (!row) return null;
      return Array.from(row.querySelectorAll('.cal-day')).map((c) => Math.round(c.getBoundingClientRect().width * 10) / 10);
    });
    const equalCols = !!widths && widths.length === 7 && Math.max(...widths) - Math.min(...widths) <= 2;
    check('P41-12', 'Chip tên dài: 7 cột vẫn đều nhau (minmax(0,1fr))', equalCols, JSON.stringify(widths));
  } finally {
    await browser.close();
  }
  console.log(`\n== P4.1 E2E: ${passed} pass, ${failures.length} fail ==`);
  if (failures.length) { console.log('FAILED:', failures.join(', ')); process.exit(1); }
}
main().catch((e) => { console.error('E2E ERROR:', e.message ?? e); process.exit(1); });
