import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const root = fileURLToPath(new URL('../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= fileURLToPath(new URL('../.playwright/', import.meta.url));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Launch the unified verifier with npm run verify.');
function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, env: process.env, stdio: 'inherit' });
    child.on('error', reject); child.on('exit', (code, signal) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} failed (${code ?? signal})`)));
  });
}
const { chromium } = await import('@playwright/test');
if (!existsSync(chromium.executablePath())) {
  console.log('Installing Playwright Chromium into the project-local browser cache…');
  await run(process.execPath, ['node_modules/playwright/cli.js', 'install', 'chromium']);
}
const steps = [
  ['Node test suite', process.execPath, ['--test']],
  ['Production build', process.execPath, [npm, 'run', 'build']],
  ['P1 skeleton and handling', process.execPath, ['verification/p1.mjs']],
  ['P2 pipeline and hero cars', process.execPath, ['verification/p2.mjs']],
  ['P3 waterfront', process.execPath, ['verification/p3.mjs']],
  ['P4 zones and Night', process.execPath, ['verification/p4.mjs']],
  ['P5 race, AI, audio and HUD', process.execPath, ['verification/p5.mjs']],
  ['P6 final captures, sweep and runtime metrics', process.execPath, ['verification/p6.mjs']],
  ['Full-lap WebM and master-bus WAV', process.execPath, ['verification/media.mjs']],
];
for (const [label, command, args] of steps) { console.log(`\n=== ${label} ===`); await run(command, args); }
console.log('\nAll verification stages completed. See verification/logs, scene-stats.json and media evidence.');
