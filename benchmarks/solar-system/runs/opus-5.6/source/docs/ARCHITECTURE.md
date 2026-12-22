# Orbitarium: how it works, and why

Notes for whoever maintains this. Raw WebGPU, TypeScript, Vite. No rendering engine: the scene is spheres, particles, rings, a sky and
a filmic finish, and full control of the pipelines matters more than a scene graph. The interface is hand-written DOM and CSS.

## The one idea

There are two descriptions of the same world, and they hand over to each other without anybody noticing:

1. **Whole bodies** (`src/app/world.ts`, `src/sim/nbody.ts`): mass, radius, place, velocity, spin, in doubles on the CPU. Everything
   attracts everything, with a fourth-order symplectic integrator (PEFRL) whose step follows the fastest pair.
2. **Matter** (`src/sim/matter.ts`, `solver.ts`, `wgsl*.ts`): particles on the graphics card that attract each other, resist being
   compressed, heat up, melt, boil and cool.

The picture is a third thing. `src/app/scale.ts` maps true space to what is drawn; physics never sees it.

## Units

Length 1000 km, speed km/s, time 1000 s, mass 1e24 kg. Then G = 66.743, pressure is in TPa, density in 1e6 kg/m³, specific energy in
MJ/kg, temperature in 1000 K. Particles live in coordinates relative to the freely falling centre of their group, so 32-bit floats never
meet astronomical distances.

## The matter solver

Smoothed particle hydrodynamics with self-gravity, all in compute shaders. Per frame: histogram-equalised Hilbert keys, radix sort,
sorted working copy. Per substep: refit an implicit tree, one walk per particle for gravity *and* neighbours, density, forces, integration.
The graphics card picks each step itself from the fastest signal in the matter; the CPU only sets how much time should pass.

- **Tree.** Leaves of 8 consecutive particles, fan-out 4, 2048 particles per root. The walk is index arithmetic, without pointers. 0.3 % rms
  error against direct summation at an opening angle of 0.62; 0.78 is used while playing, up to 0.98 when the card cannot keep up.
- **Density** is relative: how much of its rest volume a particle's surroundings fill. Different materials and sizes mix without spurious pressure at their borders.
- **Equation of state.** Murnaghan cold curve plus Grüneisen thermal pressure, and vapour above the cohesion energy. Gas giants use
  p = K/2 η² plus thermal pressure (an n = 1 polytrope), whose radius hardly depends on mass, as for the real ones.
- **Strength.** The small imbalance of a calm body is measured when it becomes particles and subtracted while its material is intact.
  Calm worlds stay still, irregular ones keep their shape. Broken or molten matter gets no such help.
- **Small worlds are computed softer than they are** (`profile.ts`, `softness`): their sound is far faster than anything that happens to
  them, and would only dictate tiny steps.

One set of constants (`materials.ts`) serves every scenario, throw and tool.

## Three states of matter

- **Domain**: simulated in full. Up to eight groups at a time; a ninth joins the nearest.
- **Resting**: calm again, frozen in the body's own frame exactly as the simulation left it. Mass, momentum and spin go back to the whole body.
- **Adrift**: loose debris that touches nothing and only follows gravity, still on the graphics card. It fades after about four minutes.

**In.** A calm body becomes matter when tides begin to matter (`Sandbox.foresee`), or at once when a tool strikes. It is filled from an
arrangement settled in advance (`tools/settle.mjs`), with pressure, density and temperature solved for its real mass and radius.
**Out.** A worker (`cluster.worker.ts`) looks for clumps that hang together, are bound and have calmed down. Which body a clump *is* follows from
its place and from where its particles came from. Clumps nobody knows yet become fragments; one that circles a larger body becomes a young moon.
A body that came through untouched is whole again exactly as it was; anything else keeps its particles, scars and heat for good.

Gravity never notices: whole bodies pull on particles and particles on whole bodies, with recoil, in every state.

