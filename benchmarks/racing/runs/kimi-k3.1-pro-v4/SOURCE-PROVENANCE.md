# Kimi K3.1 Pro (V4.0) — Racing-bench source provenance

- Pinned Git commit: `9bf6c93c9ad6bd1b3819dc408ffcba5b43674561`; tree: `0d707e213d401f307f3c1bae15bd68a61ed1e123`.
- Complete Git-tracked snapshot: **502 files / 326,703,131 bytes** under [source/](./source/), preserving the exact Git tree. [SOURCE-FILES.json](./SOURCE-FILES.json) records Git SHA-1 and SHA-256 for every blob.
- The original repository URL is intentionally not recorded. Use only the archived source in this Frontiers Models repository.
- `verification/audio-volta.wav` is preserved as its Git LFS pointer; the pointer records the original 265,713,196-byte object and SHA-256 `7984704aeb1049b2e35c930e0fa54ac8d794323e274a13cf3f2ccbe4c0a31731`.
- The source snapshot contains the Racing-bench V4.0 prompt and all 14 visual references. The archived benchmark input is also indexed under [prompts/racing-v4/](../../prompts/racing-v4/).
- Owner-provided gameplay URL: [https://racing-kimi-k3.1-pro.biel.dev.br/](https://racing-kimi-k3.1-pro.biel.dev.br/).
- The archived V4.0 prompt differs from V3.5 only in the version labels; all 14 reference images have the same Git tree. This does not establish that the execution conditions were equivalent.

## Execution conditions and integrity (owner-reported)

**Compromised run (not fully compliant with the benchmark).** The run took place over several days using the OpenCode harness and NVIDIA's free API, with low generation throughput (TPS) and recurring unexplained API errors. Images consumed substantial context, so the maintainer limited input to three images at a time and redirected the model to other tasks before returning to work that required more images.

For much of the run, context usage was reportedly around 120–190K tokens, with repeated truncation. Recovery required switching models, compacting the context, and returning to Kimi. DeepSeek was used for a compaction step but did not accept images, limiting the quality of that compaction and continuity of visual context.

The maintainer also reports a benchmark rule violation: Kimi read skills outside the supplied benchmark inputs, believed to be Superpowers only, although the exact scope is uncertain. Because the run had already taken several days, the maintainer chose to retain it rather than restart. This is an unhealthy, not fully compliant execution and should not be treated as a clean, isolated run. The owner-provided usage and speed reports are recorded in [execution metrics](../../EXECUTION-METRICS.md#kimi-k31-pro-v40). They do not establish the total active duration; the observations have not been independently audited.

## Condições de execução e integridade (relato do mantenedor)

**Run insalubre, sem integridade plena.** A execução ocorreu ao longo de vários dias no harness OpenCode, usando a API gratuita da NVIDIA, com TPS baixo e erros recorrentes de causa não identificada. Como imagens consumiam muito contexto, foi necessário limitar a entrada a três imagens por vez, direcionar o modelo a outras tarefas e retornar depois às atividades que precisavam de mais imagens.

Boa parte da execução permaneceu na faixa de 120–190 mil tokens de contexto, com truncamentos recorrentes. Para recuperar a sessão, foi necessário trocar de modelo, compactar o contexto e voltar ao Kimi. Em uma dessas compactações, foi usado DeepSeek, que não aceitava imagens, prejudicando a compactação e a continuidade do contexto visual.

O mantenedor também relata uma violação das regras do benchmark: o Kimi leu skills externas ao pacote fornecido, possivelmente apenas a Superpowers, sem confirmação do escopo exato. Como a execução já havia levado vários dias, optou-se por preservá-la em vez de reiniciá-la. A run não deve ser tratada como uma execução limpa, isolada e 100% íntegra. Os relatórios de consumo e velocidade fornecidos pelo mantenedor estão registrados nas [métricas de execução](../../EXECUTION-METRICS.md#kimi-k31-pro-v40-1). Eles não determinam o tempo ativo total; o relato não foi auditado de forma independente.

Original tracked source files are preserved exactly; Frontiers metadata is stored outside the snapshot.
