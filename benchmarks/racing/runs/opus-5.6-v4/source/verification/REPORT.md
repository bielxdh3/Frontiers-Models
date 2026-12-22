# Verification report

## Open failures

None. Every automated check of the last run passed. Limits of what could be measured are listed under [Not measured, not perfect](#not-measured-not-perfect).

## Test machine

| | |
| --- | --- |
| GPU | ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11) |
| CPU | AMD Ryzen 7 5700G with Radeon Graphics, 16 threads |
| Memory | 32 GB |
| System | Windows_NT 10.0.26300, Node v24.14.1 |
| Browser | chrome 150.0.7871.127, 1920×1080, headless |
| Run finished | 2026-12-22T13:19:58.391Z |

## Build

202 files, **242.1 MB** (limit 400 MB). `index.html` at the root: yes. Reference pictures shipped: 0. 3D model files shipped: 0. Requests that would leave the local server are blocked. Such a request fails with a console error, and console errors fail the tests, the pictures and the lap: there was none. 1 page load was also logged request by request (perf).

## Automated tests

| Test | Result | Checks | Time |
| --- | --- | --- | --- |
| 1. Full race journey, 3 laps, Golden Hour | pass | 12 / 12 | 88 s |
| 2. Extended race, 6 laps, Night | pass | 5 / 5 | 109 s |
| 3. Pause, restart and menu, three cycles | pass | 9 / 9 | 66 s |
| 4. Steering and control integrity on the Z1 straight | pass | 7 / 7 | 80 s |
| 5. Cutting off the track does not count a lap | pass | 3 / 3 | 31 s |
| 6. AI competence over both races | pass | 6 / 6 | 0 s |
| 7. World, physics and camera integrity | pass | 12 / 12 | 18 s |
| 8. Scene, asset and pipeline audit | pass | 7 / 7 | 39 s |

Every single check with its measured values and the browser console is in `logs/`.

Selected values:

- Steering, key held 0.6 s: `D` +3.81 m, yaw +19.25° (clockwise) at 83.5 km/h; `A` -3.54 m, -18.74°.
- Nitro over 2 s: +19.6 % acceleration, meter 0.511 → 0.031.
- 3 laps, Golden Hour: 118.05 / 107.05 / 107.017 s for the player's car; 13 genuine overtakes, 8 of them by AI cars; safety resets 0, automatic resets 0.
- 6 laps, Night: 117.092 / 108.992 / 109.017 / 109.05 / 109.167 / 109.117 s; 8 genuine AI overtakes; safety resets 0, automatic resets 0.
- World: terrain at least 0.27 m below the carriageway, largest step beside the road 0.128 m, bank 5.29°, grade 7.6 %, tightest radius 30.112 m, length 3462.035 m, nearest rigid obstacle 3.084 m from the road.
- Barriers: both cars were shot off the road every 20 m around the circuit at six angles and 270 km/h with nitro held, 2,088 runs. 1,776 of them hit something (wood 271, rock 198, post 420, stone 318, rail 391, building 178); none got through. The deepest overlap of body and barrier for a moment was 1.71 m (Vento GT at s = 1150 m, coming down on the barrier out of a jump).
- Barriers during the two long races: 0 cars got through, checked for every car in every one of 122,379 physics steps.

## Performance

Real-time drive through all of Z3 (s 1663-2535), chase camera, autopilot, five AI cars in the race, vsync off, 1920x1080. Other programs can spoil a run, so the processor load they cause is measured during every run. A run with more than 1.25 busy cores outside the game (the system alone needs up to 0.95) is repeated. In the end the three runs with the least outside load count for a setting, whatever their result; the table shows the median of these three.

