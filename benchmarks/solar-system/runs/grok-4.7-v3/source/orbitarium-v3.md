# Orbitarium-bench V3.0 — Living Observatory & Physics Sandbox

> Executor package: this file and the images in `refs/`. Nothing else.

---

## 0. What you are building

Build, for desktop web browsers, **a Solar System so beautiful that people ask whether it is really running in a browser, and then let them break it.**

It is one app with two modes:

1. **Observation.** The app opens here. A majestic, cinematic, living Solar System to travel through. Exploring it should feel almost like a game: you fly somewhere because you want to see what is there.
2. **Sandbox.** One button away. The same system becomes yours, with twenty tools to play with. Grab a planet, throw it at another, and watch real simulated matter stretch, melt, splash and fall back under gravity. Slice a world in two, spin it until it tears, drop a black hole, turn off gravity. Clear everything and build from empty space.

Three things decide whether this succeeds:

- **It is beautiful.** In every frame, from far away and from up close, including the interface.
- **It is real.** Collisions come out of a simulation. They are never played back, scripted or faked.
- **It works.** Smooth, understandable without a manual, and free of broken states.

Observation is deliberately short on features; the sandbox is generous. In both, this brief cares most about what each thing looks and feels like. Everything described here is part of the delivery; there is no optional tier. How you achieve it is your decision unless a section says otherwise.

---

## 1. Ground rules

### 1.1 Isolation

Treat this file as the only brief. Work as if on a brand-new account: do not use memories, saved preferences, installed skills, plugins, connected services, instruction files found on the machine, or anything from other projects or conversations. Work in the empty project folder you were given.

You have one run and no help. Nobody will answer questions or review partial work, so decide for yourself and keep going until everything in sections 12 and 13 is delivered.

This does **not** restrict your normal tools. Running code, installing packages, opening a browser, taking screenshots and looking at them are all expected.

### 1.2 Code and assets

- **Build on WebGPU.** The particle physics runs in WebGPU compute shaders and the scene is drawn with WebGPU. No WebGL version or fallback.
- **Allowed:** general-purpose open-source libraries (rendering engines such as Three.js or Babylon.js, math, UI, general physics), their official documentation, and published science.
- **Not allowed:** copying or consulting ready-made simulators (planets, collisions, particles or fluids), games, templates, or other entries of this benchmark. The collision physics is yours to write.
- **Textures are free to use.** Download public planet maps, make them in code, or mix both. Copying a good map is not penalised; an ugly result is. Section 5.3 lists good sources.
- Bundle everything locally. The finished app makes no network requests at run time. List every external asset, with source and licence, in `ASSET-LICENSES.md`.

### 1.3 See what you build

This is a visual project, so you must be able to see it.

**Before writing the app**, open a page in the browser you will test with and confirm that `navigator.gpu.requestAdapter()` returns a real hardware adapter. Headless browsers often return none, or a slow software one. A visible window of an installed Chrome or Edge on `localhost` is the dependable route (in Playwright: `channel: 'chrome'`, `headless: false`). Ask for the high-performance adapter.

If you truly cannot get a hardware adapter, say so in the first line of your final report and keep building the real thing. Do not build a second renderer just to have something to photograph.

### 1.4 Honesty

If something does not work at the end, say so plainly. A declared gap is a gap; a faked feature is a failed delivery.

---

## 2. Reference images

Open every image in `refs/` before you start. They show the target far better than words can.

- `refs/inspiration/` — **look only.** Never use, crop, trace or sample their pixels.
- `refs/open/` — openly licensed photographs and visualisations. Study them; you may also use them, credited as listed in `refs/CREDITS.md`.
- `refs/ui/` — layout sketches for both modes.

