// Cells of the foliage cluster atlas. tools/build-foliage.mjs composes the
// atlas from the ambientCG leaf scans; vegetation.js maps its cards onto it.
export const ATLAS_GRID = 4;

export const CELLS = [
  'pineA', 'pineB', 'cypressA', 'cypressB',
  'oliveA', 'oliveB', 'broadA', 'broadB',
  'ivy', 'oleander', 'bougain', 'broom',
  'grass', 'dryGrass', 'palm', 'herb'
];

/** UV rectangle of a cell for textures loaded bottom-up: [u0, v0, u1, v1]. */
export function cellRect(name) {
  const i = CELLS.indexOf(name);
  if (i < 0) throw new Error(`unknown foliage cell ${name}`);
  const col = i % ATLAS_GRID, row = Math.floor(i / ATLAS_GRID);
  const s = 1 / ATLAS_GRID;
  return [col * s, 1 - (row + 1) * s, (col + 1) * s, 1 - row * s];
}
