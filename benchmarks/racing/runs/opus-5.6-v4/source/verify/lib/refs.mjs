// The reference pictures belong to the task package, not to this project. They are looked up next to the project or inside the package archive.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function unzip(file, want) { // central directory reader, enough for stored and deflated entries
  const b = fs.readFileSync(file); let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) return new Map(); let o = b.readUInt32LE(e + 16); const n = b.readUInt16LE(e + 10), out = new Map(); for (let i = 0; i < n; i++) { const m = b.readUInt16LE(o + 10), cs = b.readUInt32LE(o + 20), nl = b.readUInt16LE(o + 28), xl = b.readUInt16LE(o + 30), cl = b.readUInt16LE(o + 32), lo = b.readUInt32LE(o + 42), name = b.toString('utf8', o + 46, o + 46 + nl); if (want(name)) { const d = lo + 30 + b.readUInt16LE(lo + 26) + b.readUInt16LE(lo + 28), raw = b.subarray(d, d + cs); out.set(path.basename(name), m === 8 ? zlib.inflateRawSync(raw) : raw); } o += 46 + nl + xl + cl; } return out;
}
/** Map from two-digit number to picture data; empty when the package is not around. */
export function references(root) {
  const R = new Map(), add = (n, d) => { const m = /^(\d\d)-.*\.jpe?g$/i.exec(n); if (m && !R.has(m[1])) R.set(m[1], { name: n, data: d }); };
  for (const dir of [process.env.REFS_DIR, path.join(root, 'refs'), path.join(root, '..', 'refs'), path.join(root, 'racing-v4', 'refs')]) if (dir && fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) add(f, fs.readFileSync(path.join(dir, f)));
  if (!R.size) for (const f of fs.readdirSync(root)) if (/racing.*\.zip$/i.test(f)) for (const [n, d] of unzip(path.join(root, f), q => /refs\/[^/]+\.jpe?g$/i.test(q))) add(n, d); return R;
}
