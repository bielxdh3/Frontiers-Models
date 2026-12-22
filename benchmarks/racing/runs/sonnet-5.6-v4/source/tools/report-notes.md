Written judgements merged into verification/REPORT.md. One `## key` section per screenshot,
plus `sweep` and `limitations`. Differences are "this game" against the named reference.

## limitations

Unfixed gaps, declared up front:

- **Frame rate was measured on one machine only** (RTX 3070 Ti, Ryzen 7 5700G). The §11 targets for an RTX 3060-class GPU and, on Low, a modern integrated GPU are not verified on that hardware.
- **The frame rates below were measured while another benchmark was using the same GPU.** They are likely lower than on an idle machine, and the 1% lows and late-frame counts are not reliable.
- **Lighting stops short of the references:** no volumetric sun shafts, no dust haze or dust trails, and car paint reflects the sky and a ground gradient, not the surrounding scene.
- **Vegetation is alpha-card foliage** with a sparse understory; close to the road it reads flatter than references 08 and 10.
- **Water has no splash or spray**, and foam looks net-like at very close range.
- **No people or parked vehicles** in the village, so it reads emptier than references 05 and 06.
- **AI cars still touch the barriers** a few times in a 3-lap race, without stalling or needing a reset.
- **Textures are not GPU-compressed** (no KTX2/Basis), which costs video memory and loading time.
- **Gamepad support was tested with a virtual pad** in the browser, not a physical controller.
- **The §12 gate order was not followed strictly**; see `GATES.md`.

## s1

- Camera sits higher and farther back; the car takes about 15 % of the frame width, seen straight from behind, where reference 01 shoots low at three-quarters with the car near half the width.
- Palms are few, short and almost all on the right; reference 01 has tall fan palms on both sides silhouetted against the haze, plus utility poles and wires.
- The air over the road is clear: no warm dust haze or backlit particles around the car.
- The paint shows a soft, even sheen instead of the crisp sky-and-road highlights along reference 01's shoulder line.
- The sea is a flat horizon with one islet; reference 02 has a curving turquoise bay and layered blue mountains.

## s2

- No light shafts or strong rim light: reference 11 is backlit through a broken roof, ours is an even, soft golden light.
- Paint reflects only sky and ground, so creases, panel gaps and the nose surfacing read softer and more rounded than the reference's sharp fender lines.
- Aero is modest: a small wing on a smooth body against the reference's large swan-neck wing and vented widebody.
- Wheels are shallow with little visible caliper depth; the reference's are deep-dished.
- The front intake and splitter read as flat black blocks fitted to the nose, without inner structure.

## s3

- The shallows in the foreground are grey-teal; reference 02's water turns clear turquoise over pale sand.
- The boulders are large, rounded and alike; reference 04 packs the shore with many small wet stones of mixed shape.
- Sand is uniform: no ripples, footprints or wrack line, and no plants or overhanging branches framing the water.
- Foam is streaky and flat up close, with no splash or spray.

## s4

- The cliff is one continuous face with shallow relief; reference 02 has separate fractured outcrops with deep shadowed gullies.
- Only a few small plant clumps grow on the face, against the reference's dense scrub and cacti on every slope.
- The sea runs flat to a hard horizon with no visible bay, white sand curve or mountain layers.
- No loose stones, gravel spill or dust on the road; the tarmac and verge are very clean.

## s5

- Shaded road and facades are darker and cooler than the sunlit village in references 05 and 06.
- No people, parked cars or street furniture clusters; reference 05's church forecourt is full of them.
- The church tower is small and distant, so it is less of a landmark than the reference's church front.
- Windows and shutters repeat in regular rows with shallow depth; reference 06's stone houses vary roofline, chimneys and gables far more.
- Motion blur is mild; reference 07 streaks the walls behind the car.

## s6

- No light shafts or airborne dust; reference 10's low sun cuts visible beams between trunks.
- The understory is sparse: little tall grass, fern or broad-leaf growth near the road, where reference 08 crowds the foreground.
- Crowns are flat clumps of leaf cards with less inner shading and translucency variation.
- The palette is narrower (olive and ochre) than the reds and golds of reference 10.

## s7

- No dust or motion: the cars are small and clean, while reference 14 has a truck throwing dust in the foreground.
- The hills are smooth and low; reference 14 has a stratified rock massif and a tall peak.
- The ground below the bridge is bare in places, with little scrub or rubble to sell the scale.
- The sky is a soft gradient with thin cloud, without the reference's towering cumulus or focal elements.
- One umbrella-pine form repeats across the whole valley.

## s8

- Background motion blur is mild; references 09 and 13 blur the roadside strongly, which sells speed.
- The street is muted next to reference 09's saturated autumn canopy.
- Paint highlights are soft and wheels read dark, with little rim detail at this distance.
- Cars are seen from behind with dark glass, so no drivers or front faces, unlike reference 13's pack coming at the camera.

## s9

- The guardrail footings are identical tan blocks at a fixed spacing.
- The braking boards use a chunky stroke font that reads as pixel lettering up close.

## s13

- The moon's glitter path on the sea is visible but faint compared with the street lamps.

## s15

- The dashboard is plain boxy geometry with little stitching, vent or switch detail.

## sweep

Inspected all 140 stops on High and on Low (`sweep-sheet.png`).

- No holes, untextured geometry, floating decals or empty village stretches seen; Low looks the same as High at thumbnail size.
- The rock cuttings across the hairpins (about s 950–1025) read as long, even walls with horizontal banding, more engineered than natural.
- The woods (s 2300–3300) repeat the same umbrella-pine and cypress shapes.
- The dark patch with a time at the top of s 350–750 is the HUD's lap flash, not part of the world.
- Pop-in cannot be judged from still frames, so the sweep does not test it.
