import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const archive = resolve(root, 'assets');
const orbitarium = JSON.parse(readFileSync(resolve(root, 'benchmarks/solar-system/RUNS.json'), 'utf8'));
const racing = JSON.parse(readFileSync(resolve(root, 'benchmarks/racing/RUNS.json'), 'utf8'));

const orbitById = new Map(orbitarium.runs.map(run => [run.id, run]));
const orbitRuns = orbitarium.current_arena.map(id => {
  const run = orbitById.get(id);
  if (!run) throw new Error('Missing Orbitarium reference: ' + id);
  return run;
});
const racingById = new Map(racing.runs.map(run => [run.id, run]));
const racingRuns = racing.current_arena.map(id => {
  const run = racingById.get(id);
  if (!run) throw new Error('Missing current Racing run: ' + id);
  return run;
});
const currentRunCount = racingRuns.length + orbitRuns.length;
const expectedRacing = ['opus-5.6-v4', 'sonnet-5.6-v4', 'fable-5.2-v4', 'gpt-6.2-sol-v3.5', 'gemini-4-neon-v3.5', 'kimi-k3.1-pro-v4', 'gpt-6.3-astra-persistent-v4', 'gpt-6.3-astra-max-v4'];
const expectedOrbitarium = ['opus-5.6-source', 'sonnet-5.6-source', 'gpt-6.3-astra-max-v3-source', 'gpt-6.3-astra-persistent-v3-source', 'gpt-6.1-sol-source', 'grok-4.7-solar-source', 'gemini-4-argon-source', 'fable-5.2-source'];
if (JSON.stringify(racing.current_arena) !== JSON.stringify(expectedRacing) ||
    JSON.stringify(orbitarium.current_arena) !== JSON.stringify(expectedOrbitarium) ||
    racing.current_prompt !== 'racing-v4' ||
    racing.legacy_runs.length !== 3 ||
    racingRuns.some(run => !run.display_status.startsWith('current-') ||
      [...racing.legacy_runs, ...racing.superseded_runs, ...racing.non_frontier_runs].includes(run.id) ||
      (run.live_url !== null && !run.live_url?.startsWith('https://')) ||
      run.live_url !== run.site_url) ||
    orbitRuns.some(run => orbitarium.non_frontier_or_outdated.includes(run.id) ||
      (run.live_url !== null && !run.live_url?.startsWith('https://')))) {
  throw new Error('Hero expects eight current Racing runs and eight current Orbitarium references');
}

const escape = value => String(value).replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;').replaceAll('"', '&quot;');

function badge({ run, x, y, width, accent, benchmark }) {
  return `<g data-role="run" data-benchmark="${benchmark}" data-model="${escape(run.id)}">
    <rect x="${x}" y="${y}" width="${width}" height="56" rx="11" fill="#0e2034" stroke="#25415d"/>
    <rect x="${x + 1}" y="${y + 1}" width="4" height="54" rx="2" fill="${accent}"/>
    <circle cx="${x + 20}" cy="${y + 28}" r="4" fill="${accent}"/>
    <text x="${x + 36}" y="${y + 34}" font-size="${run.model.length > 21 ? 13 : width < 200 ? 14 : 18}" font-weight="650" fill="#eef6ff">${escape(run.model)}</text>
  </g>`;
}

// Three badges per row; an incomplete last row is centred.
const badgeX = (i, total) => {
  const inRow = Math.min(3, total - Math.floor(i / 3) * 3);
  return 650 + (3 - inRow) * 119.5 + (i % 3) * 239;
};

const racingBadges = racingRuns.map((run, i) => {
  return badge({ run, x: badgeX(i, racingRuns.length), y: [153, 211, 269][Math.floor(i / 3)], width: 225,
    accent: ['#b5b2ff', '#ff99cc', '#f4a1ed', '#78dad1', '#facc6b', '#a2f7b6', '#9ec5ff', '#c8b6ff', '#ffcf91'][i], benchmark: 'racing' });
}).join('\n    ');
const orbitBadges = orbitRuns.map((run, i) =>
  badge({ run, x: badgeX(i, orbitRuns.length), y: 455 + Math.floor(i / 3) * 62,
    width: 225, accent: ['#facc6b', '#aaa7ff', '#d2a2ff', '#72dfbd', '#83caff', '#f4a1ed', '#ffcf91', '#a2f7b6'][i], benchmark: 'orbitarium' })
).join('\n    ');