## Drawing matter

Particles are the physics, not the picture (`src/render/matter.ts`):

- **Skin.** The old surface, with its maps, is a mesh fitted to the particles beneath it by moving least squares. That is exact for any
  stretching, so the change into particles cannot be seen, and an untouched side stays as sharp as before. Where matter melts or tears, the skin opens.
- **Exposed matter** is blended from the particles into one smooth surface with real normals and temperatures.
- **Spray.** Each loose particle carries 8 to 24 small grains, placed between it and its companions, so that spray reads as streams and sheets.
- **P** draws the solver's particles and nothing else: one dot each, in the colour of the body it came from, shaded with the outward direction the solver has for it.

Colour follows heat the way a camera sees glowing rock: deep red, orange, yellow, white (`GLOW` in `wgsl/common.ts`).

## Rings, stars, black holes

- **Rings** (`src/sim/rings.ts`): 147,456 grains each. Calm grains follow the orbit formula and are drawn as one sheet with a hole where grains have
  left. Whatever something pulls at is integrated under everybody's gravity. Grains that meet lose their random motion, so a wake closes after some orbits.
- **Stars** keep their surface. Gas torn from one is simulated matter. A star that meets a black hole is drained into it.
- **Black holes** are drawn, and capture, at the size of a small planet (3.2 thousand km for a solar mass). Light paths around them are bent in the
  finished linear picture. Their hot disc is fed by what they really swallow.
- **Supernova**: the shell is drawn; what it does to a planet is heat and a push on that planet's particles.

## Exploration scale

Everything depends on the distance from the camera to the nearest body. Interplanetary distances are compressed about a fixed inertial origin, not at all near a
body and fully in the overview. A body has a smallest apparent size, so coming closer only ever makes it larger. Two bodies are drawn apart by
(R₁+R₂)(1 + c·ln x), where x is their true distance in units of their true radii: x = 1 is contact in both worlds. Debris, and bodies about to touch, share
one factor for sizes and distances.

## Time

One clock. The wanted rate is a wish: the solver takes as many steps as fit into a frame, and what it reached is what the time strip shows. Meetings of
large bodies, tools and supernovae ask for a rate at which they can be watched; whoever touches the speed or the camera is not overruled afterwards.
If the card falls behind, first the opening angle grows, then the deep interior is joined into fewer particles, where nobody can see it.

## Replay

About fifteen times a second, place, motion, heat and surface of every particle go into 16 bytes, on the graphics card, together with ring grains and the wounds
of the skins (`record.ts`). The replay (`replay.ts`) puts a second cast on the stage, moves it along smooth curves through the recorded places, and draws
it with the same renderer, from any angle. The living world waits untouched. At most about 200 MB.

## What the physics gives

Earth and a body with the mass and size of Mars, 6.61 units (1e24 kg) in all, measured in the finished app:

| | |
| --- | --- |
| Slow, 1.0×, 0° | one body with 99.7 % of the matter |
| Grazing, 2.0×, 55° | hit and run: the smaller one goes on with 80 % of its mass at 17 km/s; 1 % escapes as debris |
| Fast, 5.0×, 0° | shattering: 60 % leaves for good, the largest remnant holds 22 % |
| Birth of the Moon, 1.0×, 45° | about 3 % stays in orbit, two to three lunar masses, partly gathered into one or two young moons |

Every run differs in detail: the collisions are chaotic, and nothing decides them in advance.

## Lessons paid for

- Kernels must shrink when matter is compressed, or neighbour lists overflow in shocks and energy appears from nowhere.
- The graphics card must own the step. A step chosen from numbers that are three frames old is a step too long.
- Match clumps to bodies *before* moving the frame of reference. Otherwise Earth ends up as a nameless fragment.
- Ring discs seen at a slant overlap more than their area suggests. Count layers per area on the screen.
- `target`, `pass`, `from` and `final` are reserved words in WGSL.
