import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = path.resolve('public/icons');

function iconSvg(size, { maskable = false } = {}) {
  const pad = maskable ? size * 0.16 : 0;
  const inner = size - pad * 2;
  const radius = maskable ? 0 : size * 0.22;
  const s = inner;
  // Calendar glyph geometry (relative to inner box)
  const cx = pad + inner / 2;
  const calW = s * 0.62;
  const calH = s * 0.56;
  const x = cx - calW / 2;
  const y = pad + inner * 0.2;
  const headH = calH * 0.26;
  const bodyY = y + headH;
  const bodyH = calH - headH;
  const r = s * 0.045;
  const dotR = s * 0.035;
  // Moon crescent (lunar accent), top-right
  const mx = x + calW - s * 0.02;
  const my = y - s * 0.02;
  const mr = s * 0.13;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3B82F6"/>
      <stop offset="1" stop-color="#1D4ED8"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" fill="url(#bg)"/>
  <g>
    <rect x="${x}" y="${y}" width="${calW}" height="${calH}" rx="${r}" fill="#ffffff"/>
    <path d="M ${x} ${y + headH} h ${calW} v ${bodyH - r} a ${r} ${r} 0 0 1 -${r} ${r} h -${calW - 2 * r} a ${r} ${r} 0 0 1 -${r} -${r} z"
          transform="translate(0 ${-(bodyH - headH)}) scale(1 1)" fill="#ffffff" opacity="0"/>
    <rect x="${x}" y="${bodyY}" width="${calW}" height="${bodyH}" rx="${r}" fill="#eaf1fe"/>
    <circle cx="${x + calW * 0.28}" cy="${bodyY + bodyH * 0.42}" r="${dotR}" fill="#2563EB"/>
    <circle cx="${x + calW * 0.52}" cy="${bodyY + bodyH * 0.42}" r="${dotR}" fill="#93b4f5"/>
    <circle cx="${x + calW * 0.76}" cy="${bodyY + bodyH * 0.42}" r="${dotR}" fill="#93b4f5"/>
    <circle cx="${x + calW * 0.28}" cy="${bodyY + bodyH * 0.75}" r="${dotR}" fill="#93b4f5"/>
    <circle cx="${x + calW * 0.52}" cy="${bodyY + bodyH * 0.75}" r="${dotR}" fill="#93b4f5"/>
    <rect x="${x}" y="${y}" width="${calW}" height="${headH}" rx="${r}" fill="#ffffff"/>
    <rect x="${x + calW * 0.18}" y="${y - s * 0.045}" width="${s * 0.035}" height="${s * 0.1}" rx="${s * 0.0175}" fill="#ffffff"/>
    <rect x="${x + calW * 0.785}" y="${y - s * 0.045}" width="${s * 0.035}" height="${s * 0.1}" rx="${s * 0.0175}" fill="#ffffff"/>
  </g>
  <g fill="#FDBA4D">
    <path d="M ${mx} ${my - mr} a ${mr} ${mr} 0 1 0 ${mr} ${mr} a ${mr * 0.82} ${mr * 0.82} 0 1 1 -${mr} -${mr} z"/>
  </g>
</svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const targets = [
    { file: 'icon-512.png', size: 512 },
    { file: 'icon-192.png', size: 192 },
    { file: 'maskable-512.png', size: 512, maskable: true },
    { file: 'maskable-192.png', size: 192, maskable: true },
    { file: 'apple-touch-icon-180.png', size: 180 },
  ];
  for (const t of targets) {
    const svg = Buffer.from(iconSvg(t.size, { maskable: t.maskable ?? false }));
    await sharp(svg).png().toFile(path.join(OUT_DIR, t.file));
    console.log('✓', t.file);
  }
  await writeFile(path.resolve('public/favicon.svg'), iconSvg(64), 'utf8');
  console.log('✓ favicon.svg');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
