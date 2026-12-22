# Orbitarium-bench — execution metrics

## English

**Quota normalization (earlier GPT-6.3 Astra MAX run only):** The maintainer reports that the earlier Astra MAX run used Business with twice the Plus quota capacity at the time (2×). Raw observations are preserved. Plus-equivalent percentages multiply observed deltas by two, not token counts or durations; they are estimates under the reported ratio, not independently verified Plus charges. Window resets prevent net consumption inference. Concurrent usage may affect observed deltas. No plan or capacity normalization was supplied for Astra Persistent; its raw quota readings are recorded separately without normalization.

### Fable 5.2 (MAX)

| Measurement | Owner-reported value |
| --- | ---: |
| Fable-only total tokens | 91,740,955 |
| Uncached input | 49,467 |
| Cache read | 86,660,711 |
| Cache creation | 3,526,537 |
| Input including cache | 90,236,715 |
| Output | 1,504,240 |
| Thinking (included in output) | 667,849 |
| Fable-only estimated cost (USD) | 134.32207020 |
| Complete session duration | 7h 10m 45.358s |
| Initial prompt to final response | 6h 50m 13.217s |
| API calls (session-wide) | 3h 53m 18.562s |
| Tools (session-wide) | 25m 35.268s |

Owner-supplied final cost-state and JSONL summary for Claude Code 2.1.346, session 61bb3f3c-915a-4e42-b40c-d1233ec8e639 (Solar System Observatory), principal model Fable 5.2, effort MAX. Haiku 5.5 usage and cost are excluded entirely from the Fable totals. Timing is session-wide: a reliable model-only duration is unavailable. The CLI cost is an internal estimate, not confirmation of a charge. Thinking is included in output and not counted twice. Session activity: nine automatic compactions, 13,654 lines added, 585 removed, hasUnknownModelCost false. No generation TPS inferred.

### GPT-6.3 Astra MAX

| Measurement | Owner-reported value |
| --- | ---: |
| Total tokens | 28,409,099 |
| Input including cache | 28,303,951 |
| Uncached input | 127,695 |
| Cache read | 28,176,256 |
| Cache write | 0 |
| Output | 105,148 |
| Reasoning (included in output) | 8,800 |
| Main execution duration | 58m 56.838s |
| Business five-hour quota readings | 32% → 64% (+32 pp) |
| Business weekly quota readings | 15% → 20% (+5 pp) |
| Plus-equivalent five-hour quota | ~64% |
| Plus-equivalent weekly quota | ~10% |

Owner-supplied Codex log summary, session Create solar system observatory, GPT-6.3 Astra MAX. The subsequent Luna XHigh publication task is excluded from the main consumption and duration. Cache and reasoning are included, not counted twice. Quota changes were observed during the Astra execution and may include concurrent sessions; they are not exact isolated charges. No monetary cost or generation TPS inferred.

### GPT-6.3 Astra Persistent

| Measurement | Owner-reported value |
| --- | ---: |
| Total tokens | 146,393,913 |
| Input including cache | 146,079,743 |
| Uncached input | 1,236,479 |
| Cache read | 144,843,264 |
| Cache write | 0 |
| Output | 314,170 |
| Model | gpt-6.3-astra |
| Effort | Persistent |
| Reasoning (included in output) | 51,893 |
| First execution | 1h 54m 54.299s |
| Second execution | 55m 25.039s |
| Total effective execution duration | 2h 50m 19.338s |
| Five-hour quota (first execution) | 64% → 100% (+36 pp) |
| Five-hour quota (second execution) | 0% → 89% (+89 pp) |
| Weekly quota (first execution) | 20% → 39% (+19 pp) |
| Weekly quota (second execution) | 39% → 53% (+14 pp) |
| Estimated cost | Not provided |

Owner-supplied final Astra-only summary. Input including cache equals uncached input plus cache read; total equals input including cache plus output. Reasoning is included in output and is not counted twice. Effective duration is the sum of the two executions. Quota readings are raw owner-reported observations; no plan or capacity normalization was supplied. No monetary cost or generation TPS is inferred.

### Sonnet 5.6 (V3.0)

| Measurement | Reported value |
| --- | ---: |
| Elapsed time (first prompt to delivery) | 10h 48m |
| API time (session) | 6h 00m |
| Uncached input | ~244.1K |
| Cache write | ~11.4M |
| Cache read | ~437.2M |
| Output | ~3.4M |
| **Total tokens including cache** | **~452.2M** |
| Estimated cost (USD) | 123.69 |

