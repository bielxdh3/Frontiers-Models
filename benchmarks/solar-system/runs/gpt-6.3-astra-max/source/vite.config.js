import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Generate a revisioned, same-origin allow-list from the finished production build.
export default defineConfig({
  plugins: [
    {
      name: 'offline-assets',
      apply: 'build',
      writeBundle({ dir }) {
        const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(
          (e) => e.isFile() && e.name !== 'worker.js',
        )
        const hash = createHash('sha256'),
          paths = []
        for (const f of files) {
          const path = join(f.parentPath, f.name)
          paths.push('/' + path.slice(dir.length + 1).replaceAll('\\', '/'))
          hash.update(readFileSync(path))
        }
        const script = readFileSync('src/worker.js', 'utf8')
        const version = hash.update(script).digest('hex').slice(0, 16)
        writeFileSync(
          join(dir, 'worker.js'),
          'const cacheName="solar-' + version + '", paths=' + JSON.stringify(paths) + ';\n' + script,
        )
      },
    },
  ],
})
