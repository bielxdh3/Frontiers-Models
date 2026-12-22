// Bundles src/ into dist/: a static site with index.html at its root and only relative paths.
//   node tools/build.mjs            production build
//   node tools/build.mjs --dev      unminified with source maps
//   node tools/build.mjs --serve    build, then serve dist/ on http://localhost:5173
import { build, context } from 'esbuild';
import { cpSync, mkdirSync, copyFileSync, statSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
const dev = process.argv.includes('--dev') || process.argv.includes('--serve');
const serve = process.argv.includes('--serve');

mkdirSync(dist, { recursive: true });

// Copy a file only when the source is newer, so large textures are not rewritten on every build.
function syncDir(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const a = join(from, entry.name);
    const b = join(to, entry.name);
    if (entry.isDirectory()) syncDir(a, b);
    else if (!existsSync(b) || statSync(a).mtimeMs > statSync(b).mtimeMs || statSync(a).size !== statSync(b).size) {
      mkdirSync(dirname(b), { recursive: true });
      copyFileSync(a, b);
    }
  }
}

function copyStatic() {
  copyFileSync(join(root, 'src', 'index.html'), join(dist, 'index.html'));
  copyFileSync(join(root, 'src', 'ui', 'styles.css'), join(dist, 'styles.css'));
  syncDir(join(root, 'public'), dist);
  const fontDir = join(root, 'node_modules', '@fontsource-variable', 'manrope', 'files');
  mkdirSync(join(dist, 'fonts'), { recursive: true });
  for (const f of ['manrope-latin-wght-normal.woff2', 'manrope-latin-ext-wght-normal.woff2']) copyFileSync(join(fontDir, f), join(dist, 'fonts', f));
  cpSync(join(root, 'ASSET-LICENSES.md'), join(dist, 'ASSET-LICENSES.md'), { force: true });
}

const options = {
  entryPoints: [join(root, 'src', 'main.ts')],
  bundle: true,
  format: 'esm',
  target: 'es2023',
  outfile: join(dist, 'app.js'),
  minify: !dev,
  sourcemap: dev ? 'linked' : false,
  legalComments: 'none',
  logLevel: 'warning',
};

if (!dev && existsSync(join(dist, 'app.js.map'))) rmSync(join(dist, 'app.js.map'));

await build(options);
copyStatic();
console.log('built dist/');

if (serve) {
  const { startServer } = await import('./serve.mjs');
  startServer(dist, 5173);
  const ctx = await context(options);
  await ctx.watch();
  console.log('serving http://localhost:5173 and watching src/*.ts');
}