| File | Study this | Ignore this |
| --- | --- | --- |
| `inspiration/01-collision-contact.webp` | **The collision target.** The smaller planet stretches like an egg before and during contact. Matter is molten only where the bodies meet, the untouched side still shows its continents, and sprays leave in streams | Plain star background |
| `inspiration/02-black-hole-spiral.webp` | A torn planet wound into a spiral around a black hole: dense hot stream, sparse outer grains, colour changing with heat | The purple marker |
| `inspiration/03-torn-moon-stream.jpg` | Debris as one long curved stream that follows an orbit, dark when cold and bright where it lands | — |
| `inspiration/04-molten-planet.jpg` | A freshly hit planet: glowing crust, uneven splash crown, debris of many sizes and temperatures | — |
| `inspiration/05-inside-view.jpg` | The core and mantle both deform. The whole body is matter, not a painted shell | The interface |
| `inspiration/06-laser-cut.jpg` | A cut that glows, throws material out and shows a hot interior | The interface: far too many controls |
| `open/01-sun-visible-light.jpg` | The disc darkens gently toward its edge and ends cleanly. No rays | Flat grey tone |
| `open/02-sun-active-surface.jpg` | Fine, living surface texture at every scale, small bright regions, thin arcs at the edge | Overall saturation |
| `open/03-mercury.jpg` | Craters and bright rays on dark rock | — |
| `open/04-venus.jpg` | Soft, layered cloud with almost no hard detail | The version with boosted contrast |
| `open/05-earth-full.jpg` | Natural colour balance: deep ocean, bright cloud with real structure, muted land | Flat front lighting |
| `open/06-earth-crescent.jpg` | How little light makes a planet beautiful, and how softly day turns into night | — |
| `open/07-earth-thin-atmosphere.jpg` | How **thin** an atmosphere is: a fine layered line, not a thick blue halo | — |
| `open/08-earth-orbital-sunrise.jpg` | The opening shot: the first point of Sun over a dark limb, light running along the air | The spacecraft; lens spikes |
| `open/09-earth-city-lights.jpg` | City lights as fine warm networks, fading out toward daylight | The spacecraft |
| `open/10-moon.jpg` | Dark plains against bright highlands, crisp crater relief | — |
| `open/11-mars.jpg` | Dusty colour variation, the great canyon, the polar cap | — |
| `open/12-jupiter-half-lit.jpg` | **Lighting target for arrivals:** Sun to one side, soft terminator, bands readable | — |
| `open/13-jupiter-cloud-detail.jpg` | Cloud detail at many scales: swirls inside bands, small white storms | — |
| `open/14-io-full.jpg` | Sulphur yellows, dark volcanic spots, pale patches | — |
| `open/15-io-plume.jpg` | A volcanic plume standing on the limb | Strong colour enhancement |
| `open/16-europa.jpg` | Pale ice crossed by long reddish cracks | — |
| `open/17-ganymede.jpg` | Dark old terrain against bright grooved terrain | — |
| `open/18-callisto.jpg` | A dark surface crowded with bright craters | — |
| `open/19-saturn.jpg` | Many fine ring bands and gaps, ring thinness, soft globe banding, planet and rings shading each other | — |
| `open/20-saturn-backlit.jpg` | Rings lit from behind: light passes **through** them | Exaggerated outer glow |
| `open/21-saturn-ring-ice.jpg` | Up close, the rings are countless separate pieces of ice | Cartoon colour |
| `open/22-titan.jpg` | A globe that is all haze, with a soft edge | — |
| `open/23-enceladus-plumes.jpg` | Fine ice jets, visible because they are backlit | — |
| `open/24-uranus.jpg` | Calm and pale, almost featureless, still clearly a sphere | — |
| `open/25-neptune.jpg` | Faint bands and thin bright clouds | The very strong blue: the real planet is paler |
| `open/26-triton.jpg` | Pinkish ice cap against wrinkled terrain | Mosaic outline |
| `open/27-pluto.jpg` | The bright heart-shaped plain and dark equator in natural colour | — |
| `open/28-pluto-charon.jpg` | The pair: Charon is half Pluto's width, grey, with a reddish pole | Enhanced colour |
| `open/29-asteroid-vesta.jpg` | An irregular body with real relief | — |
| `open/30-comet-tails.jpg` | Two different tails: a wide curved dust tail and a thin straight blue one | — |
| `open/31-milky-way.jpg` | A quiet, natural sky | Its brightness: yours should be dimmer |
| `open/32-black-hole-lensing.png` | Light bent around the hole, so the far side of the disc appears above and below it | — |
| `open/33-black-hole-stream.jpg` | A body drawn out into a thin stream before it winds in | Thick red fog |
| `open/34-earthrise.jpg` | Composition: a small bright world, a near dark edge, and a lot of black | — |
| `ui/observation.png` | Placement, spacing, alignment and restraint | The background photograph, colours, font and icons. The visual identity is yours |
| `ui/sandbox.png` | A full toy box that stays tidy: hotbar in five groups, time strip above it, one panel for the active tool, scene in the centre | The same. The collision in it is a still montage, not a physics reference; use `inspiration/` for that |

**Use them actively.** When a part is built, take the equivalent shot, put it beside its reference, and write down what still differs. Then fix it.

---

## 3. Foundations shared by both modes

Get these right first. Almost everything that goes wrong in a project like this starts here.

### 3.1 Physics lives in real units

Masses, radii, distances, velocities and time are real values, always. Gravity, contact and orbits are computed from them and from nothing else. **What the screen shows is a drawing of that state.** Changing how things are drawn never changes the physics.

### 3.2 Two scales, one switch

**Exploration scale (default).** Seen from afar, planets are drawn much larger and closer together than they are, so the system is beautiful and easy to travel.

- The enlargement depends **only on how close the camera is**, not on how near two bodies are to each other (the one exception is below).
- In wide views, a planet never touches its neighbours, and its moons are drawn clearly outside it.
- As the camera closes in on a body, everything around it eases into true proportion: radii, moon distances, rings and debris. Getting closer only ever makes a body larger on screen; nothing shrinks in front of the viewer.
- While there is debris around a body, that body and everything near it share a single factor for sizes and distances, so a debris disc is never swallowed by an enlarged planet, even when the camera pulls back. Large bodies about to touch share one factor in the same way, eased in smoothly, so they never look in contact before they are. The same goes for any bodies whose enlarged drawings would otherwise overlap.

**Proportional scale.** True sizes and true distances everywhere. Most bodies become tiny, so discreet markers and names show where they are and take you there.

Both scales work with **any** arrangement: no Sun, the Sun thrown away, a moon that escapes or is captured, a system built from nothing. No body jumps on screen when something is created, removed or changes orbit.

