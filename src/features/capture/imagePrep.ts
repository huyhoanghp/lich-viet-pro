/**
 * Smart Capture — Tiền xử lý ảnh (Phase G+, v2.1.1 LOG #061; M1).
 * Ảnh chụp tay (nghiêng, nền tối, ánh sáng không đều, chữ nhỏ) → cho Tesseract
 * ăn ảnh thô là chất lượng thấp. Chuỗi xử lý (đặc tả M1):
 *   phóng 2x (giới hạn cạnh 1600px) → grayscale → auto-levels (dãn histogram
 *   theo min/max luminance) → soft-threshold (giữ vùng chuyển tiếp mờ).
 * autoLevels là hàm THUẦN (unit test được); phần decode/encode canvas bọc ngoài.
 */

export interface BBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Luminance ITU-R BT.601. */
export function luma(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Auto-levels thuần: tìm min/max luminance của ảnh, dãn tuyến tính toàn dải
 * 0–255 (giữ alpha). Ảnh tối/nền gỗ → chữ và nền tách bạch rõ hơn.
 */
export function autoLevels(px: Uint8ClampedArray): void {
  let min = 255;
  let max = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 16) continue;
    const l = luma(px[i], px[i + 1], px[i + 2]);
    if (l < min) min = l;
    if (l > max) max = l;
  }
  if (max <= min + 8) return; // ảnh gần phẳng — không dãn (tránh khuếch đại nhiễu)
  const scale = 255 / (max - min);
  for (let i = 0; i < px.length; i += 4) {
    const l = (luma(px[i], px[i + 1], px[i + 2]) - min) * scale;
    px[i] = l;
    px[i + 1] = l;
    px[i + 2] = l;
    px[i + 3] = px[i + 3];
  }
}

/** Cạnh dài tối đa sau phóng — chặn để model OCR không chết vì ảnh khổng lồ. */
const MAX_DIM = 1600;

/**
 * Decode ảnh → canvas 2x + grayscale + autoLevels + soft-threshold
 * (threshold mềm: <110 → đen, >150 → trắng, giữa giữ giá trị) → PNG blob.
 * Lỗi decode ném ra để UI hiện "OCR thất bại".
 */
export async function preprocessImage(file: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(2, MAX_DIM / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d unavailable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const img = ctx.getImageData(0, 0, w, h);
  autoLevels(img.data);
  // soft-threshold sau khi dãn — nền giấy lấm bấm về trắng, mực về đen
  for (let i = 0; i < img.data.length; i += 4) {
    const l = img.data[i];
    const v = l < 110 ? 0 : l > 150 ? 255 : l;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return await new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/png'),
  );
}