| Setting | Average FPS | 1 % low | Range of the three averages | Slowest of all runs | Processor time per frame | Graphics time per frame | Outside load |
| --- | --- | --- | --- | --- | --- | --- | --- |
| High, Golden Hour | **129.4** | 84.3 | 126.2 – 130.5 | 115.8 (7 runs) | 7.2 ms | ≤ 4.68 ms | 0.93 – 1.18 cores |
| High, Night | **113.6** | 44.6 | 111.6 – 120.6 | 88.5 (30 runs) | 8.5 ms | ≤ 6.65 ms | 0.75 – 1.42 cores |
| Low, Golden Hour | **163.4** | 103.9 | 162.3 – 172.9 | 140 (30 runs) | 5.6 ms | ≤ 5.41 ms | 1.02 – 2.17 cores |
| Low, Night | **165.8** | 109.1 | 155.5 – 166.8 | 109.1 (30 runs) | 5.6 ms | ≤ 6.24 ms | 1.43 – 1.58 cores |

All runs, as average / 1 % low @ outside load in cores:

- High, Golden Hour: 121.5/75.5 @ 1.59 · 120.7/85.3 @ 1.45 · 129.4/84.3 @ 0.93 · 115.8/30.7 @ 3 · 130.5/95.1 @ 1.16 · 126.2/82.7 @ 1.55 · 126.2/68.3 @ 1.18
- High, Night: 120.6/87 @ 0.75 · 109.1/50.3 @ 1.91 · 113.6/44.6 @ 1.29 · 112/28.2 @ 1.7 · 124.2/84.6 @ 1.48 · 117.2/64.1 @ 1.71 · 103.1/25.9 @ 2.55 · 112.3/43.8 @ 3.49 · 104.7/30.8 @ 3.21 · 110/65.8 @ 1.69 · 110/49.7 @ 1.6 · 111.3/39.8 @ 2 · 104.7/31.7 @ 2.97 · 99.4/27.5 @ 3.86 · 103.8/34.3 @ 2.75 · 103.5/29.9 @ 3.09 · 91.7/18.2 @ 3.13 · 100.1/21.1 @ 3.39 · 99.4/18.9 @ 3.47 · 104.4/33.2 @ 2.66 · 88.5/17.5 @ 3.39 · 96/28.8 @ 3.98 · 110/47.5 @ 1.66 · 111.6/51.2 @ 1.42 · 106.5/44 @ 1.87 · 103.4/32 @ 2.76 · 108.3/37.2 @ 2.47 · 101.1/34.1 @ 2.9 · 104.6/24.8 @ 1.43 · 97.4/22.9 @ 3.4
- Low, Golden Hour: 146.7/51.1 @ 3.51 · 153.3/60.4 @ 2.98 · 156.5/62 @ 2.87 · 159.2/64.7 @ 2.5 · 155.4/77.1 @ 2.53 · 149.5/52.8 @ 3.02 · 154/50.5 @ 2.79 · 153.7/63.5 @ 2.41 · 163.4/103.9 @ 2.17 · 162.3/78 @ 1.71 · 148.4/54.9 @ 3.85 · 159.9/60.8 @ 2.45 · 158/92.2 @ 2.86 · 172.9/115.3 @ 1.02 · 151.3/55.8 @ 3.15 · 145.2/92.3 @ 4.75 · 161.3/65 @ 2.93 · 145.2/91.3 @ 3.78 · 146.5/52.8 @ 3.66 · 144.6/81.5 @ 4.55 · 143.9/95.3 @ 4.18 · 144.4/84.6 @ 4 · 140/87.1 @ 4.03 · 143/90.9 @ 3.98 · 145.7/64.3 @ 3.29 · 155/60.6 @ 2.81 · 142.9/83 @ 3.44 · 146.6/97 @ 3.07 · 149.9/57.6 @ 3.54 · 147.6/95.7 @ 3.43
- Low, Night: 135.6/61.6 @ 4.62 · 156.3/88.3 @ 2.22 · 129.4/63.8 @ 5.18 · 142.8/60.7 @ 3.81 · 154.7/89.1 @ 2.46 · 144/53.2 @ 3.57 · 140.2/74.3 @ 4.09 · 156.1/76.1 @ 1.77 · 155.5/78.6 @ 1.57 · 160/94 @ 1.75 · 143.1/53 @ 3.65 · 154/96.9 @ 2.01 · 148.2/47.3 @ 3.35 · 165.8/109.1 @ 1.43 · 166.8/92.3 @ 1.58 · 142.1/78.1 @ 3.25 · 152.2/56.7 @ 2.46 · 152.8/77.8 @ 1.93 · 156.2/59.5 @ 2.17 · 147.5/62.6 @ 2.16 · 157.5/75.4 @ 1.76 · 131.1/52.1 @ 4.46 · 135.9/61.2 @ 4.78 · 141.4/89.9 @ 3.65 · 110.4/18.4 @ 5.04 · 109.1/14.8 @ 4.68 · 118.9/39.3 @ 5.25 · 112.9/19 @ 4.63 · 110.9/17.8 @ 5.61 · 128/26.4 @ 2.81

