# Verification notes

## Test setup

- NVIDIA GeForce RTX 3070 Ti, Ryzen 7 5700G, Windows 11.
- Google Chrome 150.0.7871.127.
- Stills: the built app at 1920×1080 (`20` and `21` at 1280×720 and 2560×1440),
  driven by real mouse and keyboard events (Playwright). No debug hooks.
- Videos: real-time tab capture. The pointer is drawn by the capture script,
  because synthetic input moves no system cursor. `free-throw.webm` was recorded
  in a normal window. `toolbox.webm` was recorded in headless Chrome with a
  1920×1080 virtual screen on the same GPU, because the monitor changed to
  1360×768 partway through. Both videos were trimmed at the end, without
  re-encoding, to fit the requested lengths.

## Frame rate

Final build, 1920×1080, headless Chrome at 60 Hz:

| Situation | fps | 99th-percentile frame | Particles |
| --- | --- | --- | --- |
| Overview | 60 | 18 ms | none |
| Fast head-on | 60 | 18 ms | 30,999 |
| Grazing blow, Birth of the Moon | 59–60 | 18 ms | 30,999 |
| Planet and black hole | 60 | 18 ms | 27,999 |
| Supernova (four planets break up) | 55 | 34 ms | 76,983 |

While recording, capture adds load, so the particle readout in the videos dips
lower than this (about 35 fps during the supernova in `toolbox.webm`).

Load time is about 5 s from a local server. A few runs showed a single stall of
80–200 ms during a collision or the supernova. Repeat runs under tracing did not
reproduce it, and I do not know its cause.

## What still differs from the main references

- **Contact** (`inspiration/01`): the molten curtain is smaller and thinner, and
  the spray leaves as sheets and grains more than as distinct streams.
- **Freshly hit planet** (`04`): ejecta is finer, sparser and dimmer, with no
  tall splash crown.
- **Black hole** (`02`, `open/32`): one thick ribbon that winds once or twice,
  not a dense many-turn spiral. The glow is a soft disc; lensing is a
  screen-space distortion without the disc arching over and under the hole.
- **Laser** (`06`): the trench is broad and ragged, and ejecta drift off as loose
  grains rather than a jet.
- **Inside view** (`05`): the X-ray section shows flat particle discs, coarse
  close up.
- **Broken surfaces**: where a crust shakes apart, loose surface particles can
  read as flat round flakes, especially on the far side of a hard hit.
- **Sun** (`open/01–02`): paler and lower in contrast, with few bright active
  regions and arcs.
- **Saturn's ice** (`open/21`): pieces read as grey rock rather than translucent
  ice, with little light passing between them.
- **Plumes** (`open/15`, `23`): one cluster of jets seen from farther away, not
  several fine jets on a close limb. Io arrives mostly in crescent light, so its
  sulphur colours are muted.
- **Jupiter** (`open/13`): less swirl detail inside the bands.

## Simplifications

- Matter is compression-based SPH (rock, iron, ice and gas materials) with tree
  gravity between particles; other bodies pull on a group through its eight
  strongest sources. Heat is one energy per particle with melting and
  vaporisation thresholds, plus radiative cooling of exposed matter.
- Particle counts: Earth 28,000; a Mars-sized partner about 3,000 (in
  proportion to mass); gas giants 24,000; ice giants 16,000; 131,072 at most.
- A struck body's surface is a textured skin carried by its surface particles,
  which tears where the matter parts; a dark inner layer shows under the tears.
- X-ray temperatures are an assumed geotherm by depth plus the heat gained.
- Thin, spread-out matter is drawn cooler; torn gas is drawn as continuous flow.
- Clouds and atmosphere of a struck planet fade over the whole globe over
  simulated time, not only where it was hit.
- Undisturbed rings and belts follow orbit formulas until something comes near.
- The supernova shell is drawn; its heat, push and stripping act on the
  particles of up to four planets (those within about 2.7 AU); farther ones glow.
- Volcanic plumes are ballistic puffs, not simulated particles.

## Scenario outcomes

All twelve run without errors. Of the five with expected results, four match:
Slow merges; Grazing hits and runs, the Mars-sized body losing mass; Fast head-on
throws off about half the matter (≈49%); the black hole draws Earth into a stream.

**Birth of the Moon** matches only partly. Theia rebounds only slightly after the
first contact before falling back and merging (a weak second fall), the splash is
narrower than the brief suggests, and the debris disc that remains is thin. No
moon gathers in it in the time shown.

## What does not work

- At most four separate groups of broken matter exist at once (one group can
  hold several colliding bodies). After a supernova has broken four planets,
  a tool used on another body reports that there is no room; an independent
  fifth collision in that state is not simulated, and the bodies pass through
  each other.
- After a graphics device loss the app reloads and recovers, but the sandbox's
  contents are lost.
