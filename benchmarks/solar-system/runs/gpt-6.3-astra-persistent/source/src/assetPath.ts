// The optional single-file edition carries its own read-only bundle. Local preview
// requests the same paths as ordinary static files, with no extra fetch service.
const source = typeof document !== 'undefined' ? document.getElementById('local-assets') : null
export const embedded = !!source
const files: Record<string, [string, string]> = source ? JSON.parse(source.textContent || '{}') : {}
const urls = new Map<string, string>()
if (source) {
  source.textContent = ''
  source.remove()
}
export function assetPath(path: string) {
  if (!Object.hasOwn(files, path)) return path
  const existing = urls.get(path)
  if (existing) return existing
  const [type, encoded] = files[path]
  const raw = atob(encoded)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const url = URL.createObjectURL(new Blob([bytes], { type }))
  urls.set(path, url)
  files[path][1] = ''
  return url
}
