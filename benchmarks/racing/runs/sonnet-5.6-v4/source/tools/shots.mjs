// Capture the mandatory screenshots. node tools/shots.mjs [name …] [--out=dir]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gpuName, open, ROOT } from './lib/harness.mjs';
import { POSES } from './poses.mjs';

const POSE_PAGE = path.join(ROOT, 'tools', 'lib', 'pose-page.js');

export async function captureShots(outDir, names = [], log = console.log) {
  fs.mkdirSync(outDir, { recursive: true });
  const wanted = POSES.filter((p) => !names.length || names.some((n) => p.name === n || p.name.split('-')[0] === n));
  const problems = [];
  for (const quality of ['high', 'low']) {
    const group = wanted.filter((p) => (p.quality || 'high') === quality);
    if (!group.length) continue;
    // one page per pose: no pose inherits state (skid marks, camera, damping) from another
    for (const pose of group) {
      const session = await open({ query: `?quality=${quality}` });
      try {
        await session.page.addScriptTag({ path: POSE_PAGE });
        const run = pose.sameAs ? POSES.find((p) => p.name === pose.sameAs).run : pose.run;
        await session.page.evaluate(run);
        await session.page.screenshot({ path: path.join(outDir, `${pose.name}.png`) });
        log(`shot ${pose.name} (${quality}) on ${await gpuName(session.page)}`);
      } catch (error) {
        problems.push(`${pose.name}: ${error.message}`);
      } finally {
        problems.push(...session.problems.map((p) => `${pose.name}: ${p}`));
        await session.close();
      }
    }
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const out = args.find((a) => a.startsWith('--out='))?.slice(6) || path.join(ROOT, 'verification');
  const problems = await captureShots(out, args.filter((a) => !a.startsWith('--')));
  if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; }
}