Source: owner-provided Claude Code usage report, with rounded token figures. Elapsed time matches the local session log, December 21–22, 2026 (UTC−4), and includes waiting; it is not active time. The report warns that earlier messages may be left out. The cost is an estimate, not a charge.

### Opus 5.6 (V3.0)

| Measurement | Reported value |
| --- | ---: |
| Elapsed time (first prompt to delivery) | 11h 11m |
| API time (session) | 4h 09m |
| Uncached input | ~30.7K |
| Cache write | ~4.4M |
| Cache read | ~324.2M |
| Output | ~1.9M |
| **Total tokens including cache** | **~330.5M** |
| Estimated cost (USD) | 137.58 |

Source: owner-provided Claude Code usage report, with rounded token figures; Haiku 5.5 helper usage (about 3K tokens) is excluded from the tokens but included in the cost. Elapsed time matches the local session log, December 21–22, 2026 (UTC−4), and includes waiting; it is not active time. The report warns that earlier messages may be left out. The cost is an estimate, not a charge.

### GPT-6.3 Astra MAX (V3.0)

| Measurement | Logged value |
| --- | ---: |
| **Total tokens including cache** | **78,229,275** |
| Input including cache | 78,061,649 |
| Uncached input | 735,211 |
| Cache read | 77,326,438 |
| Cache write | 0 |
| Output | 167,626 |
| Reasoning (included in output) | 39,464 |
| First turn | 52m 58.880s |
| Second turn | 34m 49.354s |
| Third turn | 2m 23.068s |
| Total effective duration | 1h 30m 11.302s |
| First prompt to delivery | 1h 34m 58.461s |
| Five-hour quota (first and second turns) | 2% → 100% |
| Five-hour quota (third turn) | 0% → 11% |
| Weekly quota (first and second turns) | 51% → 67% |
| Weekly quota (third turn) | 51% → 52% |
| Estimated cost | Not reported |

Source: local Codex session log, December 22, 2026 (UTC−4), Business plan, effort MAX. Reasoning is included in output and is not counted twice. An interrupted 13-second start and a later readiness question (about 1.5M tokens) are excluded. The third turn used a separate quota. Quota readings are raw and may include concurrent sessions. Codex reports no cost, and none is inferred.

### GPT-6.3 Astra Persistent (V3.0)

| Measurement | Logged value |
| --- | ---: |
| **Total tokens including cache** | **73,321,613** |
| Input including cache | 73,109,786 |
| Uncached input | 658,473 |
| Cache read | 72,451,313 |
| Cache write | 0 |
| Output | 211,827 |
| Reasoning (included in output) | 57,887 |
| First turn | 1h 24m 51.994s |
| Second turn | 26m 56.654s |
| Total effective duration | 1h 51m 48.648s |
| First prompt to delivery | 2h 01m 06.287s |
| Five-hour quota (first turn, Business) | 14% → 100% |
| Five-hour quota (second turn, Plus) | 6% → 79% |
| Weekly quota (first turn, Business) | 53% → 66% |
| Weekly quota (second turn, Plus) | 30% → 41% |
| Estimated cost | Not reported |

Source: local Codex session log, December 22, 2026 (UTC−4), effort Persistent. Reasoning is included in output and is not counted twice. The first turn ran on a Business plan and the second on a Plus plan, so their quota percentages cannot be added. Quota readings are raw and may include concurrent sessions. Codex reports no cost, and none is inferred.

## Português

**Normalização de cotas (somente a execução anterior do GPT-6.3 Astra MAX):** O mantenedor informa que a execução anterior do Astra MAX utilizou Business com o dobro da capacidade de cota do Plus na ocasião (2×). As leituras brutas são preservadas. Os percentuais equivalentes ao Plus multiplicam as variações observadas por dois, não tokens ou duração; são estimativas sob a razão informada, não cobranças Plus verificadas. Reinícios de janela impedem inferir consumo líquido. Sessões simultâneas podem influenciar as variações observadas. Nenhum plano ou fator de capacidade foi informado para o Astra Persistent; suas leituras brutas de cota são registradas separadamente, sem normalização.

### Fable 5.2 (MAX)

