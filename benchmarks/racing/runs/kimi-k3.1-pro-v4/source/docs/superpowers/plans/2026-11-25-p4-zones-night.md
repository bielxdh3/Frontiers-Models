# P4 Zones and Night Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete Z2–Z4 and functional Night lighting, then prove the P4 gate with clean world validation and reviewed S4–S7/S13–S14 captures.

**Architecture:** Each zone is a deterministic builder consuming the shared `Track`, terrain sampler, material library and obstacle/building registries. Static details are batched by material; all placement is arc-length relative. Reproducible shot poses come from the same spline and zone builders.

**Tech Stack:** Three.js 0.156.1, Node test runner, Playwright, existing CSM/SSAO/ACES/SMAA pipeline.

**Spec:** `racing-v4.md`, especially Sections 3–5, 12 and 13.

## Global Constraints

- No downloaded 3D geometry, runtime CDN, synthetic primary PBR textures or hardcoded world placement outside the spline pipeline.
- Rigid geometry stays at least 3 m beyond the road edge; foundations and terrain contact are validated.
- Z3 needs at least 60 units, five archetypes and two urban-depth tiers; Z4 needs four tree species and tree/shrub/groundcover strata.
- High keeps three 2048² CSM cascades, SSAO, ACES and post-processed antialiasing.

## Review Focus

- Curved streets can make conservative building bounds overlap: test every registered pair through `validateWorld()`.
- Cliff and bridge details must not invade the road: test exclusion and capture S4/S7.
- Night emissive geometry alone is insufficient: test actual `SpotLight`/`PointLight` counts and nonzero Night intensity.
- Repeated foliage must not become cone/cylinder trees: test branching and alpha-cutout species metadata.
- Low mode must retain zone silhouettes and file-backed materials: capture S5 again on Low during final verification.

---

### Task 1: Zone contract and Cliffside

**Files:** Create `src/world/Cliffside.js`, `tests/cliffside.test.mjs`; modify `src/world/World.js` only during integration.

**Interfaces:** `buildCliffside(world, materials) -> { group, audit(), update(time, night) }`; audit exposes `triplanar`, `corners`, `elevationGain`, `props` and `guardrails`.

- [x] Write failing tests for ≥3 corners, ≥40 m rise, triplanar rock shading, grounded guardrails/scree and deterministic output.
- [x] Run the tests and confirm failure because the module is absent.
- [x] Implement spline-derived cliff cladding, sea-side guardrail/parapet, gravel verge, scree and overlook; batch repeated meshes.
- [x] Run the new and existing Node tests.

### Task 2: Multi-depth Village

**Files:** Create `src/world/Village.js`, `src/world/BuildingFactory.js`, `tests/village.test.mjs`.

**Interfaces:** `buildVillage(world, materials) -> { group, audit(), update(time, night), getStreetPose(), getScalePose() }`; audit exposes `units`, `archetypes`, `depthTiers`, `alleys`, `plazas`, `landmark`, `lamps` and `litWindows`.

- [x] Write failing tests for ≥60 distinct units, ≥5 archetypes, two depth tiers, two alleys, plaza, landmark, real Night lamps/lit windows and grounded detailed architecture.
- [x] Confirm the tests fail because the module is absent.
- [x] Implement detailed procedural houses/shops/public buildings, recessed framed glazing, doors, eaved tiled roofs, shutters and balcony/awning/planter/chimney variations; merge static geometry by material.
- [x] Add continuous sidewalks, street fabric, plaza, landmark and warm Night lighting; register nonoverlapping bounds/foundations.
- [x] Run all Node tests and `validateWorld()` after integration.

### Task 3: Woods and Bridge

**Files:** Create `src/world/Flora.js`, `src/world/Woods.js`, `src/world/Bridge.js`, `tests/woods.test.mjs`; modify `src/world/Terrain.js` for the spline-derived ravine.

**Interfaces:** `buildWoods(world, materials) -> { group, audit(), getWoodsPose() }`; `buildBridge(world, materials) -> { group, audit(), getBridgePose() }`; `getBridgeSpan(track) -> { start, end, center }`.

- [x] Write failing tests for four branched alpha-cutout species, three flora strata, density, ground contact, bridge anchors/piers and a terrain opening beneath the deck.
- [x] Confirm red, then implement shared tree geometry, instanced strata, forest-floor shoulders and a structural bridge whose deck follows the existing road.
- [x] Run all Node tests and ensure road/terrain invariants remain clean.

### Task 4: Integration, Night and P4 Evidence

**Files:** Modify `src/world/World.js`, `src/main.js`, `src/rendering/Pipeline.js`, `src/vehicle/CarFactory.js`; create `src/rendering/VehicleLights.js`, `tests/night.test.mjs`, `verification/p4.mjs`; update `package.json`, `verification/GATES.md`.

**Interfaces:** `attachVehicleLights(car) -> { group, setEnabled(enabled), audit() }`; `window.racingDebug.zoneAudit()` and named reproducible shot methods return live audit/pose data.

- [x] Write failing tests for functional dual headlights, tail lights and Night-only intensity changes.
- [x] Integrate builders in road→terrain→obstacle order, register new materials with CSM and expose live zone/Night audits.
- [x] Add reproducible S4–S7/S13–S14 camera poses and a Playwright harness with comparisons, validation, runtime errors and High/Low checks.
- [x] Run P1–P3 regressions, all Node tests, production build and P4 captures; inspect every image and fix visual/world defects before recording P4.

### Task 5: P5 Race, Audio and UI

**Files:** Existing vehicle physics/AI plus new race state, audio and styled UI modules; automated `verification/p5.mjs` and unit tests.

- [x] Specify and test five same-physics AI opponents, sequential checkpoints, 3/6-lap flow, difficulty, menu/garage/setup/results, pause/restart and anti-cut.
- [x] Bundle documented CC0 stationary engine loops in ≥4 RPM bands with load layers, nitro/contact/ambience buses and real master-bus capture.
- [x] Implement graphical tachometer, nitro, minimap, position/lap/times and clean menu flow; run Section 13.1/13.2 tests.

### Task 6: P6 Optimization and Full Verification

**Files:** `verification/run.mjs`, final captures/sweep/video/audio/stats, `verification/REPORT.md`, `README.md`.

- [ ] Test Low preset, shader precompilation, stable restarts and full race journeys.
- [ ] Run `npm run verify` from a clean dependency install; capture all exact filenames, full-lap WebM with live audio, master-bus WAV, 25 m sweep and runtime-extracted stats.
- [ ] Report measured hardware/FPS/audio metrics and at least three concrete reference differences per compared shot; never invent unavailable GPU performance.
