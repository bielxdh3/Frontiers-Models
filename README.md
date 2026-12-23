<div align="center">

<img src="./assets/frontier-models-hero-v7.svg" alt="Frontier Models — independent Racing and Orbitarium benchmark collection with 13 featured runs (7 Racing and 6 Orbitarium)" width="100%" />

<br/>

[![Benchmark](https://img.shields.io/badge/benchmark-frontier%20models-7C3AED?style=flat)](./benchmarks)
[![Benchmarks](https://img.shields.io/badge/benchmarks-2-2563EB?style=flat)](./docs/REPOSITORY-ARCHITECTURE.md)
[![Current runs](https://img.shields.io/badge/current%20runs-13-DB2777?style=flat)](./benchmarks/racing/RUNS.json)

# Frontier Models

**Exact prompts. Pinned provenance. Complete project snapshots. Explicit evidence.**

[![Português (Brasil)](https://img.shields.io/badge/Idioma-Portugu%C3%AAs%20(BR)-2563EB?style=flat)](./README-PT-BR.md)

[Open Racing-bench](./benchmarks/racing/) · [Open Orbitarium-bench](./benchmarks/solar-system/) · [Methodology](./docs/METHODOLOGY.md)

**Website:** [frontier-models-ui.vercel.app](https://frontier-models-ui.vercel.app) — browse every current run and compare the Racing scenes side by side.

</div>

## ⚔️ Current benchmark runs

### Racing-bench V4.0 — current race-first benchmark

V4.0 is the default; earlier runs carry their version.

| Current model | Play | Source code | Tokens | Time |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.6** | [Play racing](https://racing-opus-5.6.biel.dev.br/) | [Opus 5.6](./benchmarks/racing/runs/opus-5.6-v4/source/) | ~293.8M | ~13h 41m (elapsed) |
| ✧ **Sonnet 5.6** | [Play racing](https://racing-sonnet-5.6.biel.dev.br/) | [Sonnet 5.6](./benchmarks/racing/runs/sonnet-5.6-v4/source/) | ~333.3M | ~9h 15m (elapsed) |
| ✧ **Fable 5.2** | [Play racing](https://racing-fable-5.2-v4.biel.dev.br/) | [Fable 5.2](./benchmarks/racing/runs/fable-5.2-v4/source/) | ~58.32M | 3h 42m (elapsed) |
| ☀️ **GPT-6.2 Sol (V3.5)** | [Play racing](https://racing-gpt-6.2-sol.biel.dev.br/) | [GPT-6.2 Sol (V3.5)](./benchmarks/racing/runs/gpt-6.2-sol-v3.5/source/) | 5.75%\* | 1h 22m |
| ◈ **Gemini 4 Neon (V3.5)** | [Play racing](https://racing-gemini-4-neon.biel.dev.br/) | [Gemini 4 Neon (V3.5)](./benchmarks/racing/runs/gemini-4-neon-v3.5/source/) | ~33.08M | 3h 03m 19s |
| ✦ **GPT-6.3 Astra Persistent** | [Play racing](https://racing-gpt-6.3-astra-persistent.biel.dev.br/) | [GPT-6.3 Astra Persistent](./benchmarks/racing/runs/gpt-6.3-astra-persistent-v4/source/) | ~70.16M | 8h 15m (elapsed) |
| ✦ **GPT-6.3 Astra MAX** | [Play racing](https://racing-gpt-6.3-astra-max.biel.dev.br/) | [GPT-6.3 Astra MAX](./benchmarks/racing/runs/gpt-6.3-astra-max-v4/source/) | ~12.77M | 43m 39s (elapsed) |

*Metrics appear only when recorded; token totals include cache where stated. — = not recorded. [Metrics and limitations](./benchmarks/racing/EXECUTION-METRICS.md).*

\* GPT-6.2 Sol: 5.75% of the weekly quota, as confirmed by the maintainer; token count and plan unspecified. Sol: reported duration; Neon: transcript-verified total execution time, not isolated active time.

**V3.5 inputs:** [Prompt](./benchmarks/racing/prompts/racing-v3.5/racing-v3.5.md) · [14 reference images](./benchmarks/racing/prompts/racing-v3.5/refs/).

**V4.0 inputs:** [Prompt](./benchmarks/racing/prompts/racing-v4/racing-v4.md) · [14 reference images](./benchmarks/racing/prompts/racing-v4/refs/).

**V3.4 inputs:** [Racing prompt](./benchmarks/racing/prompts/racing-v3.4/racing-v3.4.md) · [14 reference images](./benchmarks/racing/prompts/racing-v3.4/refs/) · [Operational addendum](./benchmarks/racing/EXECUTION-ADDENDUM.md).

**Racing V2.6 archive:** [Historical runs and source](./benchmarks/racing/README.md).

### Orbitarium-bench — current references

Runs marked V3 use the current prompt; the others came before it.

| Model | Live project | Source code | Tokens | Time | Estimated cost |
| --- | --- | --- | ---: | ---: | ---: |
| ♬ **Opus 5.6 (V3)** | [Open Opus 5.6](https://orbitarium-opus-5.6.biel.dev.br/) | [Code: Opus 5.6](./benchmarks/solar-system/runs/opus-5.6/source/) | ~330.5M | 11h 11m (elapsed) | $137.58 |
| ✧ **Sonnet 5.6 (V3)** | [Open Sonnet 5.6](https://orbitarium-sonnet-5.6.biel.dev.br/) | [Code: Sonnet 5.6](./benchmarks/solar-system/runs/sonnet-5.6/source/) | ~452.2M | 10h 48m (elapsed) | $123.69 |
| ✦ **GPT-6.3 Astra MAX (V3)** | [Open GPT-6.3 Astra MAX](https://orbitarium-gpt-astra-6.3-v3.biel.dev.br/) | [Code: GPT-6.3 Astra MAX](./benchmarks/solar-system/runs/gpt-6.3-astra-max-v3/source/) | ~78.23M | 1h 30m 11s (effective) | — |
| ✦ **GPT-6.3 Astra Persistent (V3)** | [Open GPT-6.3 Astra Persistent](https://orbitarium-astra-6.3-persistent.biel.dev.br/) | [Code: GPT-6.3 Astra Persistent](./benchmarks/solar-system/runs/gpt-6.3-astra-persistent-v3/source/) | ~95.53M | 2h 02m 28s (effective) | — |
| ◈ **Gemini 4 Argon** | [Open Gemini 4 Argon](https://orbitarium-gemini-4-argon.biel.dev.br) | [Code: Gemini 4 Argon](./benchmarks/solar-system/runs/gemini-4-argon/source/) | — | — | — |
| ◆ **Fable 5.2** | [Open Fable 5.2](https://orbitarium-fable-5.2.biel.dev.br/) | [Code: Fable 5.2](./benchmarks/solar-system/runs/fable-5.2/source/) | ~91.74M | 7h 10m (session) | $134.32 |

**V3 inputs:** [Prompt](./benchmarks/solar-system/prompts/orbitarium-v3/orbitarium-v3.md) · [42 reference images](./benchmarks/solar-system/prompts/orbitarium-v3/refs/).

**Frontier V2 inputs:** [Prompt](./benchmarks/solar-system/prompts/frontier-v2.md).

## How it fits together

```text
FRONTIER MODELS                         2 benchmarks · 13 current runs
│
├── RACING-BENCH (V4.0 default)                 7 current runs
│   ├── inputs      racing-v4/ · 14 visual references
│   ├── current     Opus 5.6 · Sonnet 5.6 · Fable 5.2 · GPT-6.2 Sol (V3.5)
│   │               Gemini 4 Neon (V3.5)
│   │               GPT-6.3 Astra Persistent · GPT-6.3 Astra MAX
│   └── history     superseded / open-weight / non-frontier · legacy V2.6 + earlier prompts
│
├── ORBITARIUM-BENCH (V3 default)       6 current references
│   ├── inputs      orbitarium-v3/ · 42 visual references · earlier: frontier-v2.md
│   ├── current     Opus 5.6 (V3) · Sonnet 5.6 (V3)
│   │               GPT-6.3 Astra MAX (V3) · GPT-6.3 Astra Persistent (V3)
│   │               Gemini 4 Argon · Fable 5.2
│   └── history     earlier and non-frontier runs
│
└── ARCHIVE CONVENTIONS (per benchmark)
    ├── RUNS.json   current / superseded / historical index + live URLs
    ├── prompts/    original benchmark inputs
    ├── runs/       source snapshots or commit-pinned records
    └── provenance commits · SHA-256 manifests · prompt status
```

Browse [repository architecture](./docs/REPOSITORY-ARCHITECTURE.md) and the benchmark folders.

## Outdated / Archived Racing

| Model | Previous site | Source code | Tokens | Time |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.5 (V3.4)** | [Play racing](https://racing-opus-5.5.biel.dev.br/) | [Opus 5.5](./benchmarks/racing/runs/opus-5.5-v3.4/source/) | — | — |
| ✧ **Fable 5.2 (V3.4.1)** | [Play racing](https://racing-fable-5.2.biel.dev.br/) | [Fable 5.2 (V3.4.1)](./benchmarks/racing/runs/fable-5.2-v3.4.1/source/) | ~475.74M | ~11h |
| ✦ **GPT-6.2 Astra (V3.4.1)** | [Play racing](https://racing-gpt-6.2-astra.biel.dev.br/) | [GPT-6.2 Astra (V3.4.1)](./benchmarks/racing/runs/gpt-astra-6.2-v3.4.1/source/) | ~21%\* | ~5h |
| ✦ **GPT-6 Astra (V3.4)** | [Play racing](https://racing-gpt-6-astra.biel.dev.br/) | [GPT-6 Astra](./benchmarks/racing/runs/gpt-6-astra-v3.4/source/) | — | — |
| ☀️ **GPT-6.1 Sol (V3.4)** | [Play racing](https://racing-gpt-6.1-sol.biel.dev.br/) | [GPT-6.1 Sol](./benchmarks/racing/runs/gpt-6.1-sol-v3.4/source/) | — | — |
| ◈ **Gemini 4 Argon (V3.4)** | [Play racing](https://racing-gemini-4-argon.biel.dev.br/) | [Gemini 4 Argon](./benchmarks/racing/runs/gemini-4-argon-v3.4/source/) | — | — |
| ⬡ **Gemini 4 Hydrogen (V3.4)** | [Play racing](https://racing-gemini-4-hydrogen.biel.dev.br/) | [Gemini 4 Hydrogen](./benchmarks/racing/runs/gemini-4-hydrogen-v3.4/source/) | — | — |

\* GPT-6.2 Astra: ~21% of the Plus weekly quota.

## 🗂️ Open-weight leader

Open-weight model kept outside the current runs.

| Model | Category | Website | Source code |
| --- | --- | --- | --- |
| ◆ **Kimi K3.1 Pro** | Open-weight leader | [Play racing](https://racing-kimi-k3.1-pro.biel.dev.br/) | [Kimi K3.1 Pro](./benchmarks/racing/runs/kimi-k3.1-pro-v4/source/) |

## 🗂️ Non-frontier Racing

| Model | Category | Website | Source code |
| --- | --- | --- | --- |
| ◈ **Gemini 3.8 Flash** | Non-frontier | Deleted | [Code](./benchmarks/racing/runs/gemini-3.8-v3.4/source/) |
| ✧ **Sonnet 5.5** | Non-frontier | [Play racing](https://racing-sonnet-5.5.biel.dev.br/) | [Sonnet 5.5](./benchmarks/racing/runs/sonnet-5.5-v3.4/source/) |

## 🗂️ Other Orbitarium projects

Earlier runs and references outside the current arena.

| Model | Category | Website | Source / record |
| --- | --- | --- | --- |
| ☀️ **GPT-5.6 Sol V1** | Historical | Deleted | [Code](./benchmarks/solar-system/runs/gpt-5.6-sun-max/original/) |
| ☀️ **GPT-5.6 Sol V2** | Outdated | [Open](https://orbitarium-gpt-5.6-sol-v2.biel.dev.br) | [Code](./benchmarks/solar-system/runs/gpt-5.6-sun-max/rebuild/) |
| 🌙 **GPT-5.6 Luna** | Non-frontier | Deleted | [Record](./benchmarks/solar-system/RUN-PROVENANCE.md) |
| 𝕏 **Grok 4.6** | Outdated | [Open](https://grok-4-6-solar-system.vercel.app) | [Code](./benchmarks/solar-system/runs/grok-4.6/frontier-v2/) |
| ◈ **Gemini 3.8 Flash** | Non-frontier | Deleted | [Record](./benchmarks/solar-system/GEMINI-3.8-FLASH-PROVENANCE.md) |
| ✦ **GPT-6 Astra** | Outdated | [Open](https://orbitarium-gpt-6-astra.biel.dev.br) | [Code](./benchmarks/solar-system/runs/gpt-6-astra-max/frontier-v2/) |
| ◆ **Fable 5.1** | Outdated | [Open](https://fable-solar-system.vercel.app) | [Code](./benchmarks/solar-system/runs/fable/frontier-v2/) |
| ✦ **GPT-6.3 Astra MAX** | Outdated | [Open](https://orbitarium-gpt-6.3-astra-max.biel.dev.br/) | [Code](./benchmarks/solar-system/runs/gpt-6.3-astra-max/source/) |
| ✦ **GPT-6.3 Astra Persistent** | Outdated | [Open](https://orbitarium-gpt-63-astra-persistent.bielxdh.chatgpt.site/) | [Code](./benchmarks/solar-system/runs/gpt-6.3-astra-persistent/source/) |
| ☀️ **GPT-6.1 Sol** | Outdated | [Open](https://orbitarium-gpt-6.1-sol.biel.dev.br) | [Code](./benchmarks/solar-system/runs/gpt-6.1-sol/source/) |
| 𝕏 **Grok 4.7** | Non-frontier | [Open](https://orbitarium-grok-4.7.biel.dev.br) | [Code](./benchmarks/solar-system/runs/grok-4.7/source/) |

## What is Frontier Models?

**Frontier Models** is a benchmark archive for comparing frontier AI systems on complete, inspectable projects with verified prompts, source snapshots and provenance.

```text
PROMPT → MODEL RUN → PROJECT SNAPSHOT / PINNED SOURCE → EVIDENCE → PROVENANCE → INSPECTABLE PROJECTS
```

[Racing records](./benchmarks/racing/RUN-PROVENANCE.md) · [Orbitarium records](./benchmarks/solar-system/RUN-PROVENANCE.md) · [Archive policy](./docs/ARCHIVE-POLICY.md).

## Benchmark 002 — Racing-bench

[Racing V4.0 prompt](./benchmarks/racing/prompts/racing-v4/racing-v4.md) · [14 visual references](./benchmarks/racing/prompts/racing-v4/refs/) · [Games and source](./benchmarks/racing/README.md).

Previous prompts: [V3.3](./benchmarks/racing/prompts/racing-v3.3.md), [V3.2](./benchmarks/racing/prompts/racing-v3.2.md), [V3.1](./benchmarks/racing/prompts/racing-v3.1.md) and [V2.6](./benchmarks/racing/prompts/racing-v2.6.md).

## Benchmark 001 — Orbitarium-bench

Orbitarium-bench asks each model to build a complete interactive Solar System product from a dense product specification. It stresses product design, simulation and orbital logic, camera/navigation, time state, accessibility, performance, robustness, scientific honesty, learning tools and QA.

**Orbitarium V3** is the current edition: a cinematic Solar System to explore and, one button away, a physics sandbox with twenty tools and planets that collide as simulated matter.

[V3 prompt](./benchmarks/solar-system/prompts/orbitarium-v3/orbitarium-v3.md) · [42 visual references](./benchmarks/solar-system/prompts/orbitarium-v3/refs/) · [Projects and source](./benchmarks/solar-system/README.md).

Previous prompts: [Frontier V2](./benchmarks/solar-system/prompts/frontier-v2.md) and [the original](./benchmarks/solar-system/prompts/sun-original.md).

---

<div align="center">

### Frontier Models

**Input · output · evidence · comparison — in one place.**

<sub>Independent benchmark archive. Model names identify the systems used for individual runs.</sub>

</div>