| Medida | Valor informado pelo mantenedor |
| --- | ---: |
| Total de tokens somente do Fable | 91.740.955 |
| Entrada sem cache | 49.467 |
| Leitura de cache | 86.660.711 |
| Criação de cache | 3.526.537 |
| Entrada incluindo cache | 90.236.715 |
| Saída | 1.504.240 |
| Thinking (incluído na saída) | 667.849 |
| Custo estimado somente do Fable (USD) | 134,32207020 |
| Duração da sessão completa | 7h 10min 45,358s |
| Prompt inicial até última resposta | 6h 50min 13,217s |
| Chamadas de API (sessão) | 3h 53min 18,562s |
| Ferramentas (sessão) | 25min 35,268s |

Resumo do cost-state final e JSONL do Claude Code 2.1.346 fornecido pelo mantenedor, sessão 61bb3f3c-915a-4e42-b40c-d1233ec8e639 (Solar System Observatory), modelo principal Fable 5.2, esforço MAX. Consumo e custo do Haiku 5.5 excluídos integralmente dos totais do Fable. A duração é da sessão completa: não há duração confiável por modelo. O custo calculado pelo CLI é estimativa interna, não confirmação de cobrança. Thinking já está incluído na saída, sem dupla contagem. Atividade da sessão: nove compactações automáticas, 13.654 linhas adicionadas, 585 removidas, hasUnknownModelCost false. Não se infere TPS de geração.

### GPT-6.3 Astra MAX

| Medida | Valor informado pelo mantenedor |
| --- | ---: |
| Total de tokens | 28.409.099 |
| Entrada incluindo cache | 28.303.951 |
| Entrada sem cache | 127.695 |
| Leitura de cache | 28.176.256 |
| Gravação de cache | 0 |
| Saída | 105.148 |
| Reasoning (incluído na saída) | 8.800 |
| Duração da execução principal | 58min 56,838s |
| Leituras da cota Business de cinco horas | 32% → 64% (+32 p.p.) |
| Leituras da cota Business semanal | 15% → 20% (+5 p.p.) |
| Cota equivalente Plus de cinco horas | ~64% |
| Cota equivalente Plus semanal | ~10% |

Resumo dos logs do Codex fornecido pelo mantenedor, sessão Create solar system observatory, GPT-6.3 Astra MAX. A publicação posterior pelo Luna XHigh foi excluída do consumo e da duração principais. Cache e reasoning não são somados novamente. As variações de cota foram observadas durante a execução do Astra e podem incluir sessões simultâneas; não representam cobrança isolada exata. Não se infere custo monetário nem TPS de geração.

### GPT-6.3 Astra Persistent

| Medida | Valor informado pelo mantenedor |
| --- | ---: |
| Total de tokens | 146.393.913 |
| Entrada incluindo cache | 146.079.743 |
| Entrada sem cache | 1.236.479 |
| Leitura de cache | 144.843.264 |
| Gravação de cache | 0 |
| Saída | 314.170 |
| Modelo | gpt-6.3-astra |
| Esforço | Persistent |
| Reasoning (incluído na saída) | 51.893 |
| Primeira execução | 1h 54min 54,299s |
| Segunda execução | 55min 25,039s |
| Duração efetiva total da execução | 2h 50min 19,338s |
| Cota de cinco horas (primeira execução) | 64% → 100% (+36 p.p.) |
| Cota de cinco horas (segunda execução) | 0% → 89% (+89 p.p.) |
| Cota semanal (primeira execução) | 20% → 39% (+19 p.p.) |
| Cota semanal (segunda execução) | 39% → 53% (+14 p.p.) |
| Custo estimado | Não informado |

Resumo final somente do Astra fornecido pelo mantenedor. A entrada incluindo cache corresponde à entrada sem cache somada à leitura do cache; o total corresponde à entrada incluindo cache somada à saída. O reasoning já está incluído na saída, sem dupla contagem. A duração efetiva é a soma das duas execuções. As cotas são leituras brutas informadas pelo mantenedor; nenhum plano ou fator de capacidade foi informado, portanto não há normalização. Não se infere custo monetário nem TPS de geração.

### Sonnet 5.6 (V3.0)

| Medida | Valor informado |
| --- | ---: |
| Tempo decorrido (primeiro prompt até a entrega) | 10h 48min |
| Tempo de API (sessão) | 6h 00min |
| Entrada sem cache | ~244,1 mil |
| Gravação de cache | ~11,4 M |
| Leitura de cache | ~437,2 M |
| Saída | ~3,4 M |
| **Total de tokens incluindo cache** | **~452,2 M** |
| Custo estimado (US$) | 123,69 |

