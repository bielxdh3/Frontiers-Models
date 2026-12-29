# Racing-bench V4.0

**Benchmark 002 — especificação atual**

## Prompt e execução atual

O pacote atual é o [prompt V4.0](./prompts/racing-v4/racing-v4.md), com [14 referências](./prompts/racing-v4/refs/). Os prompts anteriores permanecem intactos. Modelos atuais sem versão indicada usam V4.0.

| Modelo atual | Jogar | Código-fonte | Tokens | Tempo |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.6** | [Jogar](https://racing-opus-5.6.biel.dev.br/) | [Opus 5.6](./runs/opus-5.6-v4/source/) | ~293,8 M | ~13h 41min (decorrido) |
| ✧ **Sonnet 5.6** | [Jogar](https://racing-sonnet-5.6.biel.dev.br/) | [Sonnet 5.6](./runs/sonnet-5.6-v4/source/) | ~333,3 M | ~9h 15min (decorrido) |
| ✧ **Fable 5.2** | [Jogar](https://racing-fable-5.2-v4.biel.dev.br/) | [Fable 5.2](./runs/fable-5.2-v4/source/) | ~58,32 M | 3h 42min (decorrido) |
| ☀️ **GPT-6.2 Sol (V3.5)** | [Jogar](https://racing-gpt-6.2-sol.biel.dev.br/) | [GPT-6.2 Sol (V3.5)](./runs/gpt-6.2-sol-v3.5/source/) | 5,75%\* | 1h 22min |
| ◈ **Gemini 4 Neon (V3.5)** | [Jogar](https://racing-gemini-4-neon.biel.dev.br/) | [Gemini 4 Neon (V3.5)](./runs/gemini-4-neon-v3.5/source/) | ~33,08 M | 3h 03min 19s |
| ✦ **GPT-6.3 Astra Persistent** | [Jogar](https://racing-gpt-6.3-astra-persistent.biel.dev.br/) | [GPT-6.3 Astra Persistent](./runs/gpt-6.3-astra-persistent-v4/source/) | ~70,16 M | 8h 15min (decorrido) |
| ✦ **GPT-6.3 Astra MAX** | [Jogar](https://racing-gpt-6.3-astra-max.biel.dev.br/) | [GPT-6.3 Astra MAX](./runs/gpt-6.3-astra-max-v4/source/) | ~12,77 M | 43min 39s (decorrido) |

*As métricas aparecem apenas quando registradas; totais de tokens incluem cache quando indicado. — = não registrado. [Métricas e limitações](./EXECUTION-METRICS.md).*

\* GPT-6.2 Sol: 5,75% da cota semanal, confirmado pelo mantenedor; contagem de tokens e plano não informados. Sol: duração informada; Neon: tempo total conferido pelo transcript, não tempo ativo isolado.

[Prompt V4.0](./prompts/racing-v4/racing-v4.md) · [Prompt candidato V3.4.1](./prompts/racing-v3.4/racing-v3.4.1.md) · [Prompt-base V3.4](./prompts/racing-v3.4/racing-v3.4.md) · [Anexo operacional](./EXECUTION-ADDENDUM.md) · [Métricas de código](./SOURCE-METRICS.md) · [Registros e proveniência](./RUN-PROVENANCE.md) · [Prompts anteriores](./prompts/README.md).

## Racing desatualizado / arquivado

| Modelo | Site anterior | Código-fonte | Tokens | Tempo |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.5 (V3.4)** | [Jogar](https://racing-opus-5.5.biel.dev.br/) | [Opus 5.5](./runs/opus-5.5-v3.4/source/) | — | — |
| ✧ **Fable 5.2 (V3.4.1)** | [Jogar](https://racing-fable-5.2.biel.dev.br/) | [Fable 5.2 (V3.4.1)](./runs/fable-5.2-v3.4.1/source/) | ~475,74 M | ~11 h |
| ✦ **GPT-6.2 Astra (V3.4.1)** | [Jogar](https://racing-gpt-6.2-astra.biel.dev.br/) | [GPT-6.2 Astra (V3.4.1)](./runs/gpt-astra-6.2-v3.4.1/source/) | ~21%\* | 5 h 02 min\* |
| ✦ **GPT-6 Astra (V3.4)** | [Jogar](https://racing-gpt-6-astra.biel.dev.br/) | [GPT-6 Astra](./runs/gpt-6-astra-v3.4/source/) | — | — |
| ☀️ **GPT-6.1 Sol (V3.4)** | [Jogar](https://racing-gpt-6.1-sol.biel.dev.br/) | [GPT-6.1 Sol](./runs/gpt-6.1-sol-v3.4/source/) | — | — |
| ◈ **Gemini 4 Argon (V3.4)** | [Jogar](https://racing-gemini-4-argon.biel.dev.br/) | [Gemini 4 Argon](./runs/gemini-4-argon-v3.4/source/) | — | — |
| ⬡ **Gemini 4 Hydrogen (V3.4)** | [Jogar](https://racing-gemini-4-hydrogen.biel.dev.br/) | [Gemini 4 Hydrogen](./runs/gemini-4-hydrogen-v3.4/source/) | — | — |

\* GPT-6.2 Astra: ~21% da cota semanal do Plus (informado pelo mantenedor; sem contagem de tokens). 5 h 02 min = intervalo decorrido observado, não tempo ativo comprovado. Relatório: 21,55% da cota semanal do chat, com 98% de participação atribuída ao Astra; valor aproximado.

## Histórico arquivado — Racing V2.6

| Modelo histórico | Código arquivado | Proveniência | Histórico Git |
| --- | --- | --- | --- |
| **GPT-6.1 Sol (V2.6)** | [Código](./runs/gpt-6.1-sol/source/) | [Proveniência](./runs/gpt-6.1-sol/SOURCE-PROVENANCE.md) | [Bundle](./runs/gpt-6.1-sol/SOURCE-REPOSITORY.bundle) |
| **Gemini 3.8 Flash (V2.6)** | [Código](./runs/gemini-3.8-flash/source/) | [Proveniência](./runs/gemini-3.8-flash/SOURCE-PROVENANCE.md) | [Bundle](./runs/gemini-3.8-flash/SOURCE-REPOSITORY.bundle) |
| **GPT-6 Astra (V2.6)** | [Código](./runs/gpt-6-astra/source/) | [Proveniência](./runs/gpt-6-astra/SOURCE-PROVENANCE.md) | [Bundle](./runs/gpt-6-astra/SOURCE-REPOSITORY.bundle) |

Para reproduzir a V2.6, forneça **OS DOIS** documentos: o [prompt original](./prompts/racing-v2.6.md) e o [adendo operacional atemporal](./EXECUTION-ADDENDUM.md). Os prompts [V3.1](./prompts/racing-v3.1.md), [V3.2](./prompts/racing-v3.2.md) e [V3.3](./prompts/racing-v3.3.md) permanecem intactos.

## Líder de pesos abertos

Modelo de pesos abertos, fora das execuções atuais.

| Modelo | Categoria | Site | Código-fonte |
| --- | --- | --- | --- |
| ◆ **Kimi K3.1 Pro** | Líder de pesos abertos | [Jogar](https://racing-kimi-k3.1-pro.biel.dev.br/) | [Kimi K3.1 Pro](./runs/kimi-k3.1-pro-v4/source/) |

## Racing não frontier

| Modelo | Categoria | Site | Código-fonte | Tokens | Tempo | TPS |
| --- | --- | --- | --- | ---: | ---: | ---: |
| ◈ **Gemini 3.8 Flash (V3.4)** | Não frontier | Deleted | [Código](./runs/gemini-3.8-v3.4/source/) | — | — | — |
| ✧ **Sonnet 5.5 (V3.4)** | Não frontier | [Jogar](https://racing-sonnet-5.5.biel.dev.br/) | [Sonnet 5.5](./runs/sonnet-5.5-v3.4/source/) | — | — | — |
| ✺ **Muse Ember 1.1** | Não frontier | [Jogar](https://racing-muse-ember-1.1.biel.dev.br/) | [Muse Ember 1.1](./runs/muse-ember-1.1-v4/source/) | ~52,94M | 1h 24min 11s | 165,5 |
| ◈ **Gemini 4 Helium** | Não frontier | [Jogar](https://racing-gemini-helium.biel.dev.br/) | [Gemini 4 Helium](./runs/gemini-4-helium-v4/source/) | ~20,29M | 2h 41min 52s | 313,8 |
