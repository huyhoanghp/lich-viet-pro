const path = require('path');
const { chromium } = require(path.resolve('C:/Users/NGUYEN HUY HOANG/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const BASE = 'http://localhost:4173/lich-viet-pro/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch();
  for (const [w, h, name] of [[360, 740, 'tools-360'], [390, 844, 'tools-390']]) {
    const p = await b.newContext({ viewport: { width: w, height: h } }).then((c) => c.newPage());
    await p.goto(BASE, { waitUntil: 'load' });
    await sleep(1200);
    await p.goto(`${BASE}#/tools`, { waitUntil: 'load' });
    await sleep(1000);
    const probe = await p.evaluate(() => {
      const items = [...document.querySelectorAll('.seg.tools-tabs .seg-item')];
      const seg = document.querySelector('.seg.tools-tabs');
      const segRect = seg ? seg.getBoundingClientRect() : null;
      // detect overlap: item rects giao nhau theo trục X trên cùng hàng
      let overlap = null;
      const rows = new Map();
      for (const it of items) {
        const r = it.getBoundingClientRect();
        const key = Math.round(r.top);
        if (!rows.has(key)) rows.set(key, []);
        rows.get(key).push(r);
      }
      for (const [, rs] of rows) {
        for (let i = 1; i < rs.length; i++) {
          if (rs[i].left < rs[i - 1].right - 1) overlap = { prevRight: rs[i - 1].right, curLeft: rs[i].left };
        }
      }
      return {
        count: items.length,
        texts: items.map((i) => ({ t: i.innerText.trim(), w: Math.round(i.getBoundingClientRect().width), clip: i.scrollWidth > i.clientWidth + 1 })),
        segW: segRect ? Math.round(segRect.width) : 0,
        rows: rows.size,
        overlap,
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      };
    });
    console.log(name, JSON.stringify(probe, null, 1));
    await p.screenshot({ path: `C:/Users/NGUYEN~1/AppData/Local/Temp/codev/${name}.png` });
    await p.context().close();
  }
  await b.close();
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
