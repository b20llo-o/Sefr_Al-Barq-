// يجمع ملفات public/ داخل Worker واحد: dist/worker.js
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, extname } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json',
};
const BINARY = new Set(['.png', '.jpg']);
const assets = {};
const hash = createHash('sha256');
for (const name of readdirSync(join(root, 'public')).sort()) {
  const ext = extname(name);
  if (!TYPES[ext]) continue;
  const buf = readFileSync(join(root, 'public', name));
  hash.update(name).update(buf);
  assets['/' + name] = BINARY.has(ext)
    ? { type: TYPES[ext], body: buf.toString('base64'), b64: true }
    : { type: TYPES[ext], body: buf.toString('utf8') };
}
const build = hash.digest('hex').slice(0, 10);
const worker = readFileSync(join(root, 'src/worker.js'), 'utf8');
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(
  join(root, 'dist/worker.js'),
  `const ASSETS = ${JSON.stringify(assets)};\nconst BUILD = ${JSON.stringify(build)};\n${worker}`
);
// نسخة للنشر بلا ملفات مضمّنة: تُجلب الملفات من GitHub عبر ASSET_BASE
writeFileSync(join(root, 'dist/worker.remote.js'), `const ASSETS = {};\nconst BUILD = 'remote';\n${worker}`);
console.log(`built dist/worker.js (${Object.keys(assets).length} assets, build ${build})`);
