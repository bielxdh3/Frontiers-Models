// npm run verify (spec 13): build the game, run every test against the build,
// capture screenshots, video, audio and runtime statistics into verification/,
// and write verification/REPORT.md. Exits 1 if any check fails.
//   node tools/verify.mjs [--only=build,world,perf,...]
import fs from 'node:fs';
import path from 'node:path';
import { ensureBrowser, ROOT, serveFrom } from './lib/harness.mjs';
import { auditSuite } from './verify/audit.mjs';
import { buildSuite, DIST, makeBuild } from './verify/build.mjs';
import { captureSuite } from './verify/capture.mjs';
import { controlsSuite } from './verify/controls.mjs';
import { hygieneSuite } from './verify/hygiene.mjs';
import { journeySuite, nightSuite } from './verify/journey.mjs';
import { perfSuite } from './verify/perf.mjs';
import { critiqueSuite, writeReport } from './verify/report.mjs';
import { shotsSuite } from './verify/shots.mjs';
import { createSuite } from './verify/suite.mjs';
import { sweepSuite } from './verify/sweep.mjs';
import { worldSuite } from './verify/world.mjs';

const OUT = path.join(ROOT, 'verification');
const SUITES = [
  ['build', buildSuite], ['world', worldSuite], ['perf', perfSuite], ['controls', controlsSuite],
  ['journey', journeySuite], ['night', nightSuite], ['hygiene', hygieneSuite], ['audit', auditSuite],
  ['capture', captureSuite], ['shots', shotsSuite], ['sweep', sweepSuite], ['critique', critiqueSuite]
];

const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const unknown = only?.filter((n) => !SUITES.some(([s]) => s === n));
if (unknown?.length) {
  console.error(`unknown suite ${unknown.join()}; choose from ${SUITES.map(([n]) => n).join(', ')}`);
  process.exit(2);
}

fs.mkdirSync(path.join(OUT, 'evidence'), { recursive: true });
ensureBrowser();
makeBuild();
serveFrom(DIST);

// with --only, earlier results of the other suites stay in the report
const store = path.join(OUT, 'results.json');
const results = only && fs.existsSync(store) ? JSON.parse(fs.readFileSync(store, 'utf8')) : {};
for (const [name, body] of SUITES) {
  if (only && !only.includes(name)) continue;
  const suite = createSuite(name, path.join(OUT, 'logs'));
  results[name] = await suite.run((s) => body(s, { out: OUT }));
  fs.writeFileSync(store, JSON.stringify(results, null, 2));
}
const failures = writeReport(OUT, results);
console.log(failures.length ? `\n${failures.length} failing check(s); see verification/REPORT.md` : '\nAll checks passed; see verification/REPORT.md');
process.exit(failures.length ? 1 : 0);