**Another program kept the machine busy: 5 of the 12 runs behind this table were undisturbed. An idle machine should reach at least these values.**

## Remarks on this set of results

- These results come from a fresh copy of the project with `npm ci`, on the development computer itself, not on a second one. Build, tests, pictures, sweep and lap were made in one go; frame rates, comparisons and report were added with separate calls of the same script (`--only=…`). Shortly before, `npm ci && npm run verify` had passed in a single run with exit code 0; the game has changed in one detail since then (the field of view at the start of a staged race).
- Another project ran its own simulations and browser tests on this computer all the time. The frame-rate series took 2 hours 39 minutes and 97 runs, 5 of them undisturbed.
- A second series was interrupted after 18 runs and is not part of these numbers. Its only undisturbed run gave 124.6 FPS (1 % low 53) for High at Golden Hour. Its slowest run, High at Night next to a busy program, gave 65.1 FPS (1 % low 8.7), the lowest average of all series.
- The graphics times in the table are upper limits (≤): each was taken only once, while the other project used the graphics card as well. Undisturbed measurements during development gave 4.0 and 5.3 ms for High and 1.3 and 1.6 ms for Low (Golden Hour and Night) before the last changes to leaves, beach and ravine, and 1.35 ms for Low at Golden Hour after them.
- The hitches behind the 1 % lows are not tied to places on the circuit. In four logged runs through the village the slow frames came at different spots every time, and none of them coincided with a new shader, texture or mesh.

## Audio

`audio-volta.wav` is the PCM that leaves the master limiter, tapped by an AudioWorklet during the recorded lap.

| | |
| --- | --- |
| Master peak | **-1.51 dBFS** (limit −1.0) |
| Level (RMS) | -17.12 dBFS |
| Length, rate | 126.9 s, 48000 Hz stereo |
| Voices at once, maximum | 70 |
| Voices before / after three restarts | 65 / 66 (menu: 3) |
| RPM bands of the player engine | 8 on throttle |
| Samples that were not finite | 0 |

| Event | Time in the recording (mm:ss) |
| --- | --- |
| gear shift | 00:06, 00:09, 00:16, 00:18, 00:19, 00:23 |
| nitro boost | 00:05, 00:21, 00:42, 00:59 |
| tyre slip | 00:36, 00:36, 00:45, 00:51 |
| impact | 00:12, 00:19, 00:23, 00:28 |
| bridge entry | 01:36 |
| bridge exit | 01:38 |
| AI pass-by | 00:17, 00:19, 00:21, 00:29 |

The full list is in `audio-events.json`.

## Lap video

`volta.webm`: 126.9 s, 1920×1080, vp9,opus, 116.9 MB. High preset, chase camera, five AI cars, real time, live sound. Lap 121.475 s from the standing start, finishing it in position 2. The game rendered 59.4 FPS while encoding; everything else on the machine kept 3.44 processor cores busy.

## Screenshots and honest differences

All pictures are 1920×1080 and come from `src/test/shots.ts`; side-by-side versions are in `compare/`.

### S1 — Waterfront straight at speed

