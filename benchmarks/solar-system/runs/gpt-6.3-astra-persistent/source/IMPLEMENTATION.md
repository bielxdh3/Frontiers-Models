# Solar System Observatory

The preview runs at [127.0.0.1 on port 4173](http://127.0.0.1:4173/). [Observatorio.html](./Observatorio.html) contains the complete browser experience in a single file and works without a server. The preview and the file have separate browser storage. For continuity use Journal → My data to export a library, review it and import it in the other copy. External references need a connection.

## Project and runtime

The starting folder was `D:\6.3 PERSISTENT orbitario`. Git reported it was outside a repository, so there was no starting branch or commit. All work is local.

React 19 handles the controls, Three.js r180 renders the system in WebGL 2, and SVG and Canvas 2D draw annotations and laboratory diagrams. Strict TypeScript, Vite 7, Zod 4 and bundled fonts support both pt-BR and English. The app has no backend or analytics. No keys, user identity or device permissions are required for exploration.

- [Controller](src/controller.ts) owns selection, camera intent, time, transient tools, tours and saved collections. [State schemas](src/state.ts) validate both stored and imported data.
- [Engine](src/scene/engine.ts) owns one animation loop. The clock advances from monotonic elapsed time. Hidden tabs discard elapsed time, gaps are clamped to 500 ms and a manual pause survives either case. Modal tools suspend the main clock and rendering. A running diagram receives elapsed time separately.
- [Camera](src/scene/camera.ts) fits the free area around the visible controls. Flights resolve the moving destination every frame. Focus keeps a lighting-relative azimuth. Follow keeps an inertial offset. Dragging interrupts scripted travel. The view history stores up to 24 snapshots.
- [World](src/scene/world.ts) subtracts the camera center before submitting positions to the GPU. A body's translation, pole, spin and ring transforms are separate. Moons use the parent center and an idealized locked face. The annotation canvas is included in captures.
- Tours restore the earlier view and drop temporary overlays on exit. Explicit user preference changes remain. A photo temporarily overrides the view and playback state. If motion is kept while composing, that modeled time elapses. Quitting restores the former play or pause setting.

## Time, coordinates and sources

The reproducible opening is **2030-08-01 12:00 UTC** at **1,000×**. At 1× a modeled second lasts one real second. One day is 86,400 s, the week and demonstration month are 7 and 30 days, and the Julian year is 365.25 days. The model stops at 1800-01-01 or 2050-01-01 00:00 UTC. Reset View affects the camera. Reset Simulation restores the initial instant, rate and direction. Now reads the device clock.

Reference data were checked on **2026-12-12**. The [physical catalog](src/science/catalog.ts) and [orbit coefficients](src/science/elements.ts) use stable identifiers, km, kg, g/cm³, m/s², degrees, days and kelvin. Diameters are twice mean or representative radii, with a nominal solar radius. Gravity and temperature on giant planets have an atmospheric reference level. [JPL planet parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html), [satellite parameters](https://ssd.jpl.nasa.gov/sats/phys_par/), [satellite discoveries](https://ssd.jpl.nasa.gov/sats/discovery.html) and [NASA temperatures](https://science.nasa.gov/resource/solar-system-temperatures/) support the inspector. The 16 modeled moons are a curated subset. Mission milestones are bundled historical records with individual sources.

[Orbit calculations](src/science/orbit.ts) use the [JPL Table 1 approximation](https://ssd.jpl.nasa.gov/planets/approx_pos.html) for the eight planets. Elements advance linearly in Julian centuries from J2000. A bounded Newton solve gives eccentric anomaly in radians. The frame is the mean J2000 ecliptic, origin at the Sun. The display transformation is (X, Y, Z) → (X, Z, −Y). UTC approximates the dynamical time argument. The Earth point uses the Earth–Moon barycenter. Instantaneous distances use the physical positions at a common time.

- [JPL satellite mean elements](https://ssd.jpl.nasa.gov/sats/elem/) give fixed, parent-relative ellipses with illustrative phases. The Moon uses the ecliptic. Other orbits use Laplace or parent-equatorial planes. Small bodies use fixed [SBDB elements](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html) at JD TDB 2461200.5, except Pluto at 2457588.5. Accuracy degrades away from each epoch. Aurora is an invented comet.
- This educational calculation omits full mutual perturbations, relativity, detailed attitude and libration, and light-time corrections. It cannot predict eclipses or serve as telemetry. Apparent motion subtracts observer position and unwraps daily ecliptic longitude. The search finds a sampled reversal interval. The pulse freezes endpoints and takes three seconds on screen.
- [Laboratory math](src/science/labs.ts) uses SI for two-body ellipses, spherical gravity and weight. Daylight assumes a point Sun, flat horizon and no refraction. Phase is the visible lit fraction under parallel sunlight. Eclipses are separate schematic alignments.

## Display scale and imagery

[Exploration scale](src/science/scale.ts) uses one piecewise radial transform for paths and bodies. The knots include 1 AU → 24 and 30.1 AU → 76 scene units. Display radius is capped at 7.95 and scales as (radius / Earth radius)^0.375 times 1.93 for planets, 1.03 for moons and 1.3 for Vesta and Aurora. Moon semimajor axes are 3.9 + 2.05 × zero-based rank in displayed parent radii. Rings use the catalog radii relative to the body. **Relative scale** uses 2.5 scene units per AU for all dimensions. Outlined markers locate subpixel disks. Neither mapping changes physical calculations.

[Asset manifest](public/asset-manifest.json) lists inputs, resolution, color role, adaptations and fallback by asset. Adapted [Solar System Scope maps](https://www.solarsystemscope.com/textures/) use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Sixteen base colors come from NASA VTAD educational models under [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/). Some missing regions on Uranian moons have illustrative fills. The solar palette, background sky, cloud motion, comet activity, belt samples, night-light layer and enhanced fill are visual aids. No real star coordinates are implied. See [software and font notices](public/third-party.txt).

## Recovery and privacy

Small textures load before or alongside refinements. Failed loads have seeded fallbacks and Retry. A lost context preserves state, offers a projected diagram and attempts restoration. Quality uses projected-size geometry, pixel caps and sustained performance thresholds. PNGs are capped at 12 megapixels and the device texture limit. Recording, speech, audio, installation and native file sharing are capability-dependent. Text, image preview and local files remain available.

The production service worker caches a content-versioned list of local files. Its offline response is marked separately. The single-file edition embeds its resources and needs no worker. The library is versioned, limited to 500 entries and 2 MB, with a session-only fallback. Scene files contain only public view data. Full library exports include notes by design and omit image binaries. Import requires review before replacement.

## Verification

[Verification report](verification/REPORT.md) separates measurements, browser scenarios, emulation and limits. The project commands are `npm test` for scientific and state contracts, `npm run build` for strict checking and both release outputs, and `npm run verify:browser` for local browser suites against the development preview on port 5173. No build step is needed to open the supplied copies.
