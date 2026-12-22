# Opus 5.6 (V4.0) — Racing-bench source provenance

- Pinned Git commit: `e6bf873ac3a66aa3c5ffdbac4a09f2cb74b6c55a`; tree: `f13e212dba9a24bf6ce02327a211bc45f8632787`.
- Run folder: **828 files / 795,186,701 bytes** under [source/](./source/), including assets, static build, tools and verification evidence. [SOURCE-FILES.json](./SOURCE-FILES.json) records Git SHA-1 and SHA-256 for every file.
- Two folders are left out: `node_modules/`, pinned by `package-lock.json`, and `.asset-cache/`, 2.3 GB of raw downloads and intermediate files. The assets the game uses are included.
- `verification/volta.webm` exceeds the 100 MB file limit and is stored in two parts, with [instructions to rebuild it](./source/verification/volta.webm.JOIN.md). The three added files replace the original in this snapshot.
- The run folder contains the supplied `racing-v4.zip`. Its prompt matches the archived [Racing-bench V4.0 prompt](../../prompts/racing-v4/racing-v4.md) by SHA-256.
- The run's own [verification report](./source/verification/REPORT.md) declares its results and limitations. They were not independently reproduced.

Original files are preserved exactly; Frontiers metadata is stored outside the snapshot.
