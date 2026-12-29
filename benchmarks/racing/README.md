# Racing-bench V4.0

**Benchmark 002 — current specification**

## Current prompt and model

The current package is the [V4.0 prompt](./prompts/racing-v4/racing-v4.md) with [14 references](./prompts/racing-v4/refs/). Previous prompts remain unchanged. Unmarked current models use V4.0.

| Current model | Play | Source | Tokens | Time |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.6** | [Play racing](https://racing-opus-5.6.biel.dev.br/) | [Opus 5.6](./runs/opus-5.6-v4/source/) | ~293.8M | ~13h 41m (elapsed) |
| ✧ **Sonnet 5.6** | [Play racing](https://racing-sonnet-5.6.biel.dev.br/) | [Sonnet 5.6](./runs/sonnet-5.6-v4/source/) | ~333.3M | ~9h 15m (elapsed) |
| ✧ **Fable 5.2** | [Jogar](https://racing-fable-5.2-v4.biel.dev.br/) | [Fable 5.2](./runs/fable-5.2-v4/source/) | ~58.32M | 3h 42m (elapsed) |
| ☀️ **GPT-6.2 Sol (V3.5)** | [Play racing](https://racing-gpt-6.2-sol.biel.dev.br/) | [GPT-6.2 Sol (V3.5)](./runs/gpt-6.2-sol-v3.5/source/) | 5.75%\* | 1h 22m |
| ◈ **Gemini 4 Neon (V3.5)** | [Play racing](https://racing-gemini-4-neon.biel.dev.br/) | [Gemini 4 Neon (V3.5)](./runs/gemini-4-neon-v3.5/source/) | ~33.08M | 3h 03m 19s |
| ✦ **GPT-6.3 Astra Persistent** | [Jogar](https://racing-gpt-6.3-astra-persistent.biel.dev.br/) | [GPT-6.3 Astra Persistent](./runs/gpt-6.3-astra-persistent-v4/source/) | ~70.16M | 8h 15m (elapsed) |
| ✦ **GPT-6.3 Astra MAX** | [Jogar](https://racing-gpt-6.3-astra-max.biel.dev.br/) | [GPT-6.3 Astra MAX](./runs/gpt-6.3-astra-max-v4/source/) | ~12.77M | 43m 39s (elapsed) |

*Metrics appear only when recorded; token totals include cache where stated. — = not recorded. [Metrics and limitations](./EXECUTION-METRICS.md).*

\* GPT-6.2 Sol: 5.75% of the weekly quota, as confirmed by the maintainer; token count and plan unspecified. Sol: reported duration; Neon: transcript-verified total execution time, not isolated active time.

[V4.0 prompt](./prompts/racing-v4/racing-v4.md) · [V3.4.1 candidate prompt](./prompts/racing-v3.4/racing-v3.4.1.md) · [V3.4 baseline prompt](./prompts/racing-v3.4/racing-v3.4.md) · [Operational addendum](./EXECUTION-ADDENDUM.md) · [Source code metrics](./SOURCE-METRICS.md) · [Run provenance](./RUN-PROVENANCE.md) · [Earlier prompts](./prompts/README.md).

## Outdated / Archived Racing

| Model | Previous site | Source code | Tokens | Time |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.5 (V3.4)** | [Play racing](https://racing-opus-5.5.biel.dev.br/) | [Opus 5.5](./runs/opus-5.5-v3.4/source/) | — | — |
| ✧ **Fable 5.2 (V3.4.1)** | [Play racing](https://racing-fable-5.2.biel.dev.br/) | [Fable 5.2 (V3.4.1)](./runs/fable-5.2-v3.4.1/source/) | ~475.74M | ~11h |
| ✦ **GPT-6.2 Astra (V3.4.1)** | [Play racing](https://racing-gpt-6.2-astra.biel.dev.br/) | [GPT-6.2 Astra (V3.4.1)](./runs/gpt-astra-6.2-v3.4.1/source/) | ~21%\* | 5h 02m\* |
| ✦ **GPT-6 Astra (V3.4)** | [Play racing](https://racing-gpt-6-astra.biel.dev.br/) | [GPT-6 Astra](./runs/gpt-6-astra-v3.4/source/) | — | — |
| ☀️ **GPT-6.1 Sol (V3.4)** | [Play racing](https://racing-gpt-6.1-sol.biel.dev.br/) | [GPT-6.1 Sol](./runs/gpt-6.1-sol-v3.4/source/) | — | — |
| ◈ **Gemini 4 Argon (V3.4)** | [Play racing](https://racing-gemini-4-argon.biel.dev.br/) | [Gemini 4 Argon](./runs/gemini-4-argon-v3.4/source/) | — | — |
| ⬡ **Gemini 4 Hydrogen (V3.4)** | [Play racing](https://racing-gemini-4-hydrogen.biel.dev.br/) | [Gemini 4 Hydrogen](./runs/gemini-4-hydrogen-v3.4/source/) | — | — |

\* GPT-6.2 Astra: ~21% of the Plus weekly quota (owner-reported; no token count). 5h 02m is the observed elapsed interval, not verified active time. Report: 21.55% of the weekly quota for the chat, with 98% model share attributed to Astra; approximate.

## Historical source archives — Racing V2.6

| Historical model | Archived source | Provenance | Git bundle |
| --- | --- | --- | --- |
| **GPT-6.1 Sol (V2.6)** | [Source](./runs/gpt-6.1-sol/source/) | [Provenance](./runs/gpt-6.1-sol/SOURCE-PROVENANCE.md) | [Bundle](./runs/gpt-6.1-sol/SOURCE-REPOSITORY.bundle) |
| **Gemini 3.8 Flash (V2.6)** | [Source](./runs/gemini-3.8-flash/source/) | [Provenance](./runs/gemini-3.8-flash/SOURCE-PROVENANCE.md) | [Bundle](./runs/gemini-3.8-flash/SOURCE-REPOSITORY.bundle) |
| **GPT-6 Astra (V2.6)** | [Source](./runs/gpt-6-astra/source/) | [Provenance](./runs/gpt-6-astra/SOURCE-PROVENANCE.md) | [Bundle](./runs/gpt-6-astra/SOURCE-REPOSITORY.bundle) |

For historical V2.6 reproduction, the [original prompt](./prompts/racing-v2.6.md) and [operational execution addendum](./EXECUTION-ADDENDUM.md) are required **BOTH** together. Prompts [V3.1](./prompts/racing-v3.1.md), [V3.2](./prompts/racing-v3.2.md) and [V3.3](./prompts/racing-v3.3.md) are preserved byte-for-byte.

## Open-weight leader

Open-weight model kept outside the current runs.

| Model | Category | Website | Source code |
| --- | --- | --- | --- |
| ◆ **Kimi K3.1 Pro** | Open-weight leader | [Play racing](https://racing-kimi-k3.1-pro.biel.dev.br/) | [Kimi K3.1 Pro](./runs/kimi-k3.1-pro-v4/source/) |

## Non-frontier Racing

| Model | Category | Website | Source code | Tokens | Time | TPS |
| --- | --- | --- | --- | ---: | ---: | ---: |
| ◈ **Gemini 3.8 Flash (V3.4)** | Non-frontier | Deleted | [Code](./runs/gemini-3.8-v3.4/source/) | — | — | — |
| ✧ **Sonnet 5.5 (V3.4)** | Non-frontier | [Play racing](https://racing-sonnet-5.5.biel.dev.br/) | [Sonnet 5.5](./runs/sonnet-5.5-v3.4/source/) | — | — | — |
| ✺ **Muse Ember 1.1** | Non-frontier | [Play racing](https://racing-muse-ember-1.1.biel.dev.br/) | [Muse Ember 1.1](./runs/muse-ember-1.1-v4/source/) | ~52.94M | 1h 24m 11s | 165.5 |
| ◈ **Gemini 4 Helium** | Non-frontier | [Play racing](https://racing-gemini-helium.biel.dev.br/) | [Gemini 4 Helium](./runs/gemini-4-helium-v4/source/) | ~20.29M | 2h 41m 52s | 313.8 |
