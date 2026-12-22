# Orbitarium verification

## Test conditions

Headed Chrome 150.0.7871.127 on Windows, NVIDIA GeForce RTX 3070 Ti, hardware WebGPU. Chrome reported a non-fallback Ampere adapter. I did not test an RTX 3060, other browser engines or physical GPU removal.

| 1920 × 1080 view | Simulation sites | Mean fps | 95th percentile interval |
|---|---:|---:|---:|
| Observation overview | 0 resolved sites | 60.0 | 17.8 ms |
| Fast head-on | 20,480 Earth + 4,352 Mars | 60.1 | 18.2 ms |

These are browser animation callbacks over 3.5 and 5.8 seconds. The second window includes impact. The display ran at about 60 Hz. The WebM recorder encodes at 25 fps. Observation draws the belt and ring detail analytically. **P** in the sandbox shows simulation sites, excluding cosmetic grains. The [measurement file](measurements.json) includes frame timing summaries, layout checks and isolated GPU trials.

## What the simulation produced

- Slow contact left one coherent object. It resumed particle integration with all 24,832 sites. In the grazing run, the two source centroids were 72,340 km apart after 6,100 simulated seconds. The smaller body broke up more extensively than in the example.
- At 17,500 seconds, 50.0% of fast-impact mass exceeded a point-mass escape estimate. In the 45° case, 1.69% met a bound, high-angular-momentum test at 48,000 seconds. These estimates cannot establish permanent escape or a stable orbit.
- Images 11–14 come from one live simulation. Images 12 and 14 use the same paused state. Image 13 shows a partial arc. I did not see a complete, settled disc or a new moon. The black-hole pass produced a hot ribbon without a full spiral.
- Both videos use visible controls and real-time mouse and keyboard events. The [free throw](free-throw.webm) starts from empty space. The [toolbox](toolbox.webm) uses all twenty tools. Look for P during Ring at 21 s, Laser at 69 s, Slice at 82 s, Bomb at 114 s, Antimatter at 121 s, Sculpt at 139 s and Supernova at 154 s.

## Differences and limits

Earth has a more curved horizon and brighter city lights than the sunrise photograph. The Sun has broader active patches. Jupiter has fewer small storms, Saturn is paler and the ring ice is enlarged. The jets and volcanic plumes are brighter and coarser than the spacecraft views. Some polar and far-side map data are reconstructed.

The contact line is narrower and individual clumps more granular than in the collision references. The reconstructed skin can show uneven edges during deformation. The starting orbital phases are illustrative. The solver uses compressible particles, approximate gravity in 64-site groups, simplified heating and cooling, and a softer giant-planet model. Unresolved worlds interact through mass centres. Ring grains have negligible mass. Lighting favours the dominant star. Lensing is a screen effect and the black hole has an enlarged capture radius.

Very thin debris can look granular or be difficult to pick. Connected matter can respond as one object. Extreme transfers can miss. Heavy scenes can slow the clock and shorten the roughly ten-second replay to stay within its memory budget. Simulated device loss restored the sandbox's starting copy and discarded the in-progress experiment.