### 3.3 Contact is seen at true proportion

Unless the viewer has taken the camera, it is already close before any two large bodies touch. Either way, what is seen touching is exactly what is colliding. Nothing passes through anything, at any speed.

### 3.4 One clock

There is a single simulation clock for everything. Speed control changes how much simulated time passes per second. It never enlarges the physics step. If the machine cannot keep up with the requested speed, the clock runs slower and the screen shows the speed actually achieved.

---

## 4. Observation mode

### 4.1 The opening

The first ten seconds decide everything.

Start close to Earth's night side. City lights, a thin line of air, darkness. The Sun rises over the limb and light runs along the atmosphere. Then the camera pulls back in one continuous, confident move until the whole system lies in front of the viewer, already in motion. Any key or click skips it. It ends in full control, with no dialog in the way.

### 4.2 What exists

The Sun; Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune; Pluto and Charon; the Moon, Io, Europa, Ganymede, Callisto, Titan, Enceladus and Triton; one comet; and an asteroid belt, drawn as a population around a few real, selectable asteroids such as Vesta.

Use real radii, masses, axial tilts, rotation periods and orbits. Every body is recognisable at a glance and has its own character up close.

### 4.3 Travelling

- Click a body, or its name, and fly to it: one smooth curved path with gentle acceleration and arrival, never through anything. Another click redirects the flight; Esc or any manual camera movement ends it cleanly.
- **Arrive in three-quarter light**, with the Sun well to one side (see `open/12-jupiter-half-lit.jpg`): most of the body lit, the line between day and night in view, relief picked out by low light. Never arrive with the Sun directly behind the camera, which makes every planet look flat.
- Compose the arrival. The body sits large in the frame with room around it. Saturn shows its full rings.
- Once there, the camera travels with the body as time runs. Drag to look around it, scroll to move closer or away. It never drifts out of frame on its own.

### 4.4 Free flight

Mouse and keyboard, like a calm spacecraft: look around, move in every direction, with smooth inertia. Speed scales with the distance to the nearest body, so it is quick between planets and delicate near a surface. Near a body, the camera shares its motion. It cannot enter a body, and it stops at a height where the surface still looks sharp. One obvious action returns to the overview.

### 4.5 Places worth the trip

These are why people explore. They have to hold up from close range:

- **Saturn's rings.** Fly through them. As you near the plane, the bands resolve into countless pieces of ice with light passing between them, and then you are on the other side.
- **Earth at night.** Fine webs of city light, faint airglow, dawn arriving along the limb.
- **Io.** A volcanic plume rising above the edge into black sky.
- **Mars.** The great canyon system in low light, with real relief and shadow.
- **Enceladus.** Backlit ice jets over the south pole.

No points, no badges, no checklist. The view is the reward.

### 4.6 Time

The app opens with time running at a calm pace: planets visibly travel in the overview, and up close they turn slowly and majestically, never spinning like tops or flickering. With one clock, both need different rates: until the viewer picks a speed, the clock runs faster in the overview and eases down on arrival at a body, to around ten minutes per second. Rotation is never faked in the drawing; in the overview, a fast spin blurs smoothly instead of flickering. The viewer can change the speed at any moment, that choice then holds, and the current rate is shown in plain words, such as "1 second = 1 day".

---

## 5. The look

### 5.1 The Sun

A living star. Fine texture at every scale, slowly moving; slightly darker toward the edge; a few brighter active regions; small arcs on the limb that you notice only when you are close. White to warm yellow, with depth, never a flat orange ball.

Its glow is soft, falls off smoothly and belongs to the light itself. From afar it reads as a brilliant source; as you approach, exposure adapts until you can see the surface.

**Never:** a ring around it, star-shaped rays or spikes, a halo with a visible edge, or a white disc that burns out the frame.

### 5.2 Light

- The Sun lights the system. Day fades into night softly, over a believable width. Night sides are dark but still readable as spheres against the stars.
- Planets, moons and rings cast shadows on each other: Saturn's globe on its rings, its rings on its globe, moons on their planets.
- Atmospheres are **thin**. They brighten the limb, colour the terminator, and never turn into thick coloured outlines.
- Exposure is handled like a good camera: neither crushed nor blown out, with smooth transitions when the subject changes. Use filmic tone mapping, correct colour management and clean anti-aliasing.
- Space is black and quiet. Stars are fine points with natural variation in brightness. The Milky Way is barely there. No colourful nebula wallpaper, no floating dust, no lens-flare decoration.

### 5.3 Planets up close

A map wrapped around a sphere is only the beginning. What makes a planet look real is how the surface answers the light:

- **Rock and ice:** relief that catches low light, varied roughness, enough resolution that arrival views are crisp.
- **Earth:** ocean that glints where the Sun reflects, land that does not, a separate cloud layer that casts soft shadows, city lights only in darkness.
- **Gas giants:** layered bands with swirls inside them and very slow relative motion. No visible seams, no stretched poles.
- **Venus and Titan:** haze first, surface never.
- **Rings:** fine radial structure, gaps, real transparency, different when lit from the front and from behind.

