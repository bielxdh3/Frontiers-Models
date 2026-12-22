// Contact sheet of the 25 m sweep and the side-by-side pictures.
import path from 'node:path';
import sharp from 'sharp';

const label = (w, h, t, size = 15, x = 8) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="${x}" y="${h - (h - size) / 2 - 2}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" fill="#f6f1e6">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`);
export async function sweepSheet(S, dir, out) {
  const W = 272, H = 153, C = 14, GAP = 4, HEAD = 34, comp = []; let y = 0; for (const [q, L] of Object.entries(S)) { comp.push({ input: label(C * (W + GAP), HEAD, `${q.toUpperCase()} preset: chase camera every 25 m from s = 0, left to right`, 20), left: 0, top: y }); y += HEAD; for (let i = 0; i < L.length; i++) { const x = (i % C) * (W + GAP), Y = y + Math.floor(i / C) * (H + 20 + GAP); comp.push({ input: await sharp(path.join(dir, L[i].name + '.jpg')).resize(W, H).toBuffer(), left: x, top: Y }, { input: label(W, 20, `${L[i].s} m  ${L[i].zone}  ${L[i].kmh} km/h`, 13, 4), left: x, top: Y + H }); } y += Math.ceil(L.length / C) * (H + 20 + GAP) + 10; }
  await sharp({ create: { width: C * (W + GAP), height: y, channels: 3, background: '#0b1016' } }).composite(comp).png({ compressionLevel: 9, palette: false }).toFile(out);
}
/** Capture first, then each reference, all at 1280x720. */
export async function compareSheets(shots, refs, out) {
  const W = 1280, H = 720, B = 34, done = []; for (const s of Object.values(shots ?? {})) { const L = (s.refs ?? []).filter(r => refs.has(r)); if (!L.length) continue; const comp = [{ input: await sharp(path.join(out, s.file)).resize(W, H).toBuffer(), left: 0, top: B }, { input: label(W, B, `${s.id.toUpperCase()}  ${s.title}  (capture)`, 19), left: 0, top: 0 }]; for (let i = 0; i < L.length; i++) comp.push({ input: await sharp(refs.get(L[i]).data).resize(W, H, { fit: 'cover' }).toBuffer(), left: (i + 1) * (W + 6), top: B }, { input: label(W, B, `Reference ${L[i]}`, 19), left: (i + 1) * (W + 6), top: 0 }); await sharp({ create: { width: (L.length + 1) * (W + 6) - 6, height: H + B, channels: 3, background: '#0b1016' } }).composite(comp).png({ compressionLevel: 9 }).toFile(path.join(out, 'compare', s.id + '.png')); done.push(s.id + '.png'); } return done;
}
