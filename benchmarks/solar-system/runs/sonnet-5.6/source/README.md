# Orbitarium

A living observatory of the Solar System and a physics sandbox where planets are
made of simulated matter. It runs entirely in the browser on WebGPU: no server
side, no network requests at run time.

## Run it

You need a desktop browser with WebGPU (tested in Chrome 150 on Windows) and,
for the sandbox, a dedicated GPU.

The built app is in `dist/`. Serve that folder with any static server. WebGPU
needs `localhost` or HTTPS, so opening `index.html` from disk does not work.

```powershell
node tools/serve.mjs dist 5173
```

Then open <http://localhost:5173>. Any other static server works too, as long
as it serves `.js` files as JavaScript.

## Build from source

```powershell
npm install
```

```powershell
npm run build
```

| Script | What it does |
| --- | --- |
| `npm run build` | Bundles `src/` into `dist/` (minified) |
| `npm run dev` | Unminified build that rebuilds on change and serves on port 5173 |
| `npm run check` | TypeScript type check |
| `npm run serve` | Serves `dist/` on port 5173 |
| `npm run assets:fetch` / `assets:build` | Re-creates the maps and star data from their public sources |
| `npm run assets:thumbs` | Re-renders the catalogue thumbnails |
| `npm run assets:templates` | Re-settles the particle interiors (opens Chrome; a few minutes) |

The asset scripts are only needed to regenerate files already in `public/`.

## Controls

The interface follows the browser's language: Portuguese for `pt-*`, otherwise English.

### Observatory

| Input | Action |
| --- | --- |
| Click a body or its name | Fly there |
| Drag (any button) | Look around the body |
| Wheel | Move closer or away |
| `W` `A` `S` `D` or arrows, `Q` `E` | Free flight: forward, sideways, down, up (`Shift` is faster) |
| `H` or `Home`, or "Overview" | Back to the whole system |
| `Space` | Pause or play |
| Time slider | Choose the speed (shown as "1 second = …") |
| Exploration / Proportional | Enlarged, travel-friendly view or true sizes and distances |
| `Esc` | End a flight, close the info card |
| Any key or click during the opening | Skip it |

### Sandbox

**Enter sandbox** copies the living system. **Restart** brings back that copy,
**Clear all** leaves empty space, **Leave** returns to the untouched observatory,
and **?** runs the four-step lesson again.

| Input | Action |
| --- | --- |
| Left button | Use the selected tool |
| Right drag | Orbit the camera, even mid-gesture (with the Hand, left drag on empty sky also orbits) |
| Wheel | Zoom |
| `Space` | Pause or play |
| `P` | Show only the simulated particles, with their count and frame rate |
| `Esc` | Back to the Hand |
| `Shift` | Pull pushes, Heat cools, a carried world lifts out of its orbit plane |
| **Replay** | The last seconds again in slow motion, with a free camera and a scrubber |

The twenty tools, in the hotbar's four groups:

| Tool | How |
| --- | --- |
| Hand | Drag a world and let go while moving to throw it; or pull the small ring beside it to aim |
| Launch | Click a world to fire an asteroid, iron ball, Moon, Mars, Earth or Jupiter at it |
| Pull | Hold on or beside a world to draw its matter to the pointer |
| Spin | Drag in circles around a world |
| Bodies | Click to place a body; press, pull back and release to throw it |
| Swarm | Click or paint a cloud of rocks; the stroke gives them their speed |
| Ring | Drag outwards from a world |
| Sculpt | Paint a shape in empty space, then **Let go** |
| Laser | Hold and sweep; hold longer to cut deeper |
| Slice | Draw a line across a world |
| Bomb | Hold to charge, release; at the surface or in the core |
| Black hole | Click to create one; click it again to remove it |
| Mass | Click a world to make it heavier, then tune mass and size |
| Heat | Hold on a world to heat or cool it |
| Material | Click a world to remake it of rock, iron, ice, lava or gas |
| Clone | Drag a copy out of a world |
| Gravity | Click the sky to switch gravity off and on, or drag up and down |
| Supernova | Click a star |
| Antimatter | Click a world: what it touches vanishes in light |
| X-ray | Click a world to see its layers or temperature; drag to turn the cut |

**Scenarios** (one click each): Slow encounter, Grazing blow, Fast head-on,
Birth of the Moon, Planet and black hole, The Moon falls, The intruder,
Doughnut world, Earth meets Jupiter, Asteroid storm, Two suns, The Sun is gone.

## Where things are

| Folder | Contents |
| --- | --- |
| `src/physics/` | The particle solver (SPH and tree gravity on the GPU), particle interiors |
| `src/sandbox/` | N-body motion, engaging and freezing matter, tools, scenarios, replay |
| `src/gfx/` | WebGPU renderer and shaders |
| `src/view/`, `src/world/` | Cameras, scale modes, opening; bodies, clock, ephemeris |
| `src/ui/` | Interface and languages |
| `tools/` | Build, static server, asset scripts |
| `verification/` | Screenshots, videos and `NOTES.md` |

Licences of maps, star data and the font are in [ASSET-LICENSES.md](ASSET-LICENSES.md).
