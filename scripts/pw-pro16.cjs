/**
 * E2E — LOG #061 v2.1.1 (M1–M3 nâng cấp Capture cho thiệp cưới — phản hồi ND):
 *   CAP16-01  Ảnh thiệp giả lập (2 cột + poster ngày + Can Chi) OCR vie
 *             → text chứa dấu hiệu tân hôn + Can Chi đọc được (M1: preprocess + vie)
 *   CAP16-02  Phân tích → đề xuất SỰ KIỆN (M2: từ khóa tân hôn)
 *   CAP16-03  Ngày 27/12/2026 (M2: poster "27 THÁNG 12" hoặc "nhằm 19/11 Bính Ngọ")
 *   CAP16-04  Giờ 08:00 (M2: "Vào lúc 08:00")
 *   CAP16-05  Preview chips + không tự lưu trước Lưu (M1–M3 giữ nguyên tắc §VIII)
 *   CAP16-ERR 0 pageerror
 * Chạy: node scripts/pw-pro16.cjs  (preview 4173 + network CDN model vie ~20MB)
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

async function dbRows(p, table) {
  return p.evaluate(async (t) => {
    const req = indexedDB.open('lich-viet-pro');
    const dbq = await new Promise((res) => { req.onsuccess = () => res(req.result); });
    const rows = await new Promise((res) => { const tx = dbq.transaction(t, 'readonly'); const r = tx.objectStore(t).getAll(); r.onsuccess = () => res(r.result); });
    dbq.close();
    return JSON.parse(JSON.stringify(rows));
  }, table);
}

/** Vẽ thiệp cưới giả lập (mô phỏng bố cục thiệp ND gửi, chữ in sạch). */
async function makeWeddingPng(p) {
  return p.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 700; c.height = 620;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 700, 620);
    x.fillStyle = '#000';
    x.textAlign = 'left';
    // 2 cột đầu
    x.font = '22px Georgia';
    x.fillText('ÔNG - BÀ', 40, 60); x.fillText('ÔNG - BÀ', 400, 60);
    x.font = '24px Georgia';
    x.fillText('LÊ MINH TÂM', 40, 100); x.fillText('LÊ VĂN TÁM', 400, 100);
    x.fillText('NGUYỄN THỊ TÀO', 40, 140); x.fillText('ĐOÀN THỊ BÚP', 400, 140);
    x.font = '18px Georgia';
    x.fillText('Áp Thanh Hiệp, Xã Nhị Long', 40, 176); x.fillText('Áp Trà Ôn, Xã Tân An', 400, 176);
    // giữa
    x.textAlign = 'center';
    x.font = '21px Georgia';
    x.fillText('Trân trọng báo tin LỄ TÂN HÔN của con chúng tôi', 350, 240);
    // poster ngày (trái) + địa điểm (phải)
    x.textAlign = 'left';
    x.font = '24px Georgia';
    x.fillText('CHỦ NHẬT', 60, 310);
    x.font = '72px Georgia';
    x.fillText('27', 60, 390);
    x.font = '24px Georgia';
    x.fillText('THÁNG 12', 60, 440);
    x.font = '21px Georgia';
    x.fillText('Hôn lễ được cử hành tại', 400, 310);
    x.font = '32px Georgia';
    x.fillText('TƯ GIA', 400, 355);
    x.font = '21px Georgia';
    x.fillText('Vào lúc 08:00', 400, 440);
    // chân
    x.textAlign = 'center';
    x.font = '19px Georgia';
    x.fillText('(Nhằm ngày 19 tháng 11 năm Bính Ngọ)', 350, 520);
    return c.toDataURL('image/png').split(',')[1];
  });
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }).then((c) => c.newPage());
  const pageErrors = [];
  p.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 120)));

  await p.goto(BASE, { waitUntil: 'load' });
  await p.evaluate(async () => { const dbs = await indexedDB.databases(); for (const d of dbs) if (d.name) await new Promise((res) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = res; }); });
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);

  // vào Capture + tab Ảnh
  await p.locator('[data-testid="dash-quick"] .qa', { hasText: 'Capture' }).click();
  await sleep(900);
  await p.locator('[data-testid="capture-src-image"]').click();
  await sleep(200);
  // mặc định OCR ngôn ngữ VI (M1) — không click gì thêm

  const png = await makeWeddingPng(p);
  await p.locator('[data-testid="capture-file"]').setInputFiles({ name: 'thiep.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });

  // chờ OCR (model vie tải lần đầu + preprocess) — 150s
  let ocrText = '';
  try {
    await p.waitForSelector('[data-testid="capture-ocr-busy"]', { timeout: 8000 }).catch(() => undefined);
    await p.waitForSelector('[data-testid="capture-ocr-busy"]', { state: 'detached', timeout: 150000 });
    ocrText = await p.locator('[data-testid="capture-text"]').inputValue();
  } catch {
    ocrText = '';
  }
  const hasWed = /TÂN HÔN|TAN HON/i.test(ocrText);
  const hasCanChi = /Bính Ngọ|Binh Ngo/i.test(ocrText);
  check('CAP16-01', 'OCR vie + preprocess → text có "Tân Hôn" + Can Chi', ocrText.length > 40 && hasWed && hasCanChi, `"${ocrText.slice(0, 90).replace(/\n/g, ' | ')}"`);

  // Phân tích
  await p.locator('[data-testid="capture-analyze"]').click();
  await sleep(500);
  const parsedTxt = await p.locator('[data-testid="capture-parsed"]').innerText().catch(() => '');

  check('CAP16-02', 'Đề xuất SỰ KIỆN (từ khóa tân hôn)', parsedTxt.includes('Sự kiện'), parsedTxt.split('\n').slice(0, 5).join(' | ').slice(0, 140));
  check('CAP16-03', 'Ngày 27/12/2026 (poster hoặc Can Chi)', parsedTxt.includes('2026-12-27'), parsedTxt.split('\n').slice(0, 5).join(' | ').slice(0, 140));
  check('CAP16-04', 'Giờ 08:00', parsedTxt.includes('08:00'), '');

  // không tự lưu trước xác nhận
  const before = (await dbRows(p, 'events')).length;
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);
  const after = (await dbRows(p, 'events')).length;
  check('CAP16-05', 'Không tự lưu trước xác nhận (reload → DB không đổi)', before === after, `before=${before} after=${after}`);

  check('CAP16-ERR', '0 pageerror xuyên suốt', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 200));

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro16: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