Fonte: relatório de uso do Claude Code fornecido pelo mantenedor, com tokens arredondados. O tempo decorrido confere com o registro local da sessão, 21–22/12/2026 (UTC−4), e inclui esperas; não é tempo ativo. O relatório avisa que mensagens antigas podem ficar de fora. O custo é uma estimativa, não uma cobrança.

### Opus 5.6 (V3.0)

| Medida | Valor informado |
| --- | ---: |
| Tempo decorrido (primeiro prompt até a entrega) | 11h 11min |
| Tempo de API (sessão) | 4h 09min |
| Entrada sem cache | ~30,7 mil |
| Gravação de cache | ~4,4 M |
| Leitura de cache | ~324,2 M |
| Saída | ~1,9 M |
| **Total de tokens incluindo cache** | **~330,5 M** |
| Custo estimado (US$) | 137,58 |

Fonte: relatório de uso do Claude Code fornecido pelo mantenedor, com tokens arredondados; o uso auxiliar do Haiku 5.5 (cerca de 3 mil tokens) fica fora dos tokens, mas está incluído no custo. O tempo decorrido confere com o registro local da sessão, 21–22/12/2026 (UTC−4), e inclui esperas; não é tempo ativo. O relatório avisa que mensagens antigas podem ficar de fora. O custo é uma estimativa, não uma cobrança.

### GPT-6.3 Astra MAX (V3.0)

| Medida | Valor registrado |
| --- | ---: |
| **Total de tokens incluindo cache** | **78.229.275** |
| Entrada incluindo cache | 78.061.649 |
| Entrada sem cache | 735.211 |
| Leitura de cache | 77.326.438 |
| Gravação de cache | 0 |
| Saída | 167.626 |
| Reasoning (incluído na saída) | 39.464 |
| Primeira rodada | 52min 58,880s |
| Segunda rodada | 34min 49,354s |
| Terceira rodada | 2min 23,068s |
| Duração efetiva total | 1h 30min 11,302s |
| Primeiro prompt até a entrega | 1h 34min 58,461s |
| Cota de cinco horas (primeira e segunda rodadas) | 2% → 100% |
| Cota de cinco horas (terceira rodada) | 0% → 11% |
| Cota semanal (primeira e segunda rodadas) | 51% → 67% |
| Cota semanal (terceira rodada) | 51% → 52% |
| Custo estimado | Não informado |

Fonte: registro local da sessão do Codex, 22/12/2026 (UTC−4), plano Business, esforço MAX. O reasoning já está incluído na saída, sem dupla contagem. Ficam de fora um início interrompido de 13 segundos e uma pergunta posterior sobre a entrega (cerca de 1,5 M de tokens). A terceira rodada usou uma cota separada. As leituras de cota são brutas e podem incluir sessões simultâneas. O Codex não informa custo, e nenhum valor é inferido.

### GPT-6.3 Astra Persistent (V3.0)

| Medida | Valor registrado |
| --- | ---: |
| **Total de tokens incluindo cache** | **73.321.613** |
| Entrada incluindo cache | 73.109.786 |
| Entrada sem cache | 658.473 |
| Leitura de cache | 72.451.313 |
| Gravação de cache | 0 |
| Saída | 211.827 |
| Reasoning (incluído na saída) | 57.887 |
| Primeira rodada | 1h 24min 51,994s |
| Segunda rodada | 26min 56,654s |
| Duração efetiva total | 1h 51min 48,648s |
| Primeiro prompt até a entrega | 2h 01min 06,287s |
| Cota de cinco horas (primeira rodada, Business) | 14% → 100% |
| Cota de cinco horas (segunda rodada, Plus) | 6% → 79% |
| Cota semanal (primeira rodada, Business) | 53% → 66% |
| Cota semanal (segunda rodada, Plus) | 30% → 41% |
| Custo estimado | Não informado |

Fonte: registro local da sessão do Codex, 22/12/2026 (UTC−4), esforço Persistent. O reasoning já está incluído na saída, sem dupla contagem. A primeira rodada usou um plano Business e a segunda um plano Plus, então os percentuais de cota não podem ser somados. As leituras são brutas e podem incluir sessões simultâneas. O Codex não informa custo, e nenhum valor é inferido.
