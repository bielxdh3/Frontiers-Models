// Source server. The static build substitutes file-safe local resources.
export async function program(name) {
  const r = await fetch(new URL('./shaders/' + name + '.wgsl', import.meta.url))
  if (!r.ok) throw Error(name + ' unavailable')
  return r.text()
}
export async function textureFile(name) {
  const r = await fetch(new URL('../assets/' + name, import.meta.url))
  if (!r.ok) throw Error('Texture unavailable: ' + name)
  return r.blob()
}
export const preview = (name) => new URL('../assets/' + name, import.meta.url).href