`s1-reta-orla.png`, High, Golden Hour, s = 543.2 m, 174 km/h, lap 2, position 6. Camera -78.11, 6.66, 4.58, 66.6° vertical. Compared with reference 01, 02.

1. Ref 01 has dust and moisture glowing around the palms; our air is cleaner, so the backlight reads as a plain yellow gradient and the scene feels flatter towards the sun.
2. Ref 01 draws a crisp rim along roof, wing and wheel arches; ours only catches the roof and the rear deck, and the shaded bumper is a fairly even mauve with little reflected detail.
3. The hillside on the right is much emptier than the slope in Ref 02: terraces and single bushes instead of rock, scrub and cactus.
4. From the chase camera the sea is a thin strip, so the turquoise-to-blue shift that makes Ref 02 is not visible in this picture (it is in S4).

### S2 — Hero car on the grid

`s2-grid-3-4.png`, High, Golden Hour. Camera 46.75, 4.75, 7.65, 30° vertical. Compared with reference 11.

1. The white body in Ref 11 carries soft, broken reflections of beams, windows and trees; our door reads as a broad, nearly flat red area.
2. Our shut lines are even dark grooves; in Ref 11 the edges of boot lid and rear wing catch small highlights that make the panels look pressed from sheet metal.
3. Ref 11 is built from more layers: riveted arch extensions, a glossy black diffuser, braced wing supports. Our front has a grille, two intakes and a finned splitter with plain bumper between them.
4. The shaded asphalt under our car is lighter and bluer than the deep black in Ref 11, so the car sits a little less heavily on the ground.
5. Our dark spokes lose definition inside the arch; in Ref 11 even the lettering on the rims can be read.

### S3 — Shoreline

`s3-praia-espuma.png`, High, Golden Hour, s = 196.6 m, 148 km/h, lap 2, position 6. Camera 272.95, 1.17, 51.69, 56° vertical. Compared with reference 02, 04.

1. Ref 04 lets you look down to the stones on the bottom; our shallows are clear for only a couple of metres before the reflection takes over.
2. The foam is a web of threads of similar width; the splashes in Ref 04 range from fine bubbles to solid white.
3. Our stones lie loosely on smooth sand with space between them; the bank in Ref 04 is packed with wet stones of every size, wood and soil.
4. Nothing grows near the water and no plant frames the picture, as the bush does in Ref 04.
5. The swell is low and never breaks; the bay in Ref 02 has visible lines of surf.

### S4 — Cliff road above the sea

`s4-falesia-mirante.png`, High, Golden Hour, s = 966.2 m, 86 km/h, lap 1, position 6. Camera -440.84, 21.68, -169.76, 60° vertical. Compared with reference 02.

1. The rock face in Ref 02 has big fracture planes and overhangs; our road cut is a continuous band of similar height whose top edge is too regular.
2. The seaward side of the headland is smoother than the road cut: rock scans on the terrain without ledges or fallen blocks at its foot.
3. Ref 02 looks into a wide bay with a bright beach and mountains behind it; here the view ends at an open, hazy horizon with fewer layers of depth.
4. Dust and loose stones around the wheels give Ref 02 its energy; our cars climb on clean asphalt and are small in the frame.

### S5 — Village street

`s5-vila-rua.png`, High, Golden Hour, s = 1892.8 m, 108 km/h, lap 1, position 5. Camera -163.37, 54.97, -416.62, 62.9° vertical. Compared with reference 05, 06, 07.

1. Refs 05 and 06 show passers-by and spectators; our village has café tables, benches and shop signs but not a single person.
2. Ref 07 has strongly coloured paint over visible brick courses and beams that throw long shadows on the wall; our plaster is paler and smoother, and the shaded fronts on the left go uniformly dark.
3. Roofs are layered on the right and behind the church, but the left side is only one storey high at this spot, less dense than the skyline in Ref 06.
4. Ref 06 frames the street with a tree close to the camera; nothing green overlaps the frame here.
5. The paving slabs are large and regular, their joints repeat visibly along the pavement.

### S6 — Woods in grazing light

