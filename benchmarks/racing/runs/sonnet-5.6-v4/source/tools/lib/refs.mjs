// The reference images of the spec, for the side-by-side critique only. They are
// read from the spec zip (or a refs/ folder) and never enter the build.
import fs from 'node:fs';
import path from 'node:path';
import { unzip } from './zip.mjs';

export function loadRefs(root) {
  const refs = new Map(); // '01' -> { name, data }
  const add = (file, data) => {
    const m = /(?:^|\/)refs\/(\d\d)-[^/]+\.jpg$/i.exec(file.replace(/\\/g, '/'));
    if (m) refs.set(m[1], { name: path.basename(file), data });
  };
  for (const zip of fs.readdirSync(root).filter((f) => /^racing.*\.zip$/i.test(f))) {
    for (const [name, data] of unzip(fs.readFileSync(path.join(root, zip)), (n) => n.includes('refs/'))) add(name, data);
  }
  const dir = path.join(root, 'refs');
  if (!refs.size && fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) add(`refs/${f}`, fs.readFileSync(path.join(dir, f)));
  return refs;
}