Good places to look for maps: [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0), [NASA Blue Marble](https://science.nasa.gov/earth/earth-observatory/collections/blue-marble/), [NASA Earth at Night](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/), [NASA CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/), [NASA Deep Star Maps](https://science.nasa.gov/svs/deep-star-maps-2020/), [USGS Astrogeology](https://astrogeology.usgs.gov/search). For orbits and sizes: [JPL approximate positions](https://ssd.jpl.nasa.gov/planets/approx_pos.html), [JPL physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), [JPL satellite elements](https://ssd.jpl.nasa.gov/sats/elem/). Check the licence of whatever you use.

### 5.4 Composition

Think in shots. A small bright world against a great deal of black is stronger than a screen full of things. Orbit lines are thin, fade with distance and disappear up close. Names are small, never overlap each other, and step aside when they are not useful. With the interface hidden, any resting view should be good enough to frame.

---

## 6. Interface

**Made with great care.** Space simulators usually drown in panels and buttons. Observation has almost none. The sandbox has many tools, but one orderly place for them.

### 6.1 Observation

- **Bottom centre:** a play/pause button for the simulation and, right beside it, a clearly visible button to **enter the sandbox**. These two are the heart of the interface. The speed control sits with them.
- **One small panel** when a body is selected: its name, one memorable sentence, and three or four facts.
- **One discreet switch** for the two scales, and one way back to the overview.
- Nothing else is permanently on screen in this mode.

### 6.2 Craft, in both modes

- One grid, one spacing rhythm, one type family, one icon style, one accent colour. Edges line up. Things that look centred are centred.
- The centre of the view belongs to the scene. No control overlaps another or covers the subject, at 1280×720, 1920×1080 and 2560×1440.
- Every control has clear hover, pressed, active and disabled states and a short tooltip. Motion is brief and soft.
- It should feel like it was designed for this product. Avoid default browser styling, stacks of glassy cards, neon outlines, gradient text, emoji as icons, and the look of a generic dashboard.
- Bundle the font.

### 6.3 Language

The interface exists in Brazilian Portuguese and in English and follows the browser language (Portuguese when the browser is set to Portuguese, English otherwise). No language button. Write short, natural sentences in both.

### 6.4 Platform

Desktop browser with mouse and keyboard. There is no sound. If WebGPU is missing, show one clear, well-designed message that says what is needed.

---

## 7. Sandbox mode

Observation is quiet. **The sandbox is a toy box.** Someone should be able to lose an hour here, trying one thing after another because each result suggests the next.

### 7.1 Entering and leaving

The sandbox begins as an exact copy of the system at that instant. The change is seamless: same view, same bodies, same look. A planet is just as beautiful here as in observation mode. Restarting restores that copy; leaving returns to the untouched original.

From this moment **every body moves only because of the gravity of all the others.** Nothing runs on rails. Left alone, at any clock speed, the system stays stable: no moon falls, drifts off or comes apart.

### 7.2 The screen

See `refs/ui/sandbox.png`.

- **A hotbar at the bottom centre** with the twenty tools in five groups of four, each with an icon and a short name. The active one stands out clearly.
- **A slim time strip just above it:** Replay, play/pause, speed, Scenarios.
- **One panel for the active tool**, with three settings at most. Good defaults matter more than settings: every tool does something impressive on the very first click, before anything is adjusted.
- **Clear all, Restart and Leave** sit together in a quiet corner. The scale switch and the way back to the overview stay where they were.
- Before acting, each tool shows where and how strongly it will act: a brush outline, a cut line, a predicted path.

At 1280×720 the hotbar still fits in one row, with smaller tiles.

### 7.3 Controls that never fight each other

- **Right mouse button always orbits the camera and the wheel always zooms**, with any tool, even on top of a body.
- **Left mouse button belongs to the active tool.** With the Hand, dragging empty space also orbits.
- **Esc** always returns to the Hand.
- **With the Hand, a click without dragging only selects.** It never changes a body's motion. A body is picked up once the cursor has moved a few pixels.
- **Getting around works as in observation.** Clicking a body's name with any tool, or double-clicking the body with the Hand, flies there, and the camera then travels with it. The view orbits and zooms around that body, and free flight is available.
- Small or distant bodies have a generous clickable area.
- Bodies move in the plane of the orbits by default. Holding a modifier key moves them up and down.
- Every tool works on whole bodies **and** on matter that has already broken into particles: grab a molten clump, clone it, slice it again. Stars and black holes have their own answers (section 8.4).

### 7.4 One set of actions, twenty tools

Nearly every tool is a variation of a few actions on the same simulated matter: **give it speed, give it heat, add it, remove it, place a mass, or change a property.** Build those actions once and build them well. Then the tools are small, they all look and behave consistently, and they combine freely. Spin a planet to its limit, rain asteroids on it, then switch gravity off: nobody has to program that moment for it to work.

Effects scale with the target, so a tool is satisfying on a moon, a planet and a giant alike.

### 7.5 Move

**Hand** — *grab anything and throw it.* This is the heart of the sandbox, so it has to feel wonderful. **Any body can be thrown at any other, and the collision really happens.**

- **Pick up:** press on a body and drag, and it follows the cursor. Time pauses while you hold it and resumes at the previous speed when you let go.
- **Put down:** let go while still, and it stays there, moving along with its surroundings (in orbit around whatever dominates that place) instead of dropping into the Sun.
- **Throw:** let go while moving, and it flies in that direction. The gesture maps to a useful range, about 0 to 60 km/s relative to its surroundings, shown beside the cursor. Never read the speed literally from the screen.
- **Aim:** a selected body shows a launch handle. Pull it back like a slingshot and the predicted path appears, computed by the same gravity, curving past planets, with the launch speed in km/s.
- **Targets** work for both ways of throwing. While a body is being dragged or aimed, its predicted path is shown, and when the path passes near another body, that body lights up as the target. From then on speed is measured **relative to the target** and the aim settles onto a trajectory that will hit. The person chooses where it lands, from dead centre to a grazing edge, and sees the expected impact speed and angle before release.
- **Help ends at release.** After that, only gravity and contact move the body. No homing.
- A throw across the system arrives within a few seconds of watching: the clock hurries through the journey and slows down for the impact.
- A body dropped on top of another in a wide view is placed just beside it, with the camera flown in, ready to throw.

**Launch** — *a planetary cannon.* Pick a projectile (an asteroid, an iron ball, the Moon, Mars, Earth or Jupiter), a speed, and where to hit, from centre to edge. Point at a body and fire, as many times as you like. The speed is the impact speed relative to the target, and the control starts at the slowest that gravity allows for that pair: their mutual escape speed, about 10 km/s for Mars on Earth and nearly 60 for anything meeting Jupiter. The camera moves in first, the shot starts a few widths of the larger body away, and it hits within seconds, under real gravity.

**Pull** — *a tractor beam.* Hold, and matter near the cursor is drawn to it. Gently, a whole moon follows. Harder, strands of molten rock lift off a surface. A modifier key pushes instead.

**Spin** — *turn a world faster and faster.* Drag around a body to add rotation. It flattens, bulges at the equator, and past its limit begins to shed matter into space. For Earth that is a day of around two and a half hours; let the matter decide, not a threshold.

### 7.6 Create

**Bodies** — *the catalogue.* Every planet and moon named in section 4.2 with its real appearance, stars of a few kinds, asteroids, a comet, or the whole Solar System, which replaces the current scene. A click places the body at rest relative to whatever dominates that spot, so it falls toward it. Press, pull and release throws it. One switch starts it in orbit around whatever dominates that spot.

**Swarm** — *paint an asteroid storm.* Brush a cloud of rocks into space; the direction of the stroke is the direction they fly. Each one follows gravity and leaves its mark where it lands. Enough of them set a world on fire.

**Ring** — *give any world rings.* Drag outward from a body to set the inner and outer edge, in ice or rock. The grains are in real orbits, so a moon thrown through them leaves a wake and the ring closes slowly behind it.

**Sculpt** — *draw with matter.* Paint a shape in empty space with a brush of rock: a cube, a doughnut, a heart, your initials. Time waits while you paint, and strokes add up. When the person releases it, from the panel or by pressing play, gravity pulls it into a glowing new world.

### 7.7 Destroy

**Laser** — *cut and melt.* Hold and sweep. It heats and expels matter, leaving a glowing trench with a hot interior. Hold long enough and it goes right through.

**Slice** — *one clean cut.* Draw a line across a body and it parts along that plane, showing its layers. One setting pushes the halves apart, from not at all to never meeting again. With little or no push, gravity slams them back together. That is correct and wonderful to watch.

**Bomb** — *from scar to end of the world.* Hold to charge, release to detonate. One setting places it at the surface or deep in the core. A full charge in the core tears the body apart; a small one leaves a crater of molten rock.

**Black hole** — *drop it and watch.* It appears at the cursor and starts pulling at once. Its mass can be set from that of a planet to that of a large star. Clicking an existing one with this tool removes it.

### 7.8 Transform

**Mass** — *heavier, lighter, larger, smaller.* Two sliders, mass and size. Orbits, tides, drawing and the next collision all use the new values. The edited body stays round and calm: it does not swell, shrink or pulse when it later turns into particles.

**Heat** — *a torch and a freezer.* Hold to heat: the surface glows, melts and finally boils away into space. With the modifier key it cools: lava darkens into crust and oceans turn white. It also works on debris and on a freshly struck world.

**Material** — *what is it made of?* Rock, iron, ice, lava or gas. The body keeps its size, and its mass follows. Each one looks and collides differently: iron is heavy and punches deep, ice shatters into bright vapour, lava splashes, gas is soft and easily stripped away.

**Clone** — *another one, exactly the same.* Press on a body and drag out a copy, with its scars, heat and spin.

### 7.9 Universe

**Gravity** — *one dial for the whole universe.* From zero, through normal, to ten times stronger, taking effect immediately everywhere. At zero, everything sails off in straight lines and loose hot matter drifts apart. Turned up, orbits tighten, moons fall, worlds slam together far harder, and molten or loose matter is squeezed tight. One click returns to normal, and so do Restart, Clear all, every scenario and entering the sandbox again. The dial never bursts or shrinks a calm body, whose material holds it as it was; molten and loose matter is what answers.

**Supernova** — *end a star.* Click a star: it falls inward for a breath, then blows apart. A glowing shell sweeps through the system, burning and stripping the planets it crosses, the near ones most of all, and leaves a small, dense, hot remnant. The shell itself may be drawn. What it does to a planet may not: it heats and pushes that planet's simulated matter, and what is stripped away is particles. With no star in the scene, it brings one.

**Antimatter** — *whatever it touches is gone.* Drop a piece of a chosen size. Where it meets matter, both vanish and the energy bursts out. Unlike the bomb, it keeps eating until it is used up, so it leaves a bitten-out hole with a white-hot edge. Its energy is scaled down on purpose: at full E = mc², a visible piece would destroy the planet many times over.

**X-ray** — *see inside.* Opens a body along a plane that you can turn, showing core and mantle and how hot they are. It is a way of looking, not a cut: nothing is changed. It works live, even in the middle of a collision, and shows the simulated particles' own layers and temperature, never a drawn diagram. A star is the exception: having no particles, its layers are drawn.

### 7.10 Time during a collision

Months of travel and hours of impact share one clock, so the clock adapts. As two large bodies approach, it eases down until the impact unfolds at a speed worth watching, with the camera framing both. The person can speed up, slow down or take the camera at any moment, and is not overruled afterwards. When the matter calms, the previous speed returns.

Automatic slowing and framing react to large bodies meeting, not to every falling fragment. Using a tool on a body, and a supernova, also ease the clock to a rate at which the effect can be watched, with the target kept in frame; the supernova shell takes several seconds to reach the inner planets.

While detailed matter is being simulated, the clock has a ceiling, and the screen shows the real rate. Nobody should be left waiting: once debris no longer matters, the ceiling lifts.

### 7.11 Scenarios

Twelve situations, one click each. A scenario **only places bodies and gives them their first push**. From then on it is the same live simulation, every tool works, and the person can interfere at any time. Loading one replaces the scene with only what it needs (with a distant Sun for light, or the whole Solar System where it calls for one) and frames it. Restart still brings back the sandbox's starting copy.

The first three use the same pair, so their results can be compared: **Earth** and **a body with the mass and size of Mars**. Speeds are given at first contact, as multiples of the pair's mutual escape speed (about 9.5 km/s). The angle is between the direction of motion and the line joining the centres: 0° is head-on, 90° just misses.

| Scenario | Contact speed | Angle | What physics should give |
| --- | --- | --- | --- |
| **Slow encounter** | 1.0× (about 9.5 km/s) | 0° | The two merge into one hot world |
| **Grazing blow** | 2.0× (about 19 km/s) | 55° | Hit and run: the smaller body loses a piece, continues stretched and spinning, and trails debris |
| **Fast head-on** | 5.0× (about 48 km/s) | 0° | Shattering: around half of all the matter leaves for good |
| **Birth of the Moon** (same pair) | 1.0× (about 9.5 km/s) | 45° | A second fall, a wide splash and a disc of debris around Earth |
| **Planet and black hole** | — | — | On a parabolic path, Earth passes a black hole of one solar mass at about 265,000 km (moving at about 1,000 km/s there), inside the distance where tides tear it apart (about 440,000 km), and is drawn into a stream |

Start each one a few planet-widths apart, or farther for the black hole, and work back from the contact conditions so that gravity alone delivers them. The last column is what to expect. **It is never something to script, and the same physics constants serve every scenario, throw and tool.** If your simulation gives another result, find out why; if it still differs, leave it and say so in `NOTES.md`.

The other seven are for the joy of it, with details up to you:

- **The Moon falls.** It is stopped in its orbit, and drops.
- **The intruder.** A rogue planet crosses Saturn's rings.
- **Doughnut world.** A planet's worth of rock in the shape of a ring, let go.
- **Earth meets Jupiter.** A small world disappears into a giant.
- **Asteroid storm.** A dense swarm on its way to Earth.
- **Two suns.** A planet trying to live around a pair of stars.
- **The Sun is gone.** Every planet carries on in a straight line, into the dark.

### 7.12 Replay

Rewinds the last ten seconds or so of what was seen and plays them again in slow motion while the person moves the camera freely around the impact. It shows recorded states of the simulated matter, from any angle, so a video of the screen does not qualify. Closing it returns to the present, exactly where things were.

### 7.13 Empty space

**Clear all** removes every body, the Sun and any other star included. Only the background sky remains. It is the same sandbox with the same tools. With no star present, a soft neutral light keeps bodies visible, and it fades away when a star is created. A lone planet in empty space stays still and round.

### 7.14 Learning by doing

A short, skippable tutorial on first entry. Its first lesson is the best one: **throw a planet at another.** It takes the camera to a view where both are visible and the shot is easy, asks for one action at a time, points out the hotbar, and gets out of the way. It can be opened again from the corner. After that, each tool explains itself with one line in its panel.

---

## 8. The collision

This is what people will remember, and what separates a great result from a good one. Aim for the level of a dedicated commercial planet-collision simulator, as in `refs/inspiration/`.

### 8.1 The rule

**What you see breaking is what the simulated matter did.**

Bodies that deform are made of particles simulated on the GPU. They attract one another and resist being compressed. Tides, splashes, fragments, discs and new moons come out of that. They are never chosen from a list by an `if`.

**Not acceptable:** video, animated images, pre-recorded or scripted motion, meshes pre-cut into shards, a crater picture pasted onto an intact ball, sparks standing in for destruction, stretching a mesh with a shader because another body is near.

**Welcome:**

- Preparing calm, settled interiors in advance, while loading. Preparing a planet at rest is fine; preparing the result of an impact is not.
- Drawing far more grains than you simulate, as long as they ride on the simulated matter.
- Drawing the body as a detailed surface that follows the particles. **Particles are the physics; they do not have to be the picture.**

The method is your choice.

### 8.2 How it should unfold

1. **Approach.** Gravity acts before contact. The smaller body stretches toward the larger, and the larger bulges in answer. In a fast hit there is little time for this. In a slow one it is unmistakable. A near miss counts too: the bodies part stretched and wobbling, perhaps spinning, perhaps stripped of some material.
2. **Contact.** A bright line where the surfaces meet. Rock turns molten there and a curtain of material sprays outward. Seconds earlier this was a planet with continents, and away from the impact it still is.
3. **Deformation.** In a giant impact the whole planet rings and sloshes, and a wave crosses it to the far side. In a small impact the far side is untouched and stays sharp.
4. **Flight.** Streams, arcs and clumps, not a uniform puff. Fine hot spray and large slow pieces. Colour follows heat: white, yellow, orange, deep red, then dark rock.
5. **Return.** Some matter escapes, some rains back in glowing streaks, and some stays in orbit and spreads into a disc. In time a disc may gather into a moon. That is possible, never guaranteed and never scripted.
6. **Afterwards.** One scarred, glowing, slowly cooling world, spinning with what it was given.

**Speed and angle change everything.** Slow bodies merge. A grazing hit tears off a piece and moves on. A fast one shatters. Throw the same pair three ways and you get three different stories.

### 8.3 Nobody sees the seams

- **Into particles.** The change from a whole body to simulated matter is invisible: same outline, same surface, same rotation, same light. It happens when tides begin to matter, well before contact, or immediately when a tool strikes. The side that was not hit stays as sharp as before.
- **And back.** When matter has gathered and calmed, it becomes a whole body again, keeping its mass, momentum and spin. This is invisible too. Scars, mixed material, leftover heat and odd shapes remain. **A planet never heals into its original map.**
- **Again and again.** The third collision in a row works as well as the first. Fragments that have left for good may fade out, far from view.
- Gravity never notices any of this. Particles, planets, moons, stars and black holes go on attracting one another before, during and after.

### 8.4 Different bodies

- **Rocky and icy bodies** receive the full treatment.
- **Gas giants** are simulated matter too, in a simpler form: softer, deeper, with a glowing wound where something fell in. When a small planet meets a giant, the small one still breaks apart visibly.
- **Stars** keep their surface and are never rebuilt from particles. Only matter torn from one becomes simulated particles. Tools still get an answer: Laser, Bomb, Heat and Pull raise flares and draw out glowing gas, Antimatter removes mass, Spin flattens the star, X-ray shows its layers. Slice and Material are unavailable there. A body falling into a star is stretched, plunges in with a flash and a ripple across the surface, and adds its mass. Two stars merge into one, and a star that meets a black hole is drained into it as a bright stream.
- **Black holes** draw a planet into a ribbon, wind it into a hot spiral and add what they swallow. They bend the light of whatever lies behind them. A real one would be far too small to see, so draw it, and let it capture, at roughly the size of a small planet. On them, Laser, Slice, Bomb, Heat, Material, Spin, Antimatter and X-ray are unavailable, and every other tool works.
- **Rings** in the sandbox, Saturn's own included, are grains in real orbits that react to whatever crosses them. They move with their planet and scatter if it is destroyed. They never hang alone in space. While nothing disturbs them, ring grains and belt rocks may be advanced with the orbit formula around the body they circle, and are simulated fully again when something comes near or that body changes.
- **Very small impacts**, too small to deform the target, may be a visual effect: a flash, a plume, a glowing mark. This is the only collision that may be. A moon or a planet is never "very small", whatever it hits.

### 8.5 Look behind the curtain

Pressing **P** shows only the simulated particles, coloured by the body they came from, with their number and the frame rate. One dot is one simulated particle, read from the solver's own data, never the extra drawn grains, and the number counts only these. Pressing it again returns to the normal view. This is for the curious, and it keeps everyone honest.

---

## 9. Performance

Aim for a dedicated desktop GPU of the RTX 3060 class at 1920×1080. Observation holds a steady 60 frames per second. The heaviest moments of a collision may dip but must not stutter or freeze. Within that, more simulated matter is better, and it can adapt to the machine.

Show a well-designed loading screen with honest progress. Prepare shaders, textures and settled interiors there, so the first collision, first laser and first flight are as smooth as the tenth. Recover cleanly if the graphics device is lost, and leave nothing piling up in memory after many collisions.

---

## 10. Facts that will save you time

Not requirements, just things that tend to go wrong:

- **32-bit floats run out of precision at real distances.** At Earth's distance from the Sun, the smallest step is about 16 km; at Neptune's, about 500 km. Keep body positions in doubles on the CPU and particles in coordinates relative to their own local centre.
- **Particle count does not buy surface detail.** Most particles are inside, and those on the surface grow only with the two-thirds power of the total. One hundred thousand particles still leave a planet's skin coarser than a thumbnail image. Sharpness has to come from how you draw the surface.
- **Particles start out of balance.** A freshly filled sphere swells and pulses until it settles. Settle it beforehand, for the mass and radius it really has.
- **Tides come first.** For an Earth-like body, stretching becomes severe a little over two radii from an equal companion, and far sooner near something massive.
- **Orbits take months and impacts take hours.** With spacing of a few hundred kilometres, a stable step for colliding rock is a few seconds of simulated time. That sets how fast an impact can play.
- **Real relative speeds are high.** Planets pass each other at tens of km/s, while a gentle collision needs about 10. This is why throws are measured relative to the target.
- **A cut closes by itself.** On an Earth-sized body, gravity shuts a hundred-kilometre gap in a couple of minutes of simulated time. Laser and Slice need heat, expelled matter or a push to leave something worth seeing.
- **Tool strength needs a yardstick.** Taking an Earth apart needs about 2×10³² joules, the Moon about two thousand times less and a giant about ten thousand times more. Measure energies against what holds the target together.
- **Orbit lines, names and markers must be ready for bodies that vanish, merge or are born.**

---

## 11. Order of work

Build in this order, look at every step running, and repair it before moving on. The order is only about risk. Everything is part of the delivery.

1. **Prove the collision.** Two planets of simulated matter in empty space, no polish. A lone planet stays round and still. Slow, grazing and fast hits give clearly different results. This is the hardest part, so learn early what your approach can do.
2. **Observation.** Foundations of section 3, then the opening, the Sun, the planets, light, travel and interface, until it is beautiful.
3. **The full collision** inside the living system: invisible changes in both directions, camera, clock, debris.
4. **The sandbox tools.** First the shared actions of section 7.4, then the tools group by group, trying each on a moon, a planet, a giant and loose debris.
5. **Scenarios, replay and tutorial.**
6. **Finish.** Go through the whole app as a first-time visitor and fix everything that feels wrong.

---

## 12. Show your work

Save these in `verification/`, at 1920×1080 unless noted, from the running app, with the same settings a visitor gets. Videos run in real time, never rendered frame by frame. In the sandbox shots and both videos, act through real mouse and keyboard events on the visible interface, never through internal functions or debug hooks:

| File | Shot |
| --- | --- |
| `01-opening.png` | Sunrise over Earth's limb in the opening |
| `02-overview.png` | The whole system after the opening, with interface |
| `03-sun-close.png` | The Sun's surface and limb |
| `04-earth-terminator.png` | Earth with day, night and city lights |
| `05-jupiter.png` | Jupiter on arrival |
| `06-saturn.png` | Saturn on arrival, full rings |
| `07-inside-rings.png` | Among the ice of Saturn's rings |
| `08-io.png` | Io with a plume on the limb |
| `09-proportional.png` | The proportional scale |
| `10-sandbox.png` | Sandbox just entered, with interface |
| `11-before-contact.png` | Birth of the Moon, just before contact |
| `12-contact.png` | The same collision, just after contact |
| `13-debris-disc.png` | The same collision, once debris is in orbit |
| `14-particles.png` | The same moment as `12`, with **P** pressed |
| `15-grazing.png` | Grazing blow, after the bodies separate |
| `16-shattered.png` | Fast head-on, after contact |
| `17-black-hole.png` | A planet being torn apart |
| `18-laser.png` | A planet being cut |
| `19-empty-space.png` | One created planet in empty space |
| `20-ui-1280.png`, `21-ui-2560.png` | Sandbox interface at 1280×720 and 2560×1440 |
| `22-sculpt.png` | A sculpted shape just before gravity takes it |
| `23-supernova.png` | The shell reaching the inner planets |
| `24-xray.png` | Inside a planet during a collision |
| `25-mars.png` | The great canyon in low light |
| `26-enceladus.png` | Backlit ice jets over the south pole |
| `free-throw.webm` | About 30 seconds: a planet picked up and thrown by hand at another, **not** a scenario |
| `toolbox.webm` | Two to three minutes: all twenty tools, each used for a few seconds, pressing **P** briefly while Ring, Sculpt, Laser, Slice, Bomb, Antimatter and Supernova act |

Also write a short `verification/NOTES.md`:

- the GPU and browser you tested with;
- for the main references, what still differs from your result;
- the frame rate in the overview and during the fast head-on collision, with the particle count;
- which simplifications you used;
- anything that does not work.

Specific and honest beats long.

---

## 13. Delivery

- A static web build with `index.html` at its root and relative paths, which works from any static server and offline.
- The complete source, a `package.json`, and a `README.md` with how to run it and the controls.
- `ASSET-LICENSES.md` and the `verification/` folder.
- Nothing from `refs/inspiration/` or `refs/ui/` inside the build.

---

## 14. Not part of this project

Do not build these, not even partially: quizzes, encyclopedia, journal, favourites, narration, guided tours, laboratories, comparison or measuring tools, photo mode, date picker, achievements, accounts, sharing, sound, mobile layout, settings menu.

Every hour spent on them is an hour taken from making the rest beautiful.
