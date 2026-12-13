# Cala d’Oro verification

**All automated checks in this run passed on the recorded machine.**

**Hardware coverage is limited.** The current GPU is ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11). The reference RTX 3060 and an integrated graphics device were not measured here. The gamepad check uses synthetic standard-layout button and stick values. Comparisons and sweeps are visual evidence and do not establish parity with the commercial references.

[15-shot gallery](gallery.png) · [Full lap with sound](volta.webm) · [Post-limiter PCM](audio-volta.wav) · [Lap frames](lap-sheet.png) · [Track sweep](sweep-sheet.png) · [Gate history](GATES.md)

## Test ledger

- PASS · Static build, local assets and 400 MB budget (0.2 s)
- PASS · Shared road geometry, turning radius, both models and boosted barrier contact (1.1 s)
- PASS · Chromium startup and shader preparation (36.2 s)
- PASS · World validation and grid location (0.1 s)
- PASS · Three laps, cockpit, nitro, race again, six laps at night and post-limiter bus (142.2 s)
- PASS · Full-lap VP8 video, Opus track and PCM sample peak (17.1 s)
- PASS · Keyboard and standard-layout controller mapping, steering, boost and anti-cut (3.2 s)
- PASS · Three pause, restart and menu cycles with heap and voice checks (17.2 s)
- PASS · Reproducible 1080p shots, reference sheets and live scene audit (23.0 s)
- PASS · Village frame times with all five opponents (26.7 s)
- PASS · High and Low sweep at 25 m intervals (8.9 s)
- PASS · No remote game requests or browser errors (0.0 s)
- PASS · Evidence completeness and current build identity (0.0 s)

## Race and handling

The script drives the real menu, submits the selected options, checks the grid and countdown, and drives with throttle, braking, steering and boost. The recorded chase lap runs on the browser clock. The remaining laps advance the same 120 Hz simulation faster than real time, checking contact every tick and sampling the chase solution at 30 Hz. Screenshots use deterministic grid and camera arrangements in the game renderer. The browser harness injects the test driver. It is absent from the game bundle.

| Journey | Player laps | Time | Passes between AI cars | Safety resets |
| --- | --- | ---: | ---: | ---: |
| [Golden hour](three-laps.json) | 1:50.633 · 1:45.291 · 1:45.283 | 5:21.208 | 16 | 0 |
| [Night](six-laps.json) | 1:49.966 · 1:45.000 · 1:45.008 · 1:45.016 · 1:45.000 · 1:45.000 | 10:34.991 | 24 | 0 |

The 0.6 s D input moved 2.10 m right with 29.20° clockwise yaw. A moved 2.10 m left. The arrow bindings produced the corresponding signs. Shift raised the post-test speed from 67.39 to 69.50 km/h and reduced the meter to 85.9%. Across the straight, the two cars gained 16.15 and 16.33 km/h at the top end. The same boosted speeds were used in the barrier contact test. The missed finish gate counted 0 laps. A legal crossing counted 1. [Browser control results](controls.json) · [Physics checks](gates/handling.json)

The two timed drives through the tightest bend stayed between 77.44 and 77.81 km/h. Across the races there were 2,759,856 wheel checks. The greatest measured wheel-to-surface mismatch was 0.0000 m. Minimum sampled chassis clearance was 0.092 m. Longest AI off-road interval was 0.000 s and longest stuck interval was 0.000 s. The camera checks logged 0 envelope violations. Contact and pass records are retained in the race logs. The test driver deliberately brushes the waterfront barrier to exercise the collision audio.

## World and renderer

The generation test cast 32,920 road probes on a 3456.357 m loop. Maximum detected terrain intrusion was 0.0000 m. The maximum edge join difference was 1.09 mm. Minimum bend radius was 35.99 m, maximum bank 6.19° and maximum grade 11.01%. The climb gains 53.42 m. There are 55 sequential gates and 10,605 registered obstacle and plant bases. The road and terrain heights are queried from the indexed render triangles. The bridge intentionally has a ravine below its deck.

The village has 237 units in tiers of 82, 77, 78. The architecture census includes Campanile, Osteria, Bottega, Palazzo, Villa, Loggia, Casa. The woods contain Date palm, Olive, Cypress, Stone pine, Aleppo pine, plus shrubs and groundcover.

- Veloce has 129,746 LOD0 triangles, 22 materials, 4 direct chassis hubs and 22 cabin meshes.
- Rivale has 126,430 LOD0 triangles, 22 materials, 4 direct chassis hubs and 22 cabin meshes.

The active High target uses 4× MSAA, 16× anisotropy, ACES filmic output, ambient occlusion at 960 × 540 and 3 PCF cascades at 2048 × 2048. The test checks linked shader sources and draw counts in addition to scene nodes. 50 named surface materials were inspected. The LCD uses a live instrument texture. Water, sky, lamps, glazing and particles have separate shaders or optical materials. [Live graph and renderer data](scene-stats.json) · [Source manifest](../ASSET-LICENSES.md)

## Sound

[Audio graph events](audio.json) · [Stream probe](media.json) · [Lifecycle checks](hygiene.json)

The post-limiter stereo PCM stream runs at 48000 Hz for 111.50 seconds. Sample peak is **-3.38 dBFS**, with RMS -14.19 dBFS. The maximum number of simultaneous voices during capture is 35. The player uses 7 stationary load bands and 4 coast bands. The five AI voices have independent panners. Gear changes adjust gain and pitch on already running buffers.

| First audible event | Offset in WAV |
| --- | --- |
| Gear shift | 00:02 |
| Nitro | 00:05 |
| Tire slip | 00:11 |
| Impact | 00:02 |
| Bridge resonance | 01:25 |
| AI pass-by | 00:02 |

