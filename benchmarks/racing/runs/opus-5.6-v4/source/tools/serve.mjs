// Tiny static file server for the finished build: node tools/serve.mjs [folder] [port]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.otf': 'font/otf', '.txt': 'text/plain; charset=utf-8', '.webm': 'video/webm' };
/** Serves a folder on 127.0.0.1; port 0 picks a free one. */
export function serve(root, port = 0) {
  const base = path.resolve(root), srv = http.createServer((q, r) => {
    let p; try { p = decodeURIComponent(new URL(q.url, 'http://localhost').pathname); } catch { r.writeHead(400).end(); return; } if (p.endsWith('/')) p += 'index.html'; const f = path.resolve(base, '.' + p); if (f !== base && !f.startsWith(base + path.sep)) { r.writeHead(403).end(); return; }
    fs.stat(f, (e, s) => { if (e || !s.isFile()) { r.writeHead(404, { 'content-type': 'text/plain' }).end('not found'); return; } const h = { 'content-type': MIME[path.extname(f).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' }, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? ''); let a = 0, b = s.size - 1; if (m && (m[1] || m[2])) { a = m[1] ? Number(m[1]) : Math.max(0, s.size - Number(m[2])); if (m[1] && m[2]) b = Math.min(b, Number(m[2])); if (a > b) { r.writeHead(416, { 'content-range': `bytes */${s.size}` }).end(); return; } r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${s.size}`, 'content-length': b - a + 1 }); } else r.writeHead(200, { ...h, 'content-length': s.size }); if (q.method === 'HEAD' || !s.size) r.end(); else fs.createReadStream(f, { start: a, end: b }).on('error', () => r.destroy()).pipe(r); });
  }); return new Promise((ok, no) => { srv.once('error', no); srv.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, close: () => new Promise(e => srv.close(e)) })); });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const root = process.argv[2] ?? 'dist', s = await serve(root, Number(process.argv[3] ?? 4173)); console.log(`Costa Brisa is running at ${s.url}  (folder: ${root}, stop with Ctrl+C)`); }
