// The fifteen mandatory screenshots (spec 13.4) and, for each with a reference,
// a side-by-side sheet for the written critique (13.0.3).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../lib/harness.mjs';
import { loadRefs } from '../lib/refs.mjs';
import { POSES } from '../poses.mjs';
import { captureShots } from '../shots.mjs';

const W = 1920, H = 1080, HEAD = 56;
// the caption sits in its own strip above each picture, covering nothing
const label = (text) => Buffer.from(`<svg width="${W}" height="${HEAD}"><text x="18" y="39" font-size="30" font-family="sans-serif" fill="#fff">${text}</text></svg>`);
const cell = async (data, text) => sharp({ create: { width: W, height: H + HEAD, channels: 3, background: '#101418' } })
  .composite([{ input: await sharp(data).resize(W, H, { fit: 'cover' }).png().toBuffer(), left: 0, top: HEAD }, { input: label(text), left: 0, top: 0 }])
  .png().toBuffer();

export async function shotsSuite(suite, { out }) {
  for (const pose of POSES) fs.rmSync(path.join(out, `${pose.name}.png`), { force: true });
  const problems = await captureShots(out, [], (message) => suite.log(message));
  suite.check('every screenshot captured from the running game without errors', !problems.length, problems.slice(0, 5).join(' | ') || `${POSES.length} shots`);
  const wrong = [];
  for (const pose of POSES) {
    const file = path.join(out, `${pose.name}.png`);
    const meta = fs.existsSync(file) && (await sharp(file).metadata());
    if (!meta || meta.width !== W || meta.height !== H) wrong.push(pose.name);
  }
  suite.check('the fifteen screenshots at 1920x1080 under their required names', !wrong.length && POSES.length === 15, wrong.join(', ') || 's1 - s15');

  const refs = loadRefs(ROOT);
  const compared = POSES.filter((p) => p.ref.length);
  const dir = path.join(out, 'compare');
  if (!refs.size) {
    suite.log('reference images not available here (spec zip or refs/): comparison sheets left as submitted');
    return;
  }
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const pose of compared) {
    const short = pose.name.split('-')[0];
    const cells = [await cell(path.join(out, `${pose.name}.png`), `${pose.name} (this game)`)];
    for (const id of pose.ref) cells.push(await cell(refs.get(id).data, `reference ${refs.get(id).name}`));
    const cols = 2, rows = Math.ceil(cells.length / cols);
    await sharp({ create: { width: cols * W, height: rows * (H + HEAD), channels: 3, background: '#000' } })
      .composite(cells.map((input, i) => ({ input, left: (i % cols) * W, top: Math.floor(i / cols) * (H + HEAD) })))
      .png({ compressionLevel: 9 })
      .toFile(path.join(dir, `${short}.png`));
  }
  const made = fs.readdirSync(dir).length;
  suite.check('a side-by-side sheet for every screenshot with a reference', made === compared.length, `${made} sheets in compare/`);
}
