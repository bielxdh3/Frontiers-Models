# Local verification · 2026-12-12

Chromium 141.0.7390.37 ran with an empty browser profile and ANGLE Vulkan SwiftShader on Windows. There was no remote deployment. The built Vite preview was exercised at http://127.0.0.1:4173/. The local development server at port 5173 was used for component and performance probes. [Standalone evidence](standalone.json) comes from a separate offline file URL context.

## Outcomes

| Area | Observed result and evidence |
| --- | --- |
| Scientific checks | 10 of 10 passed with `node --test validation/model.test.js`. Solver residuals, invalid inputs, epoch determinism, interval endpoints, Earth–Moon barycentre and Mars order-of-magnitude J2000 checkpoints, physical/display independence, moon hierarchy, reversibility, daylight, lunar geometry, gravity and Kepler's third law. No independent comparison with a full numerical ephemeris. |
| Integrated scenarios | A through G passed against the production build. [Journey log](journeys.json) and [script](journeys.js). The scenario assertions cover the state changes described below. |
| Keyboard, storage, motion and offline | [Built app log](built.json). Keyboard catalog, interrupting an Earth flight with Saturn, relative ring framing, space in a draft, English notes and units, reload, portable scene import, bad storage recovery, offline cache and elevated text size. 43 cached files. Offline reload, Jupiter system and schematic eclipse worked. |
| Picking and visibility | [Visual log](visual.json). Clicks selected the moving Sun and eight planets. [Learning log](learning.json) also records direct lunar selection. A drag did not trigger selection. Touch pinch and tap were emulated. Actual human-device gesture feel remains open. |
| Extended catalog | Catalog interaction visited all 35 entries and opened Sources. The NASA URL of each entry returned a corresponding page when checked. 32 body entries include a hypothetical comet. Two schematic belts and a conceptual cloud complete the catalog. |
| Time, camera, layers | Required speed buttons, signed/zero/invalid rates, direction while paused, minute steps, UTC date bounds, now, scrubbing, resets, keyboard camera ownership, preset views, Back and Forward, labels, trails and scientific overlays were exercised in Chromium. |
| Comparisons and labs | Pair editing, units, ratios, CSV, alternate scale axes, reference body, editable orbit and sandbox reset, season presets, phase/eclipses, outer distances, retrograde motion and illustrative shadow diagrams were exercised. [Lab images](labs.jpg) and [motion](motion.jpg). |
| Tours and activities | All six tours were started and navigated. Previous, next, pause, resume, restart and exit were exercised. Earth and Moon was followed to completion. Recorded all 12 state-based challenge completions, including a full Mercury orbit. Wrong-answer and retry behavior was sampled. [Learning results](learning.json). |
| Personal collections | Added a favorite, note, date and view. Reloaded local records. Renamed, duplicated and deleted examples, exported a backup, rejected an invalid import, restored valid data and opened a shareable scene. The scene file excluded the journal. |
| Photos and sound | Confirmed preview and saved [PNG](saturn.png) with caption, [2880 × 1800 output](high-res.jpg), square framing and Earth and Saturn presets. Chromium produced a video preview after a short recording. Mute and audio activation controls were exercised. Audible speech quality, installed voices and other codecs were not assessed. |
| Fallbacks | [Disabled WebGL and local storage](fallback.jpg), [failed texture](missing.jpg), failed video capability, malformed data and WebGL loss/restoration produced usable states. Storage tests included a denied getter. Tab visibility changes were simulated with document events. No physical OS tab suspension or GPU reset. |
| Layout | Inspected images at [360 × 740](screen-360.jpg), [390 × 844](screen-390.jpg), [768 × 1024](screen-768.jpg), [1024 × 720](screen-1024.jpg), [1440 × 900](release.jpg) and [844 × 390](screen-844.jpg). No viewport overflow from visible shell buttons in the six samples. Also inspected [mobile inspector](mobile-inspect.jpg), [landscape note](landscape-note.jpg), [comparison](mobile-compare.jpg) and [laboratory](mobile-lab.jpg). |

## Integrated journeys

| Scenario | Checks |
| --- | --- |
| A | Followed the Moon, changed to one day per second, paused and compared the displayed parent distance before and after changing scale. Returned through the local system to overview. |
| B | Paused the Grand Tour at Saturn, inspected, dragged, captured a PNG, returned to stop 9 of 12 and advanced. |
| C | Compared Earth and Jupiter, changed to English and miles, checked downloaded CSV for names and units. |
| D | Edited and saved an elliptical experiment, compared Earth’s static inspector fields before and after, then restored the experimental preset. |
| E | Set an August 1985 instant, bookmarked, reversed, returned via the bookmark and compared the complete ruler readout. Froze and saved the measurement. |
| F | Reloaded a saved view, rejected malformed JSON, previewed and accepted a valid backup, duplicated and deleted a record. |
| G | Resized from portrait to landscape with Earth's inspector and a draft open. Verified the draft after resize and after dismissing and reopening the editor. |

## Measured performance

The desktop development preview used adaptive quality, 1280 × 800 drawing buffer, device pixel ratio 1. Each requestAnimationFrame sample lasted approximately 2.45 seconds after a short settling interval. These counts measure browser callbacks. A stationary comparison does not redraw the WebGL world on every callback.

| View | fps | Median / p95 ms |
| --- | ---: | ---: |
| Overview | 33.0 | 33 / 33 |
| Earth | 29.2 | 33 / 50 |
| Saturn | 26.7 | 33 / 50 |
| Jovian moons | 33.8 | 33 / 34 |
| Comparison | 60.3 | 17 / 17 |
| Running orbit experiment | 24.3 | 50 / 50 |
| 30 days per second | 32.5 | 33 / 33 |

The [initial sample](perf.json) recorded 14.7 fps in comparison and 16.3 in the experiment. Eliminating dynamic backdrop blur and suspending covered scene work improved both in the [second sample](perfFinal.json). The sample predates the final packaging and keyboard fixes. It does not establish a sustained 60 fps 3D rate. A sampled selection handler took 15.9 ms. Development resources transferred 5.58 MB, of which 2.16 MB were WebP. The production JS bundle was about 981 kB uncompressed and 263 kB gzip. Vite reported a large-chunk advisory.

After four lab, focus and capture cycles, the browser counted 49 listeners and 9.28 MB JS heap after forced GC. Another four cycles ended at 49 listeners and 9.34 MB. DOM nodes rose from 363 to 399 across those batches. The short sample does not rule out longer-term retention, quantify GPU allocation or prove adaptation stability across devices.

## Evidence boundaries

[Control script](controls.js) uses browser events and selected state assertions. The first development probe imported a second store under a different Vite URL, and two button selectors addressed unavailable controls. [First results](controls.json) contain the lab and layer checks. [Targeted rerun](controls2.json) used the page-loaded module and the dialog sound control. [Navigation rerun](controls3.json) used L and O on the focused canvas. Early diagnostic images are retained separately from the linked release images. A production keyboard probe uncovered an autofocus issue and verified the correction in the final build.

These are sampled functional checks. No manual operation of every permutation, assistive-technology audit, physical phone, real GPU, cross-browser pass, native installation, interrupted mobile OS lifecycle, or universal optional-API guarantee is claimed.

