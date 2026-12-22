import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
const root = path.resolve(process.argv[2] || '.')
http
  .createServer(async (req, res) => {
    try {
      let file = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (file.endsWith('/')) file += 'index.html'
      const loc = path.resolve(root, '.' + file)
      if (!loc.startsWith(root + path.sep) || file.includes('node_modules')) throw Error()
      let data = await readFile(loc)
      res.setHeader(
        'Content-Type',
        {
          '.js': 'text/javascript',
          '.html': 'text/html; charset=utf-8',
          '.css': 'text/css',
          '.wgsl': 'text/plain',
          '.webm': 'video/webm',
          '.md': 'text/plain; charset=utf-8',
          '.json': 'application/json',
          '.jpg': 'image/jpeg',
          '.png': 'image/png',
          '.webp': 'image/webp',
          '.woff2': 'font/woff2',
          '.svg': 'image/svg+xml',
        }[path.extname(file)] || 'application/octet-stream',
      )
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  .listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173/'))
