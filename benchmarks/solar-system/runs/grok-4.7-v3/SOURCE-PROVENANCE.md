# Grok 4.7 (V3.0) — Orbitarium-bench source provenance

- Pinned Git commit: `1d7a9a3c5f33abb34b53e4d1283c6a2821cf2bd2` in [bielxdh3/grok-orbitarium](https://github.com/bielxdh3/grok-orbitarium); tree: `9b2eea368c82e1c3928d8b438f846867e6e214c8`.
- Run folder: **587 files / 448,925,486 bytes** under [source/](./source/), including assets, static build, scripts, verification evidence and the working captures in `tmp-gpu/`. [SOURCE-FILES.json](./SOURCE-FILES.json) records Git SHA-1 and SHA-256 for every file.
- Left out: `node_modules/` (pinned by `package-lock.json`) and `tmp-gpu/vframes/` (temporary video frames). The only file added to the run folder is a `.gitattributes` with `* -text`.
- The run folder contains the supplied `orbitarium-v3.zip`. Its `orbitarium-v3.md` matches the archived [Orbitarium V3 prompt](../../prompts/orbitarium-v3/orbitarium-v3.md) by SHA-256.
- Model: `grok-4.7-xhigh`, in Grok Build desktop. The session log also holds follow-up messages asking the model to work until the task was fully complete. The log itself is not archived.
- The model's own verification material is under [source/verification/](./source/verification/). It was not independently reproduced.

Original files are preserved exactly; Frontiers metadata is stored outside the snapshot.
