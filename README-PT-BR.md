<div align="center">

<img src="./assets/frontier-models-hero-v7.svg" alt="Frontier Models — coleção de benchmarks independentes Racing e Orbitarium com 13 execuções em destaque (7 Racing e 6 Orbitarium)" width="100%" />

<br/>

[![Benchmark](https://img.shields.io/badge/benchmark-frontier%20models-7C3AED?style=flat)](./benchmarks)
[![Benchmarks](https://img.shields.io/badge/benchmarks-2-2563EB?style=flat)](./docs/REPOSITORY-ARCHITECTURE.md)
[![Execuções atuais](https://img.shields.io/badge/execu%C3%A7%C3%B5es%20atuais-13-DB2777?style=flat)](./benchmarks/racing/RUNS.json)

# Frontier Models

**Prompts exatos. Proveniência fixada. Snapshots completos dos projetos. Evidências explícitas.**

[![English](https://img.shields.io/badge/Idioma-English-2563EB?style=flat)](./README.md)

[Abrir Racing-bench](./benchmarks/racing/) · [Abrir Orbitarium-bench](./benchmarks/solar-system/) · [Metodologia](./docs/METHODOLOGY.md)

**Site:** [frontier-models-ui.vercel.app](https://frontier-models-ui.vercel.app) — veja todas as execuções atuais e compare as cenas do Racing lado a lado.

</div>

## ⚔️ Execuções atuais por benchmark

### Racing-bench V4.0 — versão atual, focada na corrida

V4.0 é o padrão; execuções anteriores indicam a versão.

| Modelo atual | Jogar | Código-fonte | Tokens | Tempo |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.6** | [Jogar](https://racing-opus-5.6.biel.dev.br/) | [Opus 5.6](./benchmarks/racing/runs/opus-5.6-v4/source/) | ~293,8 M | ~13h 41min (decorrido) |
| ✧ **Sonnet 5.6** | [Jogar](https://racing-sonnet-5.6.biel.dev.br/) | [Sonnet 5.6](./benchmarks/racing/runs/sonnet-5.6-v4/source/) | ~333,3 M | ~9h 15min (decorrido) |
| ✧ **Fable 5.2** | [Jogar](https://racing-fable-5.2-v4.biel.dev.br/) | [Fable 5.2](./benchmarks/racing/runs/fable-5.2-v4/source/) | ~58,32 M | 3h 42min (decorrido) |
| ☀️ **GPT-6.2 Sol (V3.5)** | [Jogar](https://racing-gpt-6.2-sol.biel.dev.br/) | [GPT-6.2 Sol (V3.5)](./benchmarks/racing/runs/gpt-6.2-sol-v3.5/source/) | 5,75%\* | 1h 22min |
| ◈ **Gemini 4 Neon (V3.5)** | [Jogar](https://racing-gemini-4-neon.biel.dev.br/) | [Gemini 4 Neon (V3.5)](./benchmarks/racing/runs/gemini-4-neon-v3.5/source/) | ~33,08 M | 3h 03min 19s |
| ✦ **GPT-6.3 Astra Persistent** | [Jogar](https://racing-gpt-6.3-astra-persistent.biel.dev.br/) | [GPT-6.3 Astra Persistent](./benchmarks/racing/runs/gpt-6.3-astra-persistent-v4/source/) | ~70,16 M | 8h 15min (decorrido) |
| ✦ **GPT-6.3 Astra MAX** | [Jogar](https://racing-gpt-6.3-astra-max.biel.dev.br/) | [GPT-6.3 Astra MAX](./benchmarks/racing/runs/gpt-6.3-astra-max-v4/source/) | ~12,77 M | 43min 39s (decorrido) |

*As métricas aparecem apenas quando registradas; totais de tokens incluem cache quando indicado. — = não registrado. [Métricas e limitações](./benchmarks/racing/EXECUTION-METRICS.md).*

\* GPT-6.2 Sol: 5,75% da cota semanal, confirmado pelo mantenedor; contagem de tokens e plano não informados. Sol: duração informada; Neon: tempo total conferido pelo transcript, não tempo ativo isolado.

**Entradas V3.5:** [Prompt](./benchmarks/racing/prompts/racing-v3.5/racing-v3.5.md) · [14 referências](./benchmarks/racing/prompts/racing-v3.5/refs/).

**Entradas V4.0:** [Prompt](./benchmarks/racing/prompts/racing-v4/racing-v4.md) · [14 referências](./benchmarks/racing/prompts/racing-v4/refs/).

**Entradas V3.4:** [Prompt](./benchmarks/racing/prompts/racing-v3.4/racing-v3.4.md) · [14 imagens](./benchmarks/racing/prompts/racing-v3.4/refs/) · [Anexo operacional](./benchmarks/racing/EXECUTION-ADDENDUM.md).

**Arquivo Racing V2.6:** [Execuções históricas e código](./benchmarks/racing/README-PT-BR.md).

### Orbitarium-bench — referências atuais

Execuções marcadas com V3 usam o prompt atual; as outras são anteriores a ele.

| Modelo | Projeto ao vivo | Código-fonte | Tokens | Tempo | Custo estimado |
| --- | --- | --- | ---: | ---: | ---: |
| ♬ **Opus 5.6 (V3)** | [Abrir Opus 5.6](https://orbitarium-opus-5.6.biel.dev.br/) | [Código: Opus 5.6](./benchmarks/solar-system/runs/opus-5.6/source/) | ~330,5 M | 11h 11min (decorrido) | US$ 137,58 |
| ✧ **Sonnet 5.6 (V3)** | [Abrir Sonnet 5.6](https://orbitarium-sonnet-5.6.biel.dev.br/) | [Código: Sonnet 5.6](./benchmarks/solar-system/runs/sonnet-5.6/source/) | ~452,2 M | 10h 48min (decorrido) | US$ 123,69 |
| ✦ **GPT-6.3 Astra MAX (V3)** | [Abrir GPT-6.3 Astra MAX](https://orbitarium-gpt-astra-6.3-v3.biel.dev.br/) | [Código: GPT-6.3 Astra MAX](./benchmarks/solar-system/runs/gpt-6.3-astra-max-v3/source/) | ~78,23 M | 1h 30min 11s (efetivo) | — |
| ✦ **GPT-6.3 Astra Persistent (V3)** | [Abrir GPT-6.3 Astra Persistent](https://orbitarium-astra-6.3-persistent.biel.dev.br/) | [Código: GPT-6.3 Astra Persistent](./benchmarks/solar-system/runs/gpt-6.3-astra-persistent-v3/source/) | ~95,53 M | 2h 02min 28s (efetivo) | — |
| ◈ **Gemini 4 Argon** | [Abrir Gemini 4 Argon](https://orbitarium-gemini-4-argon.biel.dev.br) | [Código: Gemini 4 Argon](./benchmarks/solar-system/runs/gemini-4-argon/source/) | — | — | — |
| ◆ **Fable 5.2** | [Abrir Fable 5.2](https://orbitarium-fable-5.2.biel.dev.br/) | [Código: Fable 5.2](./benchmarks/solar-system/runs/fable-5.2/source/) | ~91,74 M | 7h 10min (sessão) | US$ 134,32 |

**Entradas V3:** [Prompt](./benchmarks/solar-system/prompts/orbitarium-v3/orbitarium-v3.md) · [42 imagens de referência](./benchmarks/solar-system/prompts/orbitarium-v3/refs/).

**Entradas Frontier V2:** [Prompt](./benchmarks/solar-system/prompts/frontier-v2.md).

## Como se organiza

```text
FRONTIER MODELS                         2 benchmarks · 13 execuções atuais
│
├── RACING-BENCH (V4.0 padrão)                 7 execuções atuais
│   ├── entradas    racing-v4/ · 14 referências visuais
│   ├── atuais      Opus 5.6 · Sonnet 5.6 · Fable 5.2 · GPT-6.2 Sol (V3.5)
│   │               Gemini 4 Neon (V3.5)
│   │               GPT-6.3 Astra Persistent · GPT-6.3 Astra MAX
│   └── histórico   substituídos / pesos abertos / não frontier · legado V2.6 + prompts anteriores
│
├── ORBITARIUM-BENCH (V3 padrão)        6 referências atuais
│   ├── entradas    orbitarium-v3/ · 42 referências visuais · anterior: frontier-v2.md
│   ├── atuais      Opus 5.6 (V3) · Sonnet 5.6 (V3)
│   │               GPT-6.3 Astra MAX (V3) · GPT-6.3 Astra Persistent (V3)
│   │               Gemini 4 Argon · Fable 5.2
│   └── histórico   execuções antigas e não frontier
│
└── ORGANIZAÇÃO DO ACERVO (por benchmark)
    ├── RUNS.json   índice atual / substituído / histórico + links
    ├── prompts/    entradas originais
    ├── runs/       snapshots de código ou fontes fixadas
    └── proveniência commits · manifests SHA-256 · status dos prompts
```

Explore a [arquitetura do repositório](./docs/REPOSITORY-ARCHITECTURE.md) e as pastas dos benchmarks.

## Racing desatualizado / arquivado

| Modelo | Site anterior | Código-fonte | Tokens | Tempo |
| --- | --- | --- | ---: | ---: |
| ♬ **Opus 5.5 (V3.4)** | [Jogar](https://racing-opus-5.5.biel.dev.br/) | [Opus 5.5](./benchmarks/racing/runs/opus-5.5-v3.4/source/) | — | — |
| ✧ **Fable 5.2 (V3.4.1)** | [Jogar](https://racing-fable-5.2.biel.dev.br/) | [Fable 5.2 (V3.4.1)](./benchmarks/racing/runs/fable-5.2-v3.4.1/source/) | ~475,74 M | ~11 h |
| ✦ **GPT-6.2 Astra (V3.4.1)** | [Jogar](https://racing-gpt-6.2-astra.biel.dev.br/) | [GPT-6.2 Astra (V3.4.1)](./benchmarks/racing/runs/gpt-astra-6.2-v3.4.1/source/) | ~21%\* | 5 h 02 min\* |
| ✦ **GPT-6 Astra (V3.4)** | [Jogar](https://racing-gpt-6-astra.biel.dev.br/) | [GPT-6 Astra](./benchmarks/racing/runs/gpt-6-astra-v3.4/source/) | — | — |
| ☀️ **GPT-6.1 Sol (V3.4)** | [Jogar](https://racing-gpt-6.1-sol.biel.dev.br/) | [GPT-6.1 Sol](./benchmarks/racing/runs/gpt-6.1-sol-v3.4/source/) | — | — |
| ◈ **Gemini 4 Argon (V3.4)** | [Jogar](https://racing-gemini-4-argon.biel.dev.br/) | [Gemini 4 Argon](./benchmarks/racing/runs/gemini-4-argon-v3.4/source/) | — | — |
| ⬡ **Gemini 4 Hydrogen (V3.4)** | [Jogar](https://racing-gemini-4-hydrogen.biel.dev.br/) | [Gemini 4 Hydrogen](./benchmarks/racing/runs/gemini-4-hydrogen-v3.4/source/) | — | — |

\* GPT-6.2 Astra: ~21% da cota semanal do Plus (informado pelo mantenedor; sem contagem de tokens). 5 h 02 min = intervalo decorrido observado, não tempo ativo comprovado. Relatório: 21,55% da cota semanal do chat, com 98% de participação atribuída ao Astra; valor aproximado.

## 🗂️ Líder de pesos abertos

Modelo de pesos abertos, fora das execuções atuais.

| Modelo | Categoria | Site | Código-fonte |
| --- | --- | --- | --- |
| ◆ **Kimi K3.1 Pro** | Líder de pesos abertos | [Jogar](https://racing-kimi-k3.1-pro.biel.dev.br/) | [Kimi K3.1 Pro](./benchmarks/racing/runs/kimi-k3.1-pro-v4/source/) |

## 🗂️ Racing não frontier

| Modelo | Categoria | Site | Código-fonte |
| --- | --- | --- | --- |
| ◈ **Gemini 3.8 Flash** | Não frontier | Deleted | [Código](./benchmarks/racing/runs/gemini-3.8-v3.4/source/) |
| ✧ **Sonnet 5.5** | Não frontier | [Jogar](https://racing-sonnet-5.5.biel.dev.br/) | [Sonnet 5.5](./benchmarks/racing/runs/sonnet-5.5-v3.4/source/) |

## 🗂️ Outros projetos do Orbitarium

Execuções anteriores e referências fora da arena atual.

| Modelo | Categoria | Site | Código / registro |
| --- | --- | --- | --- |
| ☀️ **GPT-5.6 Sol V1** | Histórico | Deleted | [Código](./benchmarks/solar-system/runs/gpt-5.6-sun-max/original/) |
| ☀️ **GPT-5.6 Sol V2** | Desatualizado | [Abrir](https://orbitarium-gpt-5.6-sol-v2.biel.dev.br) | [Código](./benchmarks/solar-system/runs/gpt-5.6-sun-max/rebuild/) |
| 🌙 **GPT-5.6 Luna** | Não frontier | Deleted | [Registro](./benchmarks/solar-system/RUN-PROVENANCE.md) |
| 𝕏 **Grok 4.6** | Desatualizado | [Abrir](https://grok-4-6-solar-system.vercel.app) | [Código](./benchmarks/solar-system/runs/grok-4.6/frontier-v2/) |
| ◈ **Gemini 3.8 Flash** | Não frontier | Deleted | [Registro](./benchmarks/solar-system/GEMINI-3.8-FLASH-PROVENANCE.md) |
| ✦ **GPT-6 Astra** | Desatualizado | [Abrir](https://orbitarium-gpt-6-astra.biel.dev.br) | [Código](./benchmarks/solar-system/runs/gpt-6-astra-max/frontier-v2/) |
| ◆ **Fable 5.1** | Desatualizado | [Abrir](https://fable-solar-system.vercel.app) | [Código](./benchmarks/solar-system/runs/fable/frontier-v2/) |
| ✦ **GPT-6.3 Astra MAX** | Desatualizado | [Abrir](https://orbitarium-gpt-6.3-astra-max.biel.dev.br/) | [Código](./benchmarks/solar-system/runs/gpt-6.3-astra-max/source/) |
| ✦ **GPT-6.3 Astra Persistent** | Desatualizado | [Abrir](https://orbitarium-gpt-6.3-astra-persistent.biel.dev.br/) | [Código](./benchmarks/solar-system/runs/gpt-6.3-astra-persistent/source/) |
| ☀️ **GPT-6.1 Sol** | Desatualizado | [Abrir](https://orbitarium-gpt-6.1-sol.biel.dev.br) | [Código](./benchmarks/solar-system/runs/gpt-6.1-sol/source/) |
| 𝕏 **Grok 4.7** | Não frontier | [Abrir](https://orbitarium-grok-4.7.biel.dev.br) | [Código](./benchmarks/solar-system/runs/grok-4.7/source/) |

## O que é Frontier Models?

**Frontier Models** é um arquivo de benchmarks para comparar sistemas de IA frontier em projetos completos e inspecionáveis, com prompts, código e proveniência verificáveis.

```text
PROMPT → EXECUÇÃO DO MODELO → SNAPSHOT / FONTE FIXADA → EVIDÊNCIAS → PROVENIÊNCIA → PROJETOS INSPECIONÁVEIS
```

[Registros Racing](./benchmarks/racing/RUN-PROVENANCE.md) · [Registros Orbitarium](./benchmarks/solar-system/RUN-PROVENANCE.md) · [Política do arquivo](./docs/ARCHIVE-POLICY.md).

## Benchmark 002 — Racing-bench

[Prompt Racing V4.0](./benchmarks/racing/prompts/racing-v4/racing-v4.md) · [14 referências visuais](./benchmarks/racing/prompts/racing-v4/refs/) · [Projetos e código](./benchmarks/racing/README-PT-BR.md).

Prompts anteriores: [V3.3](./benchmarks/racing/prompts/racing-v3.3.md), [V3.2](./benchmarks/racing/prompts/racing-v3.2.md), [V3.1](./benchmarks/racing/prompts/racing-v3.1.md) e [V2.6](./benchmarks/racing/prompts/racing-v2.6.md).

## Benchmark 001 — Orbitarium-bench

O Orbitarium-bench pede a cada modelo que construa um produto completo e interativo do Sistema Solar a partir de uma especificação extensa. Ele testa design de produto, simulação e lógica orbital, câmera/navegação, estado temporal, acessibilidade, desempenho, robustez, honestidade científica, ferramentas educacionais e QA.

O **Orbitarium V3** é a edição atual: um Sistema Solar cinematográfico para explorar e, a um botão de distância, um sandbox de física com vinte ferramentas e planetas que colidem como matéria simulada.

[Prompt V3](./benchmarks/solar-system/prompts/orbitarium-v3/orbitarium-v3.md) · [42 referências visuais](./benchmarks/solar-system/prompts/orbitarium-v3/refs/) · [Projetos e código](./benchmarks/solar-system/README-PT-BR.md).

Prompts anteriores: [Frontier V2](./benchmarks/solar-system/prompts/frontier-v2.md) e [o original](./benchmarks/solar-system/prompts/sun-original.md).

---

<div align="center">

### Frontier Models

**Entrada · resultado · evidência · comparação — tudo em um só lugar.**

<sub>Arquivo independente de benchmark. Os nomes dos modelos identificam os sistemas usados em cada execução.</sub>

</div>
