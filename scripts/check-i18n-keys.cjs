const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const viSrc = fs.readFileSync(path.join(root, 'src/i18n/vi.ts'), 'utf8');
const definedKeys = new Set([...viSrc.matchAll(/'([a-zA-Z0-9_.]+)':/g)].map((m) => m[1]));

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' || e.name === 'node_modules' ? [] : walk(p);
    return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
  });
}

const missing = new Map();
for (const file of walk(path.join(root, 'src'))) {
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/\bt\('([a-zA-Z0-9_.]+)'/g)) {
    const key = m[1];
    if (!definedKeys.has(key)) {
      const rel = path.relative(root, file);
      if (!missing.has(key)) missing.set(key, []);
      missing.get(key).push(rel);
    }
  }
}
if (missing.size === 0) {
  console.log('All t() keys defined');
} else {
  for (const [key, files] of [...missing.entries()].sort()) {
    console.log(`MISSING ${key}  <-  ${[...new Set(files)].join(', ')}`);
  }
  process.exit(1);
}
