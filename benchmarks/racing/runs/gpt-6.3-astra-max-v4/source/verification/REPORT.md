# Porto Lume verification

**Automated checks passed on the local machine.** The run covers the hardware below. No RTX 3060 or integrated-GPU result is inferred. The photographs remain a qualitative target.

## Performance in the village

ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11) · AMD Ryzen 7 5700G with Radeon Graphics          · Chromium 150.0.7871.127 · 1920 × 1080

| Quality | Light | Internal | Frames | Average FPS | 1% low FPS |
| --- | --- | --- | ---: | ---: | ---: |
| High | Golden hour | 1920 × 1080 | 352 | 66.29 | 49.69 |
| High | Night | 1920 × 1080 | 339 | 63.85 | 33.36 |
| Low | Golden hour | 1382 × 778 | 386 | 72.69 | 49.75 |
| Low | Night | 1382 × 778 | 381 | 71.62 | 49.75 |

After 30 warmup frames, each case takes 5.3 seconds of animation-frame intervals while all six cars drive through Z3. The 1% low is the reciprocal of the mean of the slowest one percent of frame intervals. Display pacing and background load can influence these figures. See performance.json.

## Racing and controls

- 3 laps, Golden hour in 05:20.99, best lap 01:44.81. 10 AI-on-AI passes, 0 resets, 0 invalid camera samples. Longest off-road or stuck interval was 0.14 s.
- 6 laps, Night in 10:35.88, best lap 01:44.81. 10 AI-on-AI passes, 0 resets, 0 invalid camera samples. Longest off-road or stuck interval was 0.14 s.

The first lap uses real time, a keyboard launch, then a test driver. Later laps run the same fixed physics with renders sampled between batches. The camera checks cover rendered frames. Wheel contacts are queried during every vehicle step. A separate test rejects an off-course lap. Keyboard D and A displaced the car 1.71 m and -1.71 m respectively over 0.6 s. Shift raised final speed from 24.03 to 24.73 m/s.

## World and rendering

Length 3003.51 m, minimum radius 31.96 m, peak banking 4.00°, maximum grade 9.67%, road edge gap 0.00 m. 18124 registered objects, 0 errors. 148 buildings in 2 tiers with 6 designs. Orsa GT has 65166 triangles and 17 materials. Vela RS has 64786 triangles and 17 materials. Live shadow sizes 2048×2048, 2048×2048, 2048×2048, 4× MSAA, 16× road filtering. Inspect scene-stats.json for file maps, renderer and node checks.

## Audio and restart hygiene

The stereo post-limiter tap ran for 112.18 s. Peak -4.29 dBFS, PCM file peak -4.29 dBFS. Maximum 25 simultaneous sources during recording. Voices before and after three cycles, in order, were 22, 22, 22, 22. Collected heap in MB was 24.40, 24.44, 24.49, 24.50.

| First event | Audio time |
| --- | --- |
| nitro | 00:00.28 |
| gear shift | 00:01.36 |
| impact | 00:02.56 |
| AI pass-by | 00:12.48 |
| tire slip | 00:23.48 |
| bridge | 01:19.24 |

Times are measured from the audio context at the first in-game event. See journey.json, streams.log and audio-volta.wav.

## Capture coverage

Fifteen 1920 × 1080 frames, reference pairs in compare/ and 242 chase thumbnails at 25 m spacing, across both quality levels. The scripted capture positions use rolling starts for driving views, fixed inspection poses for the showcase, sand, road and parked car, and a vector plan derived from the spline. Static web payload 52.84 MB.

﻿## Visual review

The comparisons under compare/ place the game at left. Each reference occupies another 1920 × 1080 panel. These are inspection sheets, excluded from dist/.

