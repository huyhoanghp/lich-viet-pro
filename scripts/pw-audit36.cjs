/* Audit Phase 3.6: dark mode + overflow ngang + week swipe — kiểm tra số liệu + screenshot */
const { chromium } = require('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core');

(async () => {
  const browser = await chromium.launch();
  const results = [];
  const check = (id, ok, extra = '') => {
    results.push({ id, ok, extra });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${id}${extra ? ' | ' + extra : ''}`);
  };

  // ===== Context DARK + font huge =====
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    colorScheme: 'dark',
  });
  const page = await ctx.newPage();
  await page.goto('http://localhost:4173/lich-viet-pro/#/calendar', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  // Buộc cỡ chữ cực lớn (audit CSS) + đảm bảo data-theme dark qua system
  await page.evaluate(() => document.documentElement.setAttribute('data-fontsize', 'huge'));

  // AUD-01: không tràn ngang ở Trang lịch (font huge, dark)
  const ovCalendar = await page.evaluate(() => ({
    sw: document.scrollingElement.scrollWidth,
    cw: document.scrollingElement.clientWidth,
  }));
  check('AUD-01 calendar no h-overflow', ovCalendar.sw <= ovCalendar.cw, `sw=${ovCalendar.sw} cw=${ovCalendar.cw}`);

  // AUD-02: dark mode — màu chữ picker label trên nền sheet (contrast số học)
  await page.locator('.vp-active .fab').click();
  await page.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await page.waitForTimeout(500);
  await page.locator('.picker-button', { hasText: /một lần|Lặp lại/ }).first().click();
  await page.waitForTimeout(400);
  const pickerContrast = await page.evaluate(() => {
    const label = document.querySelector('.picker-row-label');
    const sheet = document.querySelector('.picker-sheet');
    if (!label || !sheet) return null;
    const c1 = getComputedStyle(label).color;
    const c2 = getComputedStyle(sheet).backgroundColor;
    const parse = (s) => s.match(/\d+/g).slice(0, 3).map(Number);
    const [r1, g1, b1] = parse(c1);
    const [r2, g2, b2] = parse(c2);
    const lum = (r, g, b) => {
      const a = [r, g, b].map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
    };
    const ratio = (Math.max(lum(r1, g1, b1), lum(r2, g2, b2)) + 0.05) / (Math.min(lum(r1, g1, b1), lum(r2, g2, b2)) + 0.05);
    return { c1, c2, ratio: Math.round(ratio * 100) / 100 };
  });
  check(
    'AUD-02 picker label contrast (dark)',
    pickerContrast !== null && pickerContrast.ratio >= 4.5,
    pickerContrast ? `ratio=${pickerContrast.ratio} label=${pickerContrast.c1} bg=${pickerContrast.c2}` : 'no elements',
  );
  await page.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/audit-dark-picker.png' });
  await page.locator('.picker-sheet .icon-btn[aria-label="Đóng"]').click();
  await page.waitForTimeout(300);
  await page.locator('.sheet .icon-btn[aria-label="Đóng"]').click();
  await page.waitForTimeout(300);

  // AUD-03: Tools page (dark + huge) — không tràn ngang, tab không cắt
  await page.locator('header .header-actions .icon-btn').first().click();
  await page.waitForTimeout(700);
  const ovTools = await page.evaluate(() => ({
    sw: document.scrollingElement.scrollWidth,
    cw: document.scrollingElement.clientWidth,
    segW: (document.querySelector('.seg.tools-tabs') ?? document.querySelector('.seg.cal-switch'))?.getBoundingClientRect().width ?? 0,
  }));
  check('AUD-03 tools no h-overflow (huge)', ovTools.sw <= ovTools.cw, `sw=${ovTools.sw} cw=${ovTools.cw} seg=${Math.round(ovTools.segW)}`);
  await page.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/audit-dark-tools-huge.png' });

  // AUD-04: Week tab — vuốt trái/phải nhiều lần, kiểm tra không xô lệch (scrollX = 0, card trong viewport)
  await page.goto('http://localhost:4173/lich-viet-pro/#/calendar', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.evaluate(() => document.documentElement.setAttribute('data-fontsize', 'huge'));
  await page.getByRole('tab', { name: 'Tuần' }).click();
  await page.waitForTimeout(400);
  for (let i = 0; i < 3; i++) {
    await page.locator('.week-view').dispatchEvent('touchstart', {
      touches: [{ clientX: 300, clientY: 300, identifier: 1 }],
      changedTouches: [{ clientX: 300, clientY: 300, identifier: 1 }],
    });
    await page.locator('.week-view').dispatchEvent('touchend', {
      touches: [],
      changedTouches: [{ clientX: 80, clientY: 300, identifier: 1 }],
    });
    await page.waitForTimeout(350);
  }
  const weekState = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.week-row')];
    const vw = document.documentElement.clientWidth;
    const overflow = rows.filter((r) => {
      const b = r.getBoundingClientRect();
      return b.left < -1 || b.right > vw + 1;
    }).length;
    return { scrollX: window.scrollX, overflowRows: overflow, rows: rows.length };
  });
  check('AUD-04 week rows trong viewport sau 3 vuốt', weekState.overflowRows === 0, `scrollX=${weekState.scrollX} overflowRows=${weekState.overflowRows}/${weekState.rows}`);
  await page.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/audit-dark-week-huge.png' });

  // AUD-05: editor input dark contrast (ô ngày bắt đầu)
  await page.getByRole('tab', { name: 'Tháng' }).click();
  await page.waitForTimeout(300);
  await page.locator('.vp-active .fab').click();
  await page.locator('[data-testid="adv-toggle"]').click(); // Phase C: mở phần nâng cao
  await page.waitForTimeout(500);
  const inputContrast = await page.evaluate(() => {
    const input = document.querySelector('.sheet input.input');
    if (!input) return null;
    const s = getComputedStyle(input);
    return { color: s.color, bg: s.backgroundColor, border: s.borderColor };
  });
  check('AUD-05 editor input styled (dark)', inputContrast !== null && inputContrast.color !== inputContrast.bg, inputContrast ? `color=${inputContrast.color} bg=${inputContrast.bg}` : 'no input');
  await page.screenshot({ path: 'C:/Users/NGUYEN~1/AppData/Local/Temp/codev/audit-dark-editor.png' });

  const pass = results.filter((r) => r.ok).length;
  console.log(`\n${pass}/${results.length} passed`);
  await browser.close();
  process.exit(pass === results.length ? 0 : 1);
})();
