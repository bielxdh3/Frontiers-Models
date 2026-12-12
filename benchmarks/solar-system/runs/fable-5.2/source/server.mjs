// Minimal local static server for the browser preview. Binds to 127.0.0.1 only, serves files from
// this folder (or ./dist with --dist), sends no-store so edits show immediately, and has no backend.
// Usage: node server.mjs [port] [--dist]      (also importable: createStaticServer(root))
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
};

export const PROJECT_ROOT = here;

/** A static file server for `root`. Nothing is written, nothing is proxied, nothing leaves the machine. */
export function createStaticServer(root = here) {
  const base = resolve(root);
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let rel = decodeURIComponent(url.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = normalize(join(base, rel));
      if (file !== base && !file.startsWith(base + sep)) { res.writeHead(403); res.end('Forbidden'); return; }
      const info = await stat(file);
      if (!info.isFile()) throw new Error('not a file');
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
  });
}

/** Start on 127.0.0.1. port 0 picks a free port. Resolves to { server, port, url, close }. */
export function listen(root = here, port = 0) {
  return new Promise((resolvePromise, reject) => {
    const server = createStaticServer(root);
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const actual = server.address().port;
      resolvePromise({ server, port: actual, url: `http://127.0.0.1:${actual}/`, close: () => new Promise((r) => server.close(() => r())) });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const root = resolve(here, args.includes('--dist') ? 'dist' : '.');
  const portArg = args.find((a) => /^\d+$/.test(a));
  const port = Number(portArg || process.env.PORT || 5173);
  listen(root, port).then(({ url }) => {
    console.log(`Observatório do Sistema Solar — ${url}  (serving ${root})`);
  }, (err) => {
    console.error(err.code === 'EADDRINUSE' ? `Port ${port} is already in use. Try: node server.mjs ${port + 1}` : String(err));
    process.exit(1);
  });
}
