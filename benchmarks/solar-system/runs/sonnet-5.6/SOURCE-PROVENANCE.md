# Sonnet 5.6 (V3.0) — Orbitarium-bench source provenance

- Pinned Git commit: `22d3227623802f38db26fd5777ab0337915374d1`; tree: `2ed57ff81f98d3d793ee4ff31e647a6e17669bab`.
- Complete run folder: **343 files / 541,420,870 bytes** under [source/](./source/), including assets, static build, tools and verification evidence. [SOURCE-FILES.json](./SOURCE-FILES.json) records Git SHA-1 and SHA-256 for every file.
- `node_modules/` is the only folder left out. `package-lock.json` pins its contents.
- `verification/toolbox.webm` exceeds the 100 MB file limit and is stored in two parts, with [instructions to rebuild it](./source/verification/toolbox.webm.JOIN.md). The three added files replace the original in this snapshot.
- The run folder contains the supplied `orbitarium-v3.zip`. Its prompt matches the archived [Orbitarium V3 prompt](../../prompts/orbitarium-v3/orbitarium-v3.md) by SHA-256. The [operational addendum](../../EXECUTION-ADDENDUM.md) was supplied with it.
- The run's own [verification notes](./source/verification/NOTES.md) declare its simplifications and what does not work well. They were not independently reproduced.

Original files are preserved exactly; Frontiers metadata is stored outside the snapshot.
