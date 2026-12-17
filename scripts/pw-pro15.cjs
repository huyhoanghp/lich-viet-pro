/**
 * E2E — LOG #060 Phase G (Smart Capture v2.1.0):
 *   CAP-01  Dashboard quick 📥 → /capture mở
 *   CAP-02  Dán giấy mời → Phân tích → chips + đề xuất Sự kiện
 *   CAP-03  Sửa tiêu đề (manual correction §XIV)
 *   CAP-04  Lưu → event DB đúng title đã sửa + note nguồn (Notebook)
 *   CAP-05  Dán hộ chiếu → đề xuất Hồ sơ → Lưu → db.docs có profile
 *   CAP-06  OCR ảnh thật (Tesseract eng) → text nhận diện
 *   CAP-07  Phân tích xong KHÔNG lưu → reload → DB không đổi (§VIII)
 *   CAP-08  Nội dung rác → card lỗi "quá ngắn"
 *   CAP-ERR 0 pageerror
 * Chạy: node scripts/pw-pro15.cjs  (preview 4173 + network cho CDN OCR)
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

/** Tạo PNG chữ trong page (canvas) → trả base64. */
async function makePng(p, text) {
  return p.evaluate((txt) => {
    const c = document.createElement('canvas');
    c.width = 560; c.height = 120;
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 560, 120);
    x.fillStyle = '#000'; x.font = '28px sans-serif'; x.fillText(txt, 20, 66);
    return c.toDataURL('image/png').split(',')[1];
  }, text);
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

  // ==== CAP-01: Dashboard → /capture ====
  await p.locator('[data-testid="dash-quick"] .qa', { hasText: 'Capture' }).click();
  await sleep(900);
  const onCapture = p.url().includes('#/capture');
  const inputVisible = await p.locator('[data-testid="capture-text"]').isVisible();
  check('CAP-01', 'Dashboard quick Capture → /capture mở', onCapture && inputVisible, p.url());

  // ==== CAP-02: giấy mời → chips + đề xuất event ====
  await p.locator('[data-testid="capture-text"]').fill('Giấy mời họp tổng kết quý\nngày 25/12/2026 lúc 14:00 tại Hội trường A');
  await p.locator('[data-testid="capture-analyze"]').click();
  await sleep(500);
  const parsedVisible = await p.locator('[data-testid="capture-parsed"]').isVisible();
  const parsedTxt = parsedVisible ? await p.locator('[data-testid="capture-parsed"]').innerText() : '';
  const suggestEvent = parsedTxt.includes('Sự kiện');
  const hasChips = parsedTxt.includes('2026-12-25') && parsedTxt.includes('14:00') && parsedTxt.includes('Hội trường A');
  check('CAP-02', 'Phân tích: chips ngày/giờ/địa điểm + đề xuất Sự kiện', parsedVisible && suggestEvent && hasChips, parsedTxt.split('\n').slice(0, 4).join(' | ').slice(0, 140));

  // ==== CAP-03: manual correction — sửa title ====
  await p.locator('[data-testid="capture-title"]').fill('Họp tổng kết quý 4 (đã sửa)');
  const titleVal = await p.locator('[data-testid="capture-title"]').inputValue();
  check('CAP-03', 'Sửa tiêu đề trước khi lưu (manual correction)', titleVal === 'Họp tổng kết quý 4 (đã sửa)', '');

  // ==== CAP-04: Lưu → event + note nguồn ====
  const originChecked = await p.locator('[data-testid="capture-origin"]').isChecked();
  await p.locator('[data-testid="capture-save"]').click();
  await sleep(1200);
  const doneVisible = await p.locator('[data-testid="capture-done"]').isVisible().catch(() => false);
  const events = await dbRows(p, 'events');
  const smartEvent = events.find((e) => e.notes === 'Smart Capture');
  const notes = await dbRows(p, 'notes');
  const originNote = notes.find((n) => (n.tags || []).includes('smart-capture'));
  check('CAP-04', `Lưu → event "đã sửa" trong DB + note nguồn (origin=${originChecked})`, doneVisible && smartEvent && smartEvent.title === 'Họp tổng kết quý 4 (đã sửa)' && originNote, `events=${events.length} notes=${notes.length}`);

  // ==== CAP-05: hộ chiếu → doc ====
  await p.locator('[data-testid="capture-more"]').click();
  await sleep(300);
  await p.locator('[data-testid="capture-text"]').fill('Thông báo gia hạn hộ chiếu\nhạn trước 30/06/2027');
  await p.locator('[data-testid="capture-analyze"]').click();
  await sleep(500);
  const docTxt = await p.locator('[data-testid="capture-parsed"]').innerText();
  const suggestDoc = docTxt.includes('Hồ sơ giấy tờ');
  await p.locator('[data-testid="capture-save"]').click();
  await sleep(1200);
  const docs = await dbRows(p, 'docProfiles');
  const capDoc = docs.find((d) => d.notes === 'Smart Capture');
  check('CAP-05', 'Hộ chiếu → đề xuất Hồ sơ → Lưu → docProfile personal', suggestDoc && capDoc && capDoc.group === 'personal', `docs=${docs.length} suggest=${suggestDoc}`);

  // ==== CAP-06: OCR ảnh thật ====
  const png = await makePng(p, 'Meeting 25/12/2026 at 14:00');
  await p.locator('[data-testid="capture-more"]').click();
  await sleep(300);
  await p.locator('[data-testid="capture-src-image"]').click();
  await sleep(200);
  await p.locator('[data-testid="capture-lang-eng"]').click(); // M1: OCR eng nhanh cho ảnh test latin
  await p.locator('[data-testid="capture-file"]').setInputFiles({ name: 'invite.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  // chờ OCR (model tải lần đầu từ CDN — timeout 90s)
  let ocrText = '';
  try {
    await p.waitForSelector('[data-testid="capture-ocr-busy"]', { timeout: 5000 }).catch(() => undefined);
    await p.waitForSelector('[data-testid="capture-ocr-busy"]', { state: 'detached', timeout: 90000 });
    ocrText = await p.locator('[data-testid="capture-text"]').inputValue();
  } catch {
    ocrText = '';
  }
  check('CAP-06', 'OCR ảnh (Tesseract cục bộ) → text chứa "Meeting"', ocrText.includes('Meeting'), `"${ocrText.slice(0, 50)}"`);

  // ==== CAP-07: phân tích KHÔNG lưu → reload → DB không đổi ====
  const countBefore = (await dbRows(p, 'events')).length + (await dbRows(p, 'docProfiles')).length + (await dbRows(p, 'notes')).length;
  await p.locator('[data-testid="capture-analyze"]').click();
  await sleep(500);
  await p.reload({ waitUntil: 'load' });
  await sleep(2000);
  const countAfter = (await dbRows(p, 'events')).length + (await dbRows(p, 'docProfiles')).length + (await dbRows(p, 'notes')).length;
  check('CAP-07', 'Phân tích không lưu + reload → DB không đổi (không tự lưu OCR)', countBefore === countAfter, `before=${countBefore} after=${countAfter}`);

  // ==== CAP-08: nội dung rác → lỗi ====
  await p.locator('[data-testid="capture-text"]').fill('. ..\n. .');
  await p.locator('[data-testid="capture-analyze"]').click();
  await sleep(400);
  const errVisible = await p.locator('[data-testid="capture-error"]').isVisible().catch(() => false);
  check('CAP-08', 'Nội dung rác → card lỗi (matched=false)', errVisible, '');

  check('CAP-ERR', '0 pageerror xuyên suốt', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 200));

  await b.close();
  const passCount = results.filter((r) => r.pass).length;
  console.log(`\n== pw-pro15: ${passCount}/${results.length} PASS ==`);
  process.exit(passCount === results.length ? 0 : 1);
})().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});
