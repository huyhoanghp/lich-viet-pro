/**
 * E2E — LOG #063 Phase I Final QA:
 *   DEV-01..04  Device test 4 viewport (360/390/768/1280): không tràn ngang + nav + timeline render
 *   PERF-01..02 Performance: load ms < 6000 + tổng JS < 3MB + resource count
 * Chạy: node scripts/pw-pro18.cjs  (preview 4173)
 */
const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const BASE = 'http://localhost:4173/lich-viet-pro/';
const results = [];
function check(id, desc, pass, detail = '') {
  results.push({ id, desc, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${desc}${detail ? ` | ${detail}` : ''}`);
}

(async () => {
  const b = await chromium.launch();

  // ==== DEV-01..04: 4 viewport ====
  const viewports = [
    { name: 'DEV-01', w: 360, h: 740, label: '360px (màn nhỏ)' },
    { name: 'DEV-02', w: 390, h: 844, label: '390px (điện thoại)' },
    { name: 'DEV-03', w: 768, h: 1024, label: '768px (tablet)' },
    { name: 'DEV-04', w: 1280, h: 800, label: '1280px (desktop)' },
  ];
  for (const vp of viewports) {
    const p = await b.newContext({ viewport: { width: vp.w, height: vp.h } }).then((c) => c.newPage());
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 80)));
    await p.goto(BASE, { waitUntil: 'load' });
    await sleep(1500);
    const noOverflow = await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    const navVisible = await p.evaluate(() => {
      const nav = document.querySelector('.bottom-nav, nav');
      return !!nav && nav.getBoundingClientRect().height > 0;
    });
    await p.goto(`${BASE}#/timeline`, { waitUntil: 'load' });
    await sleep(1000);
    const tlRenders = await p.evaluate(() => !!document.querySelector('[data-testid="timeline-add"]'));
    check(vp.name, `${vp.label}: không tràn ngang + nav + Timeline render`, noOverflow && navVisible && tlRenders && errs.length === 0, `overflow=${!noOverflow} nav=${navVisible} tl=${tlRenders} err=${errs.length}`);
    await p.context().close();
  }

  // ==== PERF-01..02: load + bytes ====
  const p = await b.newContext({ viewport: { width: 390, height: 844 } }).then((c) => c.newPage());
  const t0 = Date.now();
  await p.goto(BASE, { waitUntil: 'load' });
  const loadMs = Date.now() - t0;
  const metrics = await p.evaluate(() => {
    const res = performance.getEntriesByType('resource');
    const jsBytes = res.filter((r) => r.name.endsWith('.js')).reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0);
    return { jsBytes, count: res.length };
  });
  check('PERF-01', `Load trang < 6000ms (local preview)`, loadMs < 6000, `${loadMs}ms`);
  check('PERF-02', `Tổng JS < 3MB (${(metrics.jsBytes / 1048576).toFixed(2)}MB, ${metrics.count} resource)`, metrics.jsBytes < 3 * 1048576, `${metrics.count} resources`);

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro18: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
