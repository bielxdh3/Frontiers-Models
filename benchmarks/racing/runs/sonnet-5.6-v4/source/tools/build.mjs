// Assembles the static build in dist/: index.html at the root and only what the
// running game reads. No bundling — the sources are ES modules already.
//   node tools/build.mjs [--out=dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv.find((a) => a.startsWith('--out='));
const OUT = path.resolve(ROOT, arg ? arg.slice(6) : 'dist');

const FILES = ['index.html', 'track.json', 'README.md', 'ASSET-LICENSES.md'];
const DIRS = ['src', 'vendor', 'assets/textures', 'assets/hdri', 'assets/foliage', 'assets/audio'];
// ambientCG: the leaf photographs are inputs of the foliage atlas; only the
// JPG surface sets are read at run time
const RUNTIME_ACG = /_1K-JPG_(Color|NormalGL|Roughness)\.jpg$/;

let count = 0, bytes = 0;
const copy = (rel) => {
  const to = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join(ROOT, rel), to);
  count++;
  bytes += fs.statSync(to).size;
};
const walk = (rel, filter = () => true) => {
  for (const e of fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    const next = `${rel}/${e.name}`;
    if (e.isDirectory()) walk(next, filter);
    else if (filter(e.name)) copy(next);
  }
};

fs.rmSync(OUT, { recursive: true, force: true });
for (const file of FILES) {
  if (fs.existsSync(path.join(ROOT, file))) copy(file);
  else console.warn(`build: ${file} is missing`);
}
for (const dir of DIRS) walk(dir);
walk('assets/_acg', (name) => RUNTIME_ACG.test(name));

const mb = bytes / 1024 / 1024;
console.log(`build: ${count} files, ${mb.toFixed(1)} MB in ${path.relative(ROOT, OUT) || '.'}`);
if (mb > 400) {
  console.error('build: over the 400 MB budget');
  process.exit(1);
}