`s6-bosque-luz.png`, High, Golden Hour, s = 3267.6 m, 65 km/h, lap 1, position 5. Camera 629.85, 9.75, 92.68, 60.6° vertical. Compared with reference 08, 10.

1. Ref 10 has one clear shaft of light between the trunks, carried by dust; ours is a soft glow around the sun without a distinct beam.
2. There is no dust. In both references it hides the ground between the cars and separates the layers of the forest.
3. The crowns near the sun glow as in Ref 10, but they read as rounded clumps; in Ref 08 single leaves stay visible much further away.
4. In Ref 08 no ground is visible between the plants; here sand and leaf litter show between the shrubs on the inside of the bend.
5. Everything is one family of green; Ref 10 mixes red, orange and yellow foliage.

### S7 — Viaduct

`s7-ponte-ou-tunel.png`, High, Golden Hour, s = 2896.5 m, 133 km/h, lap 1, position 4. Camera 525.2, 39.81, -168.77, 56° vertical. Compared with reference 14.

1. The ground in Ref 14 is strewn with rubble up to the camera. Our ravine has scree and boulders along the brook, but the slopes beside it are fairly bare grass with single shrubs.
2. Our mountain lacks the fine erosion gullies of the one in Ref 14, and the forest in front of it is made of similar round crowns.
3. The masonry meets the slope cleanly, but there is no weathering line, soil or debris where stone and ground touch.
4. The brook has an even surface, without rapids or foam around the stones.
5. Half of the valley lies in shade, so contrast and depth are weaker than in the evenly lit reference.

### S8 — Pack battle

`s8-disputa.png`, High, Golden Hour, s = 973.2 m, 78 km/h, lap 1, position 6. Camera -416.42, 15.05, -138.5, 61.4° vertical. Compared with reference 09, 13.

1. Refs 09 and 13 look at the noses of the cars from a low camera; the chase view shows tails, so the pack has less face and presence.
2. The road surface streaks far more in Ref 13; our blur is strong on the rock wall but the asphalt stays quite sharp.
3. Ref 09 closes the corner with autumn trees on both sides and has leaves lying on the road; here it is rock on one side and low scrub on the other.
4. The cars stay flatter than those in Ref 09: roll and dive are there but modest.

### S9 — Road surface, kerb, verge and guardrail

`s9-close-pista.png`, High, Golden Hour, s = 3322.4 m, 98 km/h, lap 1, position 6. Camera 594.9, 7.74, 99.63, 54° vertical.

Aggregate, cracks, worn edge line, painted concrete kerb, gravel verge and rail with footings are sharp to the vanishing point. Looking closely, the change between two detail levels of a pine shows as a fine dot pattern.

### S10 — Pose of S5 on Low

`s10-baixa-vila.png`, Low, Golden Hour, s = 1892.8 m, 108 km/h, lap 1, position 5. Camera -163.37, 54.97, -416.62, 62.9° vertical.

Same simulation, same camera as S5. Lower internal resolution, no motion blur and simpler reflections; textures, houses, awnings, plants and street furniture stay.

### S11 — Scale: car beside a front door

`s11-escala.png`, High, Golden Hour. Camera -261.97, 50.89, -286.42, 52° vertical.

Door 2.1 m, storey 3 m, car 1.3 m high: the roof of the hatch ends below the door frame.

### S12 — Circuit from above

`s12-mapa.png`, High, Golden Hour. Camera 62, 3050, -170, 15.6° vertical.

Whole circuit from 3 km up, haze switched off for this picture only.

### S13 — Night on the coast

`s13-night-coast.png`, High, Night, s = 822.3 m, 88 km/h, lap 1, position 5. Camera -357.5, 8.68, -9.26, 62° vertical.

Moon track on the sea, own headlights on the road, tail lights of the pack. Close to the camera the dark blue car body is hard to read.

### S14 — Night in the village

`s14-night-village.png`, High, Night, s = 1855.5 m, 99 km/h, lap 1, position 5. Camera -200.64, 54.76, -416.33, 62.2° vertical.

