/**
 * Smart Capture — OCR cục bộ (Phase G, LOG #060, v2.1.0; đặc tả §VIII).
 * Tesseract.js 7 — KHÔNG cloud OCR (§VIII: "Không yêu cầu cloud OCR hoặc API
 * trả phí"). **Load theo nhu cầu**: dynamic import() → chunk tách khỏi initial
 * bundle; worker + model tiếng tải từ CDN lần đầu (hiện %), browser cache sau.
 * Worker cache ở module-level — nhập ảnh thứ 2 không phải init lại.
 */

export type OcrLang = 'vie' | 'eng';

export interface OcrResult {
  text: string;
  confidence: number;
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

export async function runOcr(file: File | Blob, lang: OcrLang = 'vie', onProgress?: (pct: number, status: string) => void): Promise<OcrResult> {
  const worker = await getWorker(lang, onProgress);
  const { data } = await worker.recognize(file);
  return { text: (data.text ?? '').replace(/\r/g, '').trim(), confidence: data.confidence ?? 0 };
}
