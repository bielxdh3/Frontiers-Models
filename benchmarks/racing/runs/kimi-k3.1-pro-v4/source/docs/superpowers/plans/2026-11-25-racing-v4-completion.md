# Racing V4 Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete P3–P6 and all reproducible deliverables without regressing the verified P1/P2 implementation.

**Architecture:** Extend the current Three.js game with shared file-backed materials, spline-derived zone builders, a single race state owner, DOM/SVG interface and Web Audio sample mixer. Keep the live debug surface explicit for deterministic browser tests and screenshot poses.

**Tech Stack:** Three.js 0.156.1, three-csm 4.2.1, Vite 6, Node test runner, Playwright, Sharp.

**Spec:** `racing-v4.md`; design: `docs/superpowers/specs/2026-11-25-racing-v4-completion-design.md`.

## Global Constraints
- One closed 3D spline in `track.json` drives road, terrain, checkpoints, AI, scenery and camera poses.
- Zero downloaded 3D models, zero synthetic primary PBR textures, zero remote runtime assets, and nothing from `refs/` in `dist/`.
- Execute gates in order and do not claim visual approval without reading captures.
- The project has no git repository: skip commit/worktree steps and preserve evidence in `verification/`.
- Never fabricate runtime, FPS, audio or scene metrics.

## Review Focus
- World edits can regress road/terrain contact: run `npm run verify:p1` after zone geometry.
- Textures can be missing/wrong-sized/color-space errors: assert image dimensions and file-backed metadata in Node and browser.
- Fast simulation can advance physics while paused/finished: pin race transitions in unit tests and full browser journeys.
- Audio restarts can duplicate sources or clip: inspect continuous source IDs, voice counts and measured post-limiter PCM.
- Camera shots can be stale or overwritten by animation: pin explicit pose mode before capture and inspect every mandatory image.

### Task 1: P3 material and waterfront slice
**Files:** `src/rendering/MaterialLibrary.js`, `src/world/Waterfront.js`, `src/world/World.js`, `src/world/Road.js`, `src/main.js`, `tests/materials.test.mjs`, `tests/waterfront.test.mjs`, `verification/p3.mjs`, `ASSET-LICENSES.md`.
**Interfaces:** `MaterialLibrary.load(renderer,onProgress)` returns named PBR materials and `getAudit()`; `buildWaterfront(world,materials)` returns `{group,update(time,night),audit()}`.
- [ ] Write failing tests for ≥2048 asphalt, ≥8 anisotropy, file-backed albedo/normal, water/foam/wet-sand nodes and ≥12 props/100 m.
- [ ] Run `node --test tests/materials.test.mjs tests/waterfront.test.mjs`; expect missing module/asset failures.
- [ ] Download allowed CC0 sets locally; implement the library and Z1 geometry without touching the spline or car physics.
- [ ] Run tests, P1 and P2 regression checks, then `npm run verify:p3`; inspect S1/S3/comparisons and record P2/P3 gate results.

### Task 2: P4 cliff, village, woods and night
**Files:** `src/world/Cliffside.js`, `src/world/Village.js`, `src/world/Woods.js`, `src/world/Props.js`, `src/world/World.js`, `src/rendering/Pipeline.js`, `tests/zones.test.mjs`, `verification/p4.mjs`.
**Interfaces:** zone builders return groups plus `audit()`; world exposes `groundAt(x,z)`, obstacle records and `setNight(boolean)`.
- [ ] Write failing tests for triplanar metadata, ≥60 nonoverlapping units/5 archetypes/multiple tiers, ≥4 species/3 strata, grounded obstacles and active night lamps/headlights.
- [ ] Run tests and verify failures.
- [ ] Add detailed deterministic architecture, vegetation and bridge geometry; all placements use arc length/lateral offsets and terrain samples.
- [ ] Run tests/P1–P3, capture S4–S7/S13/S14 plus comparisons, inspect and fix defects, record P4.

### Task 3: P5 race, AI, UI and sampled audio
**Files:** `src/game/RaceSession.js`, `src/game/Input.js`, `src/game/GameUI.js`, `src/audio/AudioSystem.js`, `src/main.js`, `src/styles.css`, `tests/race.test.mjs`, `verification/p5.mjs`.
**Interfaces:** `RaceSession.step(dt)` owns six cars/state; UI actions call `start(config)`, `pause()`, `restart()`, `menu()`; audio exposes `unlock()`, `update()`, `stats()` and post-limiter capture.
- [ ] Write failing tests for sequential laps, anti-cut, six-car position, countdown/pause/restart/results and continuous RPM-band source lifecycle.
- [ ] Run tests and verify failures.
- [ ] Implement five equal-physics AI cars, playable menu flow/gamepad, graphical HUD, recorded stationary engine bands and contact/zone sounds.
- [ ] Run tests and automated 3/6-lap, night, state hygiene, steering, nitro, anti-cut, overtake and audio checks; record P5 only on zero failures.

### Task 4: P6 optimization and complete evidence
**Files:** `src/rendering/Pipeline.js`, `src/game/Performance.js`, `verification/run.mjs`, `verification/capture.mjs`, `verification/audio.mjs`, `verification/REPORT.md`, `README.md`, `package.json`.
**Interfaces:** one `npm run verify` starts its own server, writes all required artifacts, and exits nonzero on any failed test.
- [ ] Write failing manifest/completeness checks for S1–S15, comparisons, 25 m sweep, runtime stats, WebM/WAV and report sections.
- [ ] Run checks and verify missing-artifact failures.
- [ ] Implement low-quality scaling, shader precompile, deterministic shot poses, sweep/video/PCM capture and performance reporting.
- [ ] Run `npm run build && npm run verify`, inspect captures/sweep, fix critical defects, and document unresolved limits instead of hiding them.