Street lamps, shop windows, festoon and church floodlights light the street; the bright patch on the bumper is the headlight of the car behind.

### S15 — Cockpit in mid-corner

`s15-cockpit.png`, High, Golden Hour, s = 1800.2 m, 69 km/h, lap 1, position 5. Camera -250.01, 53.21, -408.47, 60° vertical.

Steering wheel turned with the front wheels, live cluster and centre display. The mirrors show the blurred reflection cube, not a true mirror image, and the left spoke can cover the gear digit in tight bends.

## 25 m sweep

`sweep/` and `sweep-sheet.png`: the chase camera every 25 m around the lap, High and Low. I went through both halves of the sheet and opened single pictures wherever something looked odd.

- Floating decals or textures: none seen. Road paint, rubber, cracks and sand are part of the road shader; skid marks are meshes on the surface.
- Empty corridors: none in Z3. Between s ≈ 1675 and 2525 there are houses on both sides with further rows behind them; the plaza (2100-2150) opens to the sea on the right.
- Stretched rock: none seen in Z2 or at the cuts in Z4 (triplanar projection). On Low the rock uses one scan instead of two, so repeats are easier to spot on the long wall between 875 and 1150 m.
- Weakest stretches: the straight from 100 to 750 m looks similar for a long time, and with the low sun ahead the road glare hides surface detail; the slopes around 1200-1350 m have fairly even scrub.
- Pop-in on High: trees and shrubs cross-fade with a dither pattern (42 m and 135 m), visible when you look for it. Railing bars, louvres and tile ends appear at 150 m and are not noticeable at speed.
- Shingle and other loose stones are switched off in 48 m cells, somewhere between 105 and 160 m from the camera (High), without a fade; at that size it is hard to see.
- Pop-in on Low: the same hand-overs happen at 20 m and 62 m, fine building detail appears at about 42 m and small stones at 60 m. Without MSAA the dither and leaf edges are coarser; this is the most visible weakness of the preset.

## How the runs are driven

- Menus, pause, camera, steering, throttle and nitro in the tests are real key events. An autopilot drives the player's car in the long races, the sweep, the pictures, the video and the frame-rate runs; it uses the same four controls and the same physics.
- Tests 1 and 2 run part of the races with up to 12 times as many physics steps per picture to save time. The step length (1/120 s) never changes, so the result is the same race. The video, the sound, the sweep and the frame rates are not accelerated.
- Test 4 parks the rivals out of the way. Test 5 puts the car across the infield on purpose. Nothing else moves cars by hand.
- For a picture the race is simulated from the grid to about 20 m before the spot and then rendered normally. S2, S11 and S12 are static scenes. S5 and S10 replay the same race, so their cameras are identical.
- Races repeat exactly as long as no keys are pressed, so the cars stand at the same spots in every run. Only what moves with time differs: in two independent runs, six compared pictures (S3, S11 to S15) clearly differed in 0.01 % (S14) to 8.6 % (S3, moving water) of their pixels.

## Not measured, not perfect

- **Low on an integrated GPU has not been measured.** The integrated GPU of the test machine is not active. On the RTX 3070 Ti a Low frame takes 1.3 to 1.6 ms of graphics time when nothing else uses the card; a current integrated GPU has very roughly 1/8 to 1/10 of its throughput, which would mean about 60 to 95 FPS at 1080p. That is an estimate, not a measurement.
- **High on an RTX 3060 has not been measured either.** A High frame takes 4 to 5.5 ms of graphics time on the undisturbed RTX 3070 Ti; even at 1.6 times that, 60 FPS leaves a wide margin.
- Tested in Chrome on Windows only (Direct3D 11 through ANGLE). Firefox and Safari were not tried.
- The gamepad mapping is tested through a simulated Gamepad API device, not with physical hardware.
- The gates P3 to P5 were built and reviewed in order, but their entries in `GATES.md` were written up afterwards from the working notes, and the pictures they point to are the final ones.