| Shot | Observations |
| --- | --- |
| S1 · 01, 02 | The chase camera looks straight down the lane while 01 looks across the rear quarter. The sun track falls to the right of the car and the palms have smaller crowns. The sea is a thin strip beyond a wall, so the beach curve occupies less of the image than in 02. |
| S2 · 11 | The player car presents its nose while the white car in 11 presents its rear and diffuser. The shoulder catches a broad highlight instead of the narrower streak across the reference car. The camera looks slightly down onto the roof and there is more visible space above the tires. |
| S3 · 02, 04 | There is one main foam band and thinner satellite streaks. The line of surf bends less than the bay in 02. The rocks sit farther apart and the sun reflection is broader and warmer than the reflections on the sheltered water in 04. |
| S4 · 02 | The switchback and road fill most of the foreground. The rock wall is more uniform in color than the layered formations in 02. There is less plant cover on the upper cliff, and a narrower beach is visible below. |
| S5 · 05, 06, 07 | The lighthouse is round with red bands where 05 has a square bell tower. The road is wider relative to the frontages than in 06. Repeated shutters and aligned sills make the blocks more regular, and the plaster has fewer irregular weather stains than 07. |
| S6 · 08, 10 | The hedge at rail height is more continuous. The upper canopy repeats clusters and leaves more sky open in the center. There is a warm transmission glow through the leaves, with less volumetric separation between trunks than in 10. |
| S7 · 14 | The arch and hangers frame the player's lane. The reference shows the span in profile. The supports here are mostly below the sight line, the ravine is smaller and the vegetation at the approach is greener. |
| S8 · 09, 13 | The cars are seen from behind and the left hatch is close to the camera. The pack stretches farther along the road than the group in 13. There is less roadside blur and fewer deep tree shadows than 09. |
| S9 · inspection | Examine the lane-edge wear, segmented curb and rail footings against the close asphalt. The white paint has a cleaner edge than most aged public roads. |
| S10 · comparison to S5 | Low uses the same coordinates and driving approach. Roof and railing edges are softer and the smaller shadow maps give a softer shadow at the lamps. |
| S11 · scale | The parked vehicle uses the sidewalk height. Its roof sits below the door lintel and the tires stay visible down to the paving. |
| S12 · plan | The colored arcs are projected directly from the sampled centerline. The two bridge transitions and the lap line are indicated with checks. |
| S13 · coast at night | Moonlight reflects off the sea. The forward spots light the road around the gantry. Palms become near silhouettes outside the light pools. |
| S14 · village at night | Warm window light contrasts with the cooler beam on the roadway. Adjacent windows sometimes repeat a lighting pattern. The beacon is brighter than the roofline. |
| S15 · cockpit | The driver sits left of center. The rotating wheel and instrument pod remain below the road sight line. The mirror has a reflective housing without a second live rear camera. |

## Known limits

- The supplied commercial screenshots have richer reflected scenery, shadow detail and vegetation variety. This build uses static HDR image-based lighting, approximate coastline reflection, a screen-space edge blur and alpha-cutout plants. The appearance has not been independently rated.
- The driving model uses front tire demand and rear contact integration with bounded lateral slip. Barriers are represented by a continuous spline envelope. The suspension moves visually and the car stays upright. There is no independent airborne or rollover solver.
- The six stationary engine buffers come from one recorded source in six pitch variants, blended with two additional recorded load and coast layers. Ground, skid and ambient sounds reuse filtered samples and simple ambience cues. The UI includes a music level control, but no optional music track.
- The tests exercise keyboard input and simulation. A physical gamepad, an integrated GPU, other browsers and a second clean machine were unavailable for confirmation. Camera clearance and the still sweep cannot establish that every possible user-driven pose is free of clipping.

## Inspection of the 25 m sweeps

Reviewed both 121-frame sheets from the recorded run, one frame at each distance from 0 to 3,000 m. At thumbnail resolution I did not see a detached lane marking, a road-width obstruction, a missing span, clearly stretched vertical cliff UVs or an empty section between village blocks.

- **Waterfront** · The strip between 0 and 275 m shows repeated paving wear and a relatively straight seawall. Glare just beyond the start can reduce contrast. Flags and poles are easier to resolve on High.
- **Cliff** · Rock units and green tufts around 825–950 m repeat visibly. The upper ridge silhouette is simple. Some distant planting is less prominent on Low.
- **Village** · The 1,125–1,750 m sequence has a continuous street edge and openings into deeper rows. A gap at the lighthouse plaza lets the hill show through. Some frontage designs recur within the same block.
- **Woods** · The bridge opens the view around 2,050–2,125 m. The trees framing 2,400–2,750 m have similar heights and silhouettes. The change back to palms and sun glare around 2,875–2,925 m is especially apparent in the sequence.

The stills do not resolve transitions between sample positions. Low culls background plant batches at a shorter distance than High, so changes at the visibility boundary remain possible. The fully timed video covers High in Golden hour. The 6-lap Night test is accelerated.

