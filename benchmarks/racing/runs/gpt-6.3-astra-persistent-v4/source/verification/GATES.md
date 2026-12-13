# Cala d’Oro development gates

## P1 · Skeleton and handling

Passed the geometry and controls gate. Evidence is in [handling.json](gates/handling.json), [the overhead pair](gates/p1-compare.png), [S12 at this stage](gates/p1-s12.png) and [the placeholder chase view](gates/p1-drive.png). The first design exceeded 3.5 km. Shortening the descent brought it to 3,456.36 m. The first robot lap took 95.74 s. Retuned engine output, ratio spacing, corner approach and braking. Both models completed a lap in the requested window, without barrier contact or resets. At the radius below 40 m the speed stayed within 77.44–77.82 km/h.

The overhead view has no assigned reference. Compared its plan to the curved beach in 02. The initial interior had regular rows of peaks and a conspicuous ridge running straight along the waterfront. Reduced the small-scale relief, broadened the transition and varied the distance to the ridgeline. The full loop is visible with an inlet and switchback on the seaward side. The water, terrain colors and cuboid car in these historical captures are placeholders specific to P1.

## P2 · Bodywork, lighting and driver view

Passed the model and driver-view checks. [Side-by-side with 11](gates/p2-compare.png), [technical data](gates/p2-stats.json), [full lock](gates/side-full.png), [cockpit](gates/cockpit.png) and [night instrument check](gates/cockpit-rs-night.png). The test scene initially omitted the mesh registration for the road and terrain. Corrected the registration and checked both ground and shadows in Chromium. Removed the panel running through the cabin, moved the display above the wheel, softened the hard front corners, joined the pillar tips to the roof and capped body compression at the tires. The measured clearance uses the actual tire vertices transformed into the sprung body's space against the circular tub at full lock in both directions, pitch and roll extrema and full travel. The projected apertures retain over 25 mm clearance in those samples.

Compared with 11 the reflections have less fine variation, the lamps are arranged in horizontal units on the GT, and the wheel spokes are more exposed. The stage isolates the car, with the terrain still a placeholder. It tests the night dashboard before the external night lighting in P4.

## P3 · Waterfront

[Waterfront comparison with 01, 02, 04](gates/p3-compare.png) and [structural check](gates/p3-stats.json). Passed the Z1 slice review. The first shader had an illegal GLSL identifier. Renamed it and tested the compiled surface. A filtered depth sampler treated the open ocean as foam. Replaced it with a half-float orthographic height survey of the actual coast, then adjusted the wash for waves, foam irregularity and shallower transparency. Enlarged the frond silhouettes, remapped photographed vegetation cutouts into clumps, revised gantry lettering and reduced repeat geometry. The grid and sand drifts are part of the banked asphalt shader. The mountains in 02 have more distinct strata, the vegetation in 01 is more tightly packed in the distance and 04 shows much more spray from vehicles crossing water. The playable route stays on dry land. The gate is separate from pack and HUD verification.

## P4 · Town, cliff road, descent and night

The [comparisons](gates/p4-compare.png), [night coast](gates/chase-night.png), [night town](gates/town-night.png) and [generation measurements](gates/p4-stats.json) are the pre-race gate evidence. Passed the spatial and lighting checks. There are 82, 77 and 78 units in the three tiers. The first lookout missed the lower coast, a chevron was backface-culled, the earlier crowns were too uniform and the terrain shader reached the texture sampler limit. Reframed the view, fixed winding, assembled smaller photographic leaf sprays and packed forest roughness into the forest map alpha channel. Rechecked day and night in the hardware browser with no shader errors or warnings. The night check at this stage has two active player projectors. AI lighting belongs to the live pack check in P5.

The compared views still have simpler background geology than 02, a more regular street cadence than 05, less atmospheric scattering than 10 and a steel span rather than the concrete silhouette in 14. These are differences in composition and detail. The frame rate for a complete grid remains to be measured.

## P5 · Race, UI and recorded sound

[Pack comparison](gates/p5-compare.png), [world](gates/p5-stats.json), [three laps](three-laps.json), [six laps](six-laps.json), [restart lifecycle](hygiene.json), [audio graph](audio.json). Corrected a crop on the menu hero, moved the small track map away from the car, softened the timing overlays and tightened AI passing clearance. The first full run reached results, passed the input, anti-cut and hygiene checks and captured a 111.50 second stereo WAV with peak −3.48 dBFS. It raised a duplicate-library warning from the test harness. Removed its second Three.js import and ran a focused load, six-car graph, driver-camera and audio check with an empty browser issue log. The review frame has a higher camera, cooler distant peaks and less edge blur than 09 and 13. The full verification reruns these tests on the optimized build.

## P6 · Presets, performance and final verification

The early [performance baseline](gates/p6-performance.json) was below target. The first [distance and batching pass](gates/p6-batching.json) reduced draws but generated an [invalid simplified wheel bound](gates/p6-before-wheel-fix.json). Replaced tuple inputs with typed lathe points. Precompiled day, night and cockpit render paths. Corrected headlight exposure on nearby cars, reshaped nitro exhaust jets, expanded the shoreline survey and varied the opposite cliff faces. The final geometry scan found 0 invalid position buffers. The final [browser log](console.json) and [test ledger](tests.json) refer to the current build. [Full visual report](REPORT.md) · [Comparisons](compare/) · [Sweep](sweep-sheet.png)

| Preset | Lighting | Internal pixels | Frames | Average FPS | 1% low FPS |
| --- | --- | ---: | ---: | ---: | ---: |
| High | Golden hour | 1920 × 1080 | 718 | 89.59 | 44.47 |
| High | Night | 1920 × 1080 | 571 | 71.37 | 34.23 |
| Low | Golden hour | 1306 × 734 | 688 | 85.92 | 23.47 |

The measured hardware was ANGLE (NVIDIA, NVIDIA GeForce RTX 3070 Ti (0x00002482) Direct3D11 vs_5_0 ps_5_0, D3D11). An integrated GPU and a physical controller remain unverified. Earlier gate images are development snapshots.
