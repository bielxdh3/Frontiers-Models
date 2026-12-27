# Verification notes

Tested on an NVIDIA GeForce RTX 3070 Ti with Chrome 150 and WebGPU, at 1920×1080 unless a shot names another size.

## Frame rate

- Overview after the opening: about **100 fps**, no live particles.
- Fast head-on collision: **9565** live particles. The P HUD read **41 fps** just after contact; a five-second sample averaged **50 fps** (range 41–53).

## What still differs from the references

- Contact in `refs/inspiration/` keeps a sharp textured far side, a bright molten contact line, and a curtain of hot spray. Here the bodies stay textured until they open, then the picture becomes grainy particles. Heat tints the grains; it does not produce the same molten splash.
- Birth of the Moon deforms Earth and the Mars-mass body and throws debris, but the debris does not settle into a bound disc. `13-debris-disc.png` still shows both bodies nearby.
- The black-hole pass stretches Earth into an egg or teardrop. It does not draw the planet into a long ribbon or a hot spiral around a visible hole, and there is no gravitational lensing.
- Laser leaves a trench on the textured surface. It is not the glowing cut canyon in the laser reference. In P view the trench is hidden by the large particle discs.
- Saturn’s rings on arrival are readable. Flying into them shows regular ice grains, not the irregular chunks in the ring photograph.
- `25-mars.png` shows the polar cap and dark canyon-like albedo in partial light, not a close low-light canyon panorama.
- Opened bodies, x-ray, and P view stay coarse because one drawn grain is one simulated particle.

## Simplifications

- Intact worlds move with double-precision Kepler / N-body on the CPU. GPU SPH starts when tides, a collision, or a tool convert a body.
- A calm particle body keeps its textured mesh until it is opened or shattered. Interior particles stay hidden while that mesh is shown.
- Exploration scale enlarges bodies and compresses distances. Proportional scale uses true sizes.
- Ring grains skip SPH pressure and bounce off an intact planet. They feel body gravity.
- Particle count is capped at 24576. Earth plus a Mars-mass body in the collision scenarios uses 9565 particles.
- Stars keep a surface mesh. Only torn stellar matter becomes particles.
- Replay stores recent simulated states and plays them back slowly.

## What does not work, or only partly works

- Moon-birth does not form a debris disc or a new moon.
- The black-hole scenario tears Earth, but the result is a stretched blob rather than a stream around the hole. Periapsis in the scenario is 148,000 km so the tear is visible; the brief’s 265,000 km pass stretched less.
- Slow, grazing, and fast hits give different pictures, but slow contact does not finish as one smooth hot merged world, and fast disruption stays two grainy clouds.
- Calm bodies do not return from particles to a scarred whole world after they have opened.
- Black-hole lensing is not drawn.
- P view is honest about particle count, but Laser and Bomb look like solid discs there.
- Observation lighting on the Sun and Jupiter is flatter than the photographic references.
