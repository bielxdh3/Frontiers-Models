# Repository architecture

**Frontier Models** is organized as **benchmark → prompts → runs → provenance**. Runs live side by side rather than on permanent per-model branches.

**Orbitarium-bench** is the current display name of the legacy `benchmarks/solar-system/` archive. Its existing path, source snapshots, and exact archived prompts remain unchanged for provenance and link stability.

```text
Frontiers-Models/
├─ README.md
├─ README-PT-BR.md
├─ assets/
│  └─ frontier-models-hero-v7.svg
├─ docs/
│  ├─ METHODOLOGY.md
│  └─ REPOSITORY-ARCHITECTURE.md
├─ scripts/
│  ├─ render-benchmark-assets.mjs
│  ├─ verify-argon-archive.mjs
│  └─ verify-sol-archive.mjs
└─ benchmarks/
   ├─ solar-system/
   │  ├─ README.md
   │  ├─ README-PT-BR.md
   │  ├─ EXECUTION-ADDENDUM.md  (Orbitarium V3)
   │  ├─ RUNS.json
   │  ├─ *-PROVENANCE.md
   │  ├─ *-FILES.json
   │  ├─ prompts/
   │  │  ├─ sun-original.md
   │  │  ├─ frontier-v2.md
   │  │  └─ orbitarium-v3/   (current prompt + 42 visual references)
   │  └─ runs/
   │     ├─ opus-5.6/
   │     ├─ sonnet-5.6/
   │     ├─ gpt-5.6-sun-max/
   │     ├─ gpt-6.1-sol/     (outdated)
   │     ├─ gpt-6-astra-max/
   │     ├─ gpt-6.3-astra-max/     (outdated)
   │     ├─ gpt-6.3-astra-max-v3/
   │     ├─ gpt-6.3-astra-persistent/     (outdated)
   │     ├─ gpt-6.3-astra-persistent-v3/
   │     ├─ grok-4.6/
   │     ├─ grok-4.7/     (non-frontier)
   │     ├─ fable/
   │     ├─ fable-5.2/
   │     ├─ gemini-4-argon/
   │     └─ gemini-3.8-flash/
   └─ racing/
      ├─ README.md
      ├─ EXECUTION-ADDENDUM.md
      ├─ README-PT-BR.md
      ├─ RUNS.json
      ├─ prompts/
      │  ├─ README.md
      │  ├─ racing-v2.6.md  (legacy)
      │  ├─ racing-v3.1.md  (historical, frozen)
      │  ├─ racing-v3.2.md  (historical, frozen; premium UI/UX)
      │  ├─ racing-v3.3.md  (historical, frozen; coastal city and beach art)
      │  ├─ racing-v3.4/     (historical prompt + 14 visual references)
      │  ├─ racing-v4/       (current prompt + 14 visual references)
      │  ├─ racing-v3.1-attach.md
      │  ├─ racing-v3.2-attach.md
      │  └─ racing-v3.3-attach.md  (historical operational note)
      └─ runs/
         ├─ opus-5.6-v4/     (current; 828 files)
         ├─ sonnet-5.6-v4/   (current; 1,158 files)
         ├─ gpt-6.1-sol/
         │  ├─ SOURCE-PROVENANCE.md
         │  ├─ SOURCE-FILES.json
         │  ├─ SOURCE-REPOSITORY.bundle
         │  └─ source/
          ├─ gemini-3.8-flash/
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  ├─ SOURCE-REPOSITORY.bundle
          │  └─ source/
          ├─ gpt-6-astra/
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  ├─ SOURCE-REPOSITORY.bundle
          │  └─ source/
          ├─ gemini-3.8-v3.4/ (Non-frontier; 188-file snapshot)
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  └─ source/
          ├─ gpt-6.1-sol-v3.4/ (outdated; 104-file snapshot)
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  └─ source/
          ├─ gpt-6-astra-v3.4/ (outdated; 1183-file snapshot)
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  └─ source/
          ├─ opus-5.5-v3.4/ (outdated; 2100-file snapshot; owner-provided URL HTTP 404)
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  └─ source/
          ├─ gemini-4-argon-v3.4/ (outdated; 450-file snapshot)
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  └─ source/
          ├─ sonnet-5.5-v3.4/ (current; 2085-file snapshot)
          │  ├─ SOURCE-PROVENANCE.md
          │  ├─ SOURCE-FILES.json
          │  └─ source/
          └─ gemini-4-hydrogen-v3.4/ (outdated; 319-file snapshot)
             ├─ SOURCE-PROVENANCE.md
             ├─ SOURCE-FILES.json
             └─ source/
```

## Run snapshots and source pins

A vendored run folder contains a self-contained copy of model-produced files from an exact pinned source. A source-pinned record can appear in `RUNS.json` before full vendoring; it must not be described as a complete snapshot.

## Current references and history

The Orbitarium-bench current arena contains Opus 5.6, Sonnet 5.6, GPT-6.3 Astra MAX and GPT-6.3 Astra Persistent (all V3), Gemini 4 Argon and Fable 5.2. The earlier GPT-6.3 Astra MAX and Persistent runs, GPT-6.1 Sol, GPT-6 Astra and Fable 5.1 are outdated archived references; Grok 4.7 is an archived non-frontier reference. Historical and non-frontier runs remain discoverable. GPT-5.6 Sol V1 uses a different prompt and is kept outside the current reference hero.

Orbitarium V3 is the current input package: a frozen prompt with 42 credited visual references. It does not replace the prompt association of any earlier run.

## Provenance and future benchmarks

