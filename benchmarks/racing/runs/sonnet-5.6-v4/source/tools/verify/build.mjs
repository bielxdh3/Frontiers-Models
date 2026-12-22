// The shipped build: made from the sources, inside the size budget, with none of
// the reference images, and complete enough to start offline.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { open, ROOT } from '../lib/harness.mjs';
import { loadRefs } from '../lib/refs.mjs';

export const DIST = path.join(ROOT, 'dist');

export function makeBuild(log = console.log) {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build.mjs'), '--out=dist'], { encoding: 'utf8' });
  log((result.stdout + result.stderr).trim());
  if (result.status !== 0) throw new Error('build failed');
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');

export async function buildSuite(suite) {
  const files = [...walk(DIST)];
  const bytes = files.reduce((n, f) => n + fs.statSync(f).size, 0);
  suite.data.build = { files: files.length, mb: +(bytes / 1048576).toFixed(1) };
  suite.check('index.html at the root of the build', fs.existsSync(path.join(DIST, 'index.html')));
  suite.check('build is at most 400 MB', bytes <= 400 * 1048576, `${suite.data.build.mb} MB in ${files.length} files`);

  const refs = loadRefs(ROOT);
  const refHashes = new Set([...refs.values()].map((r) => sha(r.data)));
  const refNames = new Set([...refs.values()].map((r) => r.name.toLowerCase()));
  const leaked = files.filter((f) => refNames.has(path.basename(f).toLowerCase()) || refHashes.has(sha(fs.readFileSync(f))));
  suite.data.build.referenceImages = refs.size;
  suite.check('no reference image is shipped in the build', !leaked.length,
    refs.size ? `${refs.size} references compared by hash and name` : 'references not available on this machine; names under refs/ are never copied');

  // the build starts on its own, with nothing fetched from anywhere else
  const session = await open({ query: '?quality=high', root: DIST });
  try {
    await session.page.waitForTimeout(1500);
    const screen = await session.page.evaluate(() => window.__game.game.screen);
    suite.check('the build starts to its main menu', screen === 'menu', screen);
    suite.check('no request leaves the local server', !session.external.length, session.external.slice(0, 5).join(' ') || 'offline');
    suite.check('no console error or failed request while loading', !session.problems.length, session.problems.slice(0, 5).join(' | ') || 'clean');
  } finally {
    await session.close();
  }
}
