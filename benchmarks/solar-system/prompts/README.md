# Orbitarium-bench prompt archive

Prompts are immutable benchmark inputs. A run is only fully auditable when the exact prompt used for that run is preserved verbatim and its provenance is explicit.

| Prompt | Used by | Status |
| --- | --- | --- |
| **[`orbitarium-v3.md`](./orbitarium-v3/orbitarium-v3.md)** + [42 reference images](./orbitarium-v3/refs/) | Opus 5.6; Sonnet 5.6; GPT-6.3 Astra MAX (V3); GPT-6.3 Astra Persistent (V3) | ✅ Frozen + integrity verified |
| [`sun-original.md`](./sun-original.md) | GPT-5.6 Sol V1 historical baseline | ✅ Archived verbatim |
| [`frontier-v2.md`](./frontier-v2.md) | GPT-5.6 Sol V2; GPT-6 Astra; Grok 4.6; Fable 5.1 | ✅ Archived verbatim + integrity verified |

## Orbitarium V3 integrity record

V3 is a new prompt, not a revision of Frontier V2. It asks for a cinematic observation mode and a physics sandbox with twenty tools. Runs built from the two prompts are not directly comparable.

| Property | Verified value |
| --- | --- |
| Repository path | `benchmarks/solar-system/prompts/orbitarium-v3/orbitarium-v3.md` |
| SHA-256 | `4a204719e1b9ea4c6b621a0ea62fabe08d0c1a60c368fd3ee6b972eebe63bb81` |
| Size | `47,821 bytes` |
| Lines | `549` |
| First heading | `Orbitarium-bench V3.0 — Living Observatory & Physics Sandbox` |
| Reference images | 42: 6 in `inspiration/`, 34 in `open/`, 2 in `ui/` |
| Image credits | [`refs/CREDITS.md`](./orbitarium-v3/refs/CREDITS.md) |
| Operational addendum | [`EXECUTION-ADDENDUM.md`](../EXECUTION-ADDENDUM.md), 703 bytes, SHA-256 `db3b5cd1aa072d9ccfada53b3ec6273f1eafa0e88e6b2170e029c818c78f89ca` |
| Current consumers | Opus 5.6 + Sonnet 5.6 + GPT-6.3 Astra MAX (V3) + GPT-6.3 Astra Persistent (V3) |

**For a V3 run, provide exactly this:** the prompt and its complete `refs/` folder, in an empty project folder, plus the three-paragraph [operational addendum](../EXECUTION-ADDENDUM.md). Supply no other context. Images in `inspiration/` are look-only and must not appear in a submission. The package is stored without line-ending conversion, so its checksum holds on every platform. Any later change is a new version.

## Frontier V2 integrity record

The shared Frontier V2 prompt was supplied as `solar-system-master-prompt.md` and archived without summarization, normalization, rewriting or reconstruction.

| Property | Verified value |
| --- | --- |
| Repository path | `benchmarks/solar-system/prompts/frontier-v2.md` |
| SHA-256 | `7c2833a0486938c38671139807bd4a8c16371c3740175376ad02a6c0c3c06d65` |
| Size | `115,983 bytes` |
| Lines | `1,153` |
| First heading | `SOLAR SYSTEM OBSERVATORY — COMPLETE INTERACTIVE EXPERIENCE` |
| Current consumers | Sol V2 + Astra + Grok 4.6 + Fable 5.1 |
| Integrity check | byte-for-byte verification passed |

## Benchmark meaning

```text
                       EXACT SAME FRONTIER V2 PROMPT
               ↙                ↓               ↓               ↘
      SOL V2         ASTRA        GROK 4.6          FABLE 5.1
```

The older `sun-original.md` remains preserved separately for historical prompt-leverage analysis and is not part of the current arena.

**Naming note:** The correct model display name is **GPT-5.6 Sol** (V1 and V2), not the former English-language label. The original `sun-original.md` filename, historical `gpt-5.6-sun-max` archive paths/registry IDs and source-repository name are legacy identifiers retained to preserve archival provenance and exact source integrity; they are not current model names. Live links now follow the owner's canonical `orbitarium-gpt-5.6-sol` domains (including the exact `.sol.v1.` hostname). The astronomical Sun in imagery and source assets is unrelated to this correction.

## Integrity rule

Prompt text must never be reconstructed from memory, summarized, improved after the fact or inferred from a produced application. If an exact source cannot be recovered, the benchmark must say so rather than fabricate certainty.

Model display names omit provider-specific effort tiers; exact archived prompt and source paths are unchanged.

## Why prompts live outside run folders

The run folders contain model-produced artifacts. Prompt inputs live here so that:

- the same input can be linked to multiple runs without duplication drift;
- comparisons can distinguish prompt quality from model output quality;
- later reviewers can reproduce the experiment without inspecting unrelated source files;
- prompt revisions are explicit benchmark versions rather than hidden edits inside model code;
- integrity metadata can be checked independently of the projects that consumed the prompt.