| Restart cycle | Voices before | After restart | After menu | Collected heap in MiB |
| --- | ---: | ---: | ---: | ---: |
| 1 | 28 | 28 | 28 | 392.12 |
| 2 | 28 | 28 | 28 | 392.15 |
| 3 | 28 | 28 | 28 | 392.16 |

## Village performance

AMD Ryzen 7 5700G with Radeon Graphics, ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11), Chromium 141.0.7390.37, win32 10.0.26300 x64. The browser viewport is 1920 × 1080. Each sample starts in Z3 with all five opponents active, following warm-up. The timer uses consecutive animation frames with the browser rate cap and GPU vertical sync disabled for measurement. Average FPS is frame count divided by elapsed wall time. The 1% low is 1,000 divided by the mean duration of the slowest one percent of frames in milliseconds. [Raw intervals](performance.json)

| Preset | Lighting | Internal pixels | Frames | Average FPS | 1% low FPS |
| --- | --- | ---: | ---: | ---: | ---: |
| High | Golden hour | 1920 × 1080 | 718 | 89.59 | 44.47 |
| High | Night | 1920 × 1080 | 571 | 71.37 | 34.23 |
| Low | Golden hour | 1306 × 734 | 688 | 85.92 | 23.47 |

## Visual review

The [sweep sheet](sweep-sheet.png) covers 139 positions on each preset in 25 m increments. High comes first, followed by Low. [Sweep index](sweep.json) · [Scripted poses](camera-poses.json)

On the inspected approaches the grid, line paint and sand drifts follow the pavement. I found no separated road decal or hollow stretch through the town. Around 525–600 m the first sweep showed a repeated pattern on the opposite bluff. I varied the cliff shelf and projection, added outcrops and inspected the corrected bend. The village is still visibly modular, especially around 1,925 m. The woods have thinner coverage on the distant slopes around 2,375 m. Low loses thin rail and canopy detail earlier. At this spacing a sweep can miss brief transitions between samples. The video is the continuous check. The static map shows the edge of the scenery footprint away from the course.

The paired images preserve the full frame at matching resolution. Reference numbers refer to the supplied comparison pack. These are visual judgments from development, separate from the machine checks.

### [S1](./s1-reta-orla.png) · [comparison with 01, 02](compare/s1.png)

The camera sits behind the spoiler instead of low at the side. The palms have more open crowns than 01. The sea takes up a thinner band and the headland is hazier than in 02. The flags cast much straighter shadows.

### [S2](./s2-grid-3-4.png) · [comparison with 11](compare/s2.png)

11 shows the rear three-quarter view while the requested grid pose shows the nose. The Veloce has a narrower, flatter wing and more exposed brake rotors. Its paint reflects wider bands of sky and fewer small building details. The windshield reveals a helmet and buckets through darker glass.

### [S3](./s3-praia-espuma.png) · [comparison with 02, 04](compare/s3.png)

The camera is close to the high-tide mark rather than high over the bay in 02. The beach has fewer distinct tire tracks. The water is more cyan than 04. The whitewater comes from waves at rocks and the shore, without the broad wheel spray in 04.

### [S4](./s4-falesia-mirante.png) · [comparison with 02](compare/s4.png)

The foreground is a paved shelf with a guardrail. The reference has a loose dirt descent. The cove is narrower, the far shore is more strongly veiled by haze, and the rock formations have less fine fracture detail than 02.

### [S5](./s5-vila-rua.png) · [comparison with 05, 06, 07](compare/s5.png)

The bell tower is square with a tiled spire, whereas 05 shows an open arch. The stone courses and window spacing repeat more regularly than in 06. The camera looks along a bend and shows less wall streaking than the side-on pan in 07. The shop awnings are more saturated.

### [S6](./s6-bosque-luz.png) · [comparison with 08, 10](compare/s6.png)

The descent in 08 has more understory reaching across the road. Pine silhouettes here are flatter across the crown. There is less suspended dust, and 10 shows much stronger shafts through the canopy. Our pavement has a narrower sun streak.

### [S7](./s7-ponte-ou-tunel.png) · [comparison with 14](compare/s7.png)

14 looks across the valley from outside the road. This viewpoint shows the deck from the entry. The metal through-arches interrupt the sky, the spans are much shorter, and the abutments are exposed stone rather than long concrete piers.

### [S8](./s8-disputa.png) · [comparison with 09, 13](compare/s8.png)

The view follows the cars from behind while 09 and 13 look back at their noses. Palms replace the amber broadleaf canopy. The outer cars are spread further apart than 13. Speed streaking is weaker than the road-edge blur in 09.

### [S9](./s9-close-pista.png)

The low view isolates the weathered line, stone shoulder, rail posts and asphalt aggregate. The repeating concrete sections are easiest to see here.

### [S10](./s10-baixa-vila.png)

The S5 transform is reused. Reduced internal resolution softens the window frames and flag edges. The near facades, tower and props remain present.

### [S11](./s11-escala.png)

The car is beside the entrance and street furniture. The framed opening is about 2.3 m high. The car rests on the crossfall at the edge of the street.

### [S12](./s12-mapa.png)

Orthographic view with the start straight along the top edge. The loop, the hairpin, all three village rows and the bridge alignment are visible.

### [S13](./s13-night-coast.png)

The pool in front of the player and the red pavement glow behind are separate from the reflected moon on the sea. The star field is fixed.

### [S14](./s14-night-village.png)

Alternating light and dark rooms, amber lamps and cool headlights are visible. Street lights are pooled by proximity, which limits distant pavement illumination.

### [S15](./s15-cockpit.png)

The digital cluster is visible above the turning wheel. The roof header occupies more of the upper frame than in chase view. The side glass is suppressed from the driver position.
