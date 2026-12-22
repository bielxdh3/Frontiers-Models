# Orbitarium

A living Solar System to travel through, and then to break. It runs in a desktop browser on WebGPU: no engine, no server, no
network, one folder of static files.

- **Observation** opens first: sunrise over Earth's night side, one long pull back, and then every world is a click away.
- **The sandbox** is one button away: the same system, now yours, with twenty tools. Planets are made of simulated matter as soon
  as something happens to them. Collisions are computed on the graphics card while you watch; nothing is played back.

The interface is in Brazilian Portuguese or English, whichever your browser prefers.

## Run it

The finished build is in `dist/`. It works from any static server, in any sub-folder, offline:

```
python -m http.server 8080 --directory dist
```

Then open <http://localhost:8080>. Opening `index.html` directly from disk does not work, because browsers only offer WebGPU and
modules to pages from `localhost` or `https`.

**You need** an up-to-date Chrome or Edge on a computer with a graphics card. It was made for a card like an RTX 3060 at
1920×1080 and up; on weaker ones the simulated time runs slower and matter becomes coarser, and the time strip shows the speed that is
really reached. If WebGPU is missing, the page says what to do.

## Build it

Node 22.12 or newer (20.19 works too).

```
npm install
npm run build
```

`npm run dev` starts a development server on port 5180, `npm run preview` serves the build on port 4173. The finished textures and
settled planets are part of the source (`public/`), so nothing has to be downloaded.

## Controls

| Everywhere | |
| --- | --- |
| Click a world or its name | fly there; another click changes the course |
| Drag | look around it (in the sandbox: the right button, with any tool) |
| Wheel | closer, farther |
| W A S D, arrows; Q E | free flight; down and up; hold Shift for speed |
| O or Home | back to the whole system |
| Space | pause and play |
| H | hide and show the interface |
| Esc | end a flight |

| In the sandbox | |
| --- | --- |
| Left button | belongs to the active tool |
| Right button, wheel | always the camera |
| Esc | back to the Hand; closes the scenarios and the replay |
| P | shows only the simulated particles, with their number and the frame rate |
| Shift | with Hand and Bodies: move up and down, out of the plane of the orbits. With Pull: push. With Heat: freeze |

**The twenty tools.** Each explains itself in one line in its panel and works on the first click.

| | |
| --- | --- |
| **Move** | Hand: drag and let go while moving to throw; pull the small handle of a selected body like a slingshot to aim. Launch: point and fire. Pull: hold. Spin: drag around a body |
| **Create** | Bodies: click to place, or press, pull and release to throw. Swarm: paint rocks, they fly the way you stroke. Ring: drag outward from a body. Sculpt: paint a shape, then let gravity have it (button or Space) |
| **Destroy** | Laser: hold and sweep. Slice: draw a line. Bomb: hold to charge, release. Black hole: click to drop, click it again to remove it |
| **Transform** | Mass: click a body, two sliders. Heat: hold. Material: choose, then click. Clone: press on a body and drag out a copy |
| **Universe** | Gravity: one dial, from nothing to ten times. Supernova: click a star. Antimatter: click. X-ray: click a body, then drag to turn the cut |

**Scenarios** (in the time strip) sets up one of twelve situations. **Replay** plays the last ten seconds again, three times slower,
while you move the camera freely. **Clear all**, **Restart** and **Leave** are in the upper right corner; **?** opens the short lesson again.

## What is where

| Folder | |
| --- | --- |
| `dist/` | the finished app |
| `src/sim/` | the matter solver, whole-body gravity, rings, replay memory |
| `src/render/` | drawing: surfaces, matter, air, rings, black holes, the picture's tone |
| `src/app/` | world, camera, clock, tools, scenarios |
| `src/ui/` | the interface, its words, icons and font |
| `public/` | textures, stars and settled planets |
| `tools/` | how textures and settled planets were made; how the pictures and films in `verification/` were taken |
| `lab/` | the bare solver in empty space, used to prove the physics first (`npm run dev`, then `/lab/physics.html`) |
| `docs/ARCHITECTURE.md` | how it works, and why |
| `verification/` | pictures, two films, and honest notes |

Credits for maps, star positions and the font: [ASSET-LICENSES.md](ASSET-LICENSES.md).
