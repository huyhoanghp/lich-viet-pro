/**
 * Smart Capture — OCR cục bộ (Phase G LOG #060 + M1/M3 v2.1.1 LOG #061; §VIII).
 * Tesseract.js 7 — KHÔNG cloud OCR. **Load theo nhu cầu**: dynamic import() →
 * chunk tách khỏi initial bundle; worker + model tiếng tải từ CDN lần đầu
 * (hiện %), browser cache sau. Worker cache module-level theo ngôn ngữ.
 * M1: nhận lang chọn được (vie mặc định); input đã qua preprocessImage.
 * M3: request blocks → word-level bbox → reflowColumns ghép lại text theo CỘT
 * (thiệp/letter 2 cột bị OCR đọc trộn dòng nếu chỉ dùng data.text).
 */

export type OcrLang = 'vie' | 'eng';

export interface OcrResult {
  text: string;
  confidence: number;
  /** word-level bbox (M3) — rỗng nếu engine không trả blocks */
  words: OcrWord[];
  /** chiều rộng trang (px ảnh OCR) — để reflow tính tỉ lệ cột */
  width: number;
}

export interface OcrWord {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

let workerPromise: Promise<import('tesseract.js').Worker> | null = null;
let workerLang: OcrLang | null = null;

/** Gọi riêng để test teardown. */
export function resetOcrWorker(): void {
  workerPromise = null;
  workerLang = null;
}

async function getWorker(lang: OcrLang, onProgress?: (pct: number, status: string) => void): Promise<import('tesseract.js').Worker> {
  if (workerPromise && workerLang === lang) return workerPromise;
  if (workerPromise) {
    await workerPromise.then((w) => w.terminate()).catch(() => undefined);
  }
  workerLang = lang;
  workerPromise = import('tesseract.js').then((T) =>
    T.createWorker(lang, 1, {
      logger: (m) => {
        if (onProgress && (m.status === 'loading tesseract core' || m.status === 'initializing tesseract' || m.status === 'loading language traineddata' || m.status === 'initializing api' || m.status === 'recognizing text')) {
          onProgress(Math.round((m.progress ?? 0) * 100), m.status);
        }
      },
    }),
  );
  return workerPromise;
}

/** Gom word bbox phẳng từ blocks (v7: blocks→paragraphs→lines→words). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function wordsFromBlocks(blocks: any[] | null | undefined): OcrWord[] {
  const out: OcrWord[] = [];
  if (!Array.isArray(blocks)) return out;
  for (const b of blocks) {
    for (const par of b?.paragraphs ?? []) {
      for (const line of par?.lines ?? []) {
        for (const wd of line?.words ?? []) {
          if (wd?.text && wd?.bbox) out.push({ text: wd.text, x0: wd.bbox.x0, y0: wd.bbox.y0, x1: wd.bbox.x1, y1: wd.bbox.y1 });
        }
      }
    }
  }
  return out;
}

export async function runOcr(file: File | Blob, lang: OcrLang = 'vie', onProgress?: (pct: number, status: string) => void): Promise<OcrResult> {
  const worker = await getWorker(lang, onProgress);
  const { data } = await worker.recognize(file, {}, { text: true, blocks: true });
  const words = wordsFromBlocks(data.blocks);
  return {
    text: (data.text ?? '').replace(/\r/g, '').trim(),
    confidence: data.confidence ?? 0,
    words,
    width: words.reduce((m, w) => Math.max(m, w.x1), 0),
  };
}

/**
 * Pipeline M1+M3 (v2.1.1): preprocessImage (2x + grayscale + autoLevels +
 * soft-threshold) → OCR → nếu phát hiện 2 cột (word bbox) → reflow theo cột.
 * Reflow lỗi/không có cột → dùng data.text gốc (an toàn tuyệt đối).
 */
export async function runOcrSmart(file: File | Blob, lang: OcrLang = 'vie', onProgress?: (pct: number, status: string) => void): Promise<OcrResult> {
  const { preprocessImage } = await import('./imagePrep');
  const { reflowColumns } = await import('./columnReflow');
  const prepped = await preprocessImage(file);
  const res = await runOcr(prepped, lang, onProgress);
  if (res.words.length >= 6) {
    try {
      const refowed = reflowColumns(res.words, res.width);
      if (refowed && refowed.trim()) {
        return { ...res, text: refowed.replace(/\r/g, '').trim() };
      }
    } catch {
      /* reflow lỗi → giữ text gốc */
    }
  }
  return res;
}