const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 712" role="img" aria-labelledby="title desc">
  <title id="title">Frontier Models — Racing and Orbitarium benchmark collection</title>
  <desc id="desc">${currentRunCount} featured runs across two benchmarks: ${racingRuns.length} Racing (${escape(racingRuns.map(run => run.model).join(', '))}) and ${orbitRuns.length} Orbitarium (${escape(orbitRuns.map(run => run.model).join(', '))}).</desc>
  <defs>
    <linearGradient id="base" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#080f1d"/>
      <stop offset=".52" stop-color="#0b1726"/>
      <stop offset="1" stop-color="#101e35"/>
    </linearGradient>
    <linearGradient id="race" x1="0" y1="0" x2="1" y2=".35">
      <stop stop-color="#302337"/>
      <stop offset=".57" stop-color="#222235"/>
      <stop offset="1" stop-color="#142737"/>
    </linearGradient>
    <linearGradient id="orbit" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#17283b"/>
      <stop offset="1" stop-color="#14243a"/>
    </linearGradient>
    <linearGradient id="rail" x1="0" y1="0" x2="1" y2="0">
      <stop stop-color="#ffb76b"/>
      <stop offset="1" stop-color="#80e9f2"/>
    </linearGradient>
    <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M36 0H0V36" fill="none" stroke="#4b6386" stroke-opacity=".12" stroke-width=".8"/>
    </pattern>
    <clipPath id="canvas"><rect width="1440" height="712" rx="30"/></clipPath>
  </defs>
  <g clip-path="url(#canvas)" font-family="Inter,Segoe UI,Arial,sans-serif">
    <rect width="1440" height="712" fill="url(#base)"/>
    <rect width="1440" height="712" fill="url(#grid)"/>
    <path d="M0 0H12V712H0Z" fill="url(#rail)"/>
    <path d="M42 37H555" stroke="#33445b" stroke-width="1"/>
    <g opacity=".34" stroke="#50708f" stroke-width="1" fill="none">
      <path d="M0 485L585 -100M0 560L605 -45M115 560L675 0"/>
      <path d="M0 505H585M0 540H585"/>
    </g>
    <g transform="translate(0 31)">
    <text x="66" y="220" font-size="88" font-weight="800" letter-spacing="-4" fill="#f1f6fd">FRONTIER</text>
    <text x="66" y="313" font-size="88" font-weight="800" letter-spacing="-4" fill="#f1f6fd">MODELS</text>
    <rect x="73" y="345" width="108" height="5" rx="2.5" fill="#ffb76b"/>
    <rect x="181" y="345" width="116" height="5" rx="2.5" fill="#85e4eb"/>
    <g data-role="current-run-count" aria-label="${currentRunCount} featured runs: ${racingRuns.length} Racing and ${orbitRuns.length} Orbitarium">
      <text x="69" y="448" font-size="68" font-weight="800" letter-spacing="-2" fill="#f1f6fd">${String(currentRunCount).padStart(2, '0')}</text>
      <text x="188" y="412" font-size="21" font-weight="700" fill="#b7cbe1">FEATURED RUNS</text>
      <text x="188" y="442" font-size="17" font-weight="600" fill="#85e4eb">${racingRuns.length} Racing · ${orbitRuns.length} Orbitarium</text>
    </g>
    </g>
    <g data-benchmark="racing">
      <rect x="613" y="51" width="775" height="280" rx="22" fill="url(#race)" stroke="#7d5565" stroke-opacity=".8"/>
      <path d="M649 67H929" stroke="#fdaf6d" stroke-width="3" stroke-linecap="round"/>
      <text x="1335" y="84" text-anchor="end" font-size="17" font-weight="700" fill="#ffc99d">FEATURED RUNS</text>
      <g stroke="#ec9b70" fill="none" stroke-linecap="round" opacity=".27">
        <path d="M1050 88h283M1135 99h199M1224 111h111" stroke-width="2"/>
        <path d="M1000 143l29 -25 40 19 22 -17 46 19 32 -20 65 25 46 -20 46 20" stroke-width="1.4"/>
      </g>
      <text x="649" y="137" font-size="38" font-weight="800" fill="#fff5ed">Racing-bench</text>
      ${racingBadges}
    </g>
    <g data-benchmark="orbitarium">
      <rect x="613" y="345" width="775" height="332" rx="22" fill="url(#orbit)" stroke="#3e617f" stroke-opacity=".8"/>
      <path d="M649 362H929" stroke="#83caff" stroke-width="3" stroke-linecap="round"/>
      <g opacity=".25" fill="none" stroke="#8eb6f0" stroke-width="1.2">
        <path d="M1162 307l22 24 42 -10 26 28 39 -15 38 19"/>
        <path d="M1204 318l-12 34 46 21 31 -24"/>
        <circle cx="1184" cy="331" r="3" fill="#9fc9ff"/>
        <circle cx="1226" cy="321" r="3" fill="#9fc9ff"/>
        <circle cx="1252" cy="349" r="3" fill="#9fc9ff"/>
        <circle cx="1291" cy="334" r="3" fill="#9fc9ff"/>
      </g>
      <text x="649" y="427" font-size="38" font-weight="800" fill="#f0f8ff">Orbitarium-bench</text>
      ${orbitBadges}
    </g>
  </g>
</svg>
`;
writeFileSync(resolve(archive, 'frontier-models-hero-v7.svg'), hero);
console.log(`Rendered Frontier Models collection hero: Racing featured ${racingRuns.length} + Orbitarium current ${orbitRuns.length}.`);
