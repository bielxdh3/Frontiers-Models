import { createServer } from 'node:http'
import { stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { resolve, sep, extname } from 'node:path'
import { pathToFileURL } from 'node:url'

const mime = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.wgsl': 'text/plain',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
}
export function serve(port = 0, dir = '.') {
  const base = resolve(dir)
  return new Promise((ok, fail) => {
    const server = createServer(async (req, res) => {
      try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
        const file = resolve(base, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''))
        if (!file.startsWith(base + sep) || !(await stat(file)).isFile()) throw Error()
        res.writeHead(200, {
          'content-type': mime[extname(file)] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        })
        createReadStream(file).pipe(res)
      } catch {
        res.writeHead(404).end('Not found')
      }
    })
    server.on('error', fail)
    server.listen(port, '127.0.0.1', () =>
      ok({ server, url: 'http://127.0.0.1:' + server.address().port + '/' }),
    )
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { url } = await serve(Number(process.env.PORT || 4173), process.argv[2])
  console.log('Orbitarium  ' + url)
}