`RUNS.json` records source commit or archive hash, model, prompt reference, local path, archival state, display grouping (current, superseded, historical, open-weight leader, or non-frontier), and live URL. Prompts and snapshots are not rewritten when presentation changes.

Add new benchmark directories under `benchmarks/`. Each should preserve its exact input, original output or pinned source, and verifiable provenance.

Racing-bench V4.0 is the current input package, with 14 required visual references and seven current Racing runs. Kimi K3.1 Pro (V4.0) is archived as the open-weight leader, indexed in `open_weight_leader_runs`. Opus 5.5 V3.4, GPT-6.2 Astra V3.4.1, Fable 5.2 V3.4.1, GPT-6 Astra, GPT-6.1 Sol, Gemini 4 Argon and Gemini 4 Hydrogen are outdated archived frontier runs. The V3.4 race-first archive remains pinned: archived outdated **GPT-6.1 Sol (V3.4)** ([source](../benchmarks/racing/runs/gpt-6.1-sol-v3.4/source/), [owner-provided site](https://racing-gpt-6.1-sol.biel.dev.br/)), and the archived outdated **GPT-6 Astra (V3.4)** ([source archive](../benchmarks/racing/runs/gpt-6-astra-v3.4/source/), [owner-provided game URL](https://racing-gpt-6-astra.biel.dev.br/), HTTP 404 on 2026-11-05), and **Opus 5.5 (V3.4)** ([source archive](../benchmarks/racing/runs/opus-5.5-v3.4/source/), [owner-provided game URL](https://racing-opus-5.5.biel.dev.br/), HTTP 404 on 2026-11-05). Gemini's 188 Git-tracked files, Sol's 104 files, and Astra's 1,183 files and Opus 5.5's 2,100 files are archived separately with SHA-256 checksums at pinned commits (Gemini's external LFS video is not bundled). Opus 5.5's upstream report says its automated tests passed and 134.9 FPS High on RTX 3070 Ti, but the RTX 3060 and integrated-GPU targets were not measured. Astra's upstream report says 33/34 checks passed but the overall benchmark failed the High preset FPS target and visual gates P2–P4 were not demonstrated. Current-run membership does not imply benchmark acceptance. GPT-6.2 Astra (V3.4.1) is separately archived with 2,394 tracked files and owner-reported quota usage. The Gemini site responded HTTP 200 on 2026-11-02; gameplay was not independently verified. V3.3 is a preserved frozen historical specification with complete premium UI/UX (G12), high-quality coastal-city and beach environmental art (G13), 10 dedicated W01–W10 world-art inspections, and 38+ screenshot requirements. V3.2 and V3.1 prompts and attachments remain intact for archival reproduction. The three prior V2.6 projects are legacy/archived with retired public-game links omitted from the index; their exact source trees, SHA-256 manifests and Git-history bundles remain unchanged. The Orbitarium/Solar System archive and its existing paths remain unchanged.

Gemini 4 Argon Racing V3.4 is outdated and archived: [play](https://racing-gemini-4-argon.biel.dev.br/), [complete local source](../benchmarks/racing/runs/gemini-4-argon-v3.4/source/), [SHA-256 provenance](../benchmarks/racing/runs/gemini-4-argon-v3.4/SOURCE-PROVENANCE.md). The original source repository URL is intentionally not referenced. This run adds 450 Git-tracked blobs while its original prompt delivery and gameplay acceptance remain unverified. The [version-independent operational companion](../benchmarks/racing/EXECUTION-ADDENDUM.md) consists solely of the three owner-provided paragraphs; no copy of its former contents is retained.

Sonnet 5.5 is the fifth current Racing V3.4 entry, distinct from Opus 5.5. [Play the owner-designated site](https://racing-sonnet-5.5.biel.dev.br/), [browse the pinned local source](../benchmarks/racing/runs/sonnet-5.5-v3.4/source/), and [inspect its source provenance](../benchmarks/racing/runs/sonnet-5.5-v3.4/SOURCE-PROVENANCE.md). Source commit `f2400ade4bb8485c768adfa379fd1b4f0d958807` and tree `de894f9787d161fd35e96f0dd993eab3984ca453` contain 2,085 tracked regular files. Original prompt delivery and independent game acceptance are not established; the original source repository is not linked.

The [Gemini 3.8 Flash Racing V3.4 snapshot](../benchmarks/racing/runs/gemini-3.8-v3.4/source/) is now classified as **Non-frontier**, not a current Racing run. The original archived source, SHA-256 manifest, provenance, prompt association, and [live game URL](https://racing-gemini-3.8-flash.biel.dev.br/) are retained unchanged; only the current-arena membership and discovery classification changed.

Gemini 4 Hydrogen is an outdated archived Racing V3.4 run: [source](../benchmarks/racing/runs/gemini-4-hydrogen-v3.4/source/), [SHA-256 manifest](../benchmarks/racing/runs/gemini-4-hydrogen-v3.4/SOURCE-FILES.json), and [provenance](../benchmarks/racing/runs/gemini-4-hydrogen-v3.4/SOURCE-PROVENANCE.md). All 319 tracked files (379,164,707 bytes), including local assets and verification media, are preserved exactly at pinned commit dd66f11572. No owner-designated live-game URL or independent acceptance verification is claimed.

GPT-6.2 Sol and Gemini 4 Neon are separate V3.5 runs with 553 and 319 tracked files respectively. Owner-provided game URLs: [Sol](https://racing-gpt-6.2-sol.biel.dev.br/) and [Neon](https://racing-gemini-4-neon.biel.dev.br/); reachability has not been independently verified. Execution resource measurements are recorded in the Racing execution metrics. Earlier run associations and Orbitarium remain unchanged.
