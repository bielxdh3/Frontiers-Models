// Copies the runtime libraries from node_modules into vendor/ so the build is
// fully offline and needs no bundler (index.html maps bare specifiers there).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NM = path.join(ROOT, 'node_modules');
const OUT = path.join(ROOT, 'vendor');

const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};
const copyDir = (from, to, filter = () => true) => {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.isDirectory()) copyDir(path.join(from, e.name), path.join(to, e.name), filter);
    else if (filter(e.name)) copy(path.join(from, e.name), path.join(to, e.name));
  }
};

const three = path.join(NM, 'three');
copy(path.join(three, 'build/three.module.js'), path.join(OUT, 'three/three.module.js'));
copy(path.join(three, 'build/three.core.js'), path.join(OUT, 'three/three.core.js'));
for (const dir of ['csm', 'postprocessing', 'shaders']) {
  copyDir(path.join(three, 'examples/jsm', dir), path.join(OUT, 'three/addons', dir), (n) => n.endsWith('.js'));
}
for (const f of ['loaders/HDRLoader.js', 'utils/BufferGeometryUtils.js', 'geometries/RoundedBoxGeometry.js']) {
  copy(path.join(three, 'examples/jsm', f), path.join(OUT, 'three/addons', f));
}
copy(path.join(NM, 'n8ao/dist/N8AO.js'), path.join(OUT, 'n8ao/N8AO.js'));
copy(path.join(NM, 'postprocessing/build/index.js'), path.join(OUT, 'postprocessing/index.js'));
for (const [name, file] of [['three', 'LICENSE'], ['n8ao', 'LICENSE'], ['postprocessing', 'LICENSE.md']]) {
  const src = [file, 'LICENSE', 'LICENSE.md', 'license'].map((f) => path.join(NM, name, f)).find((p) => fs.existsSync(p));
  if (src) copy(src, path.join(OUT, name, 'LICENSE'));
}
console.log('vendor/ updated');
