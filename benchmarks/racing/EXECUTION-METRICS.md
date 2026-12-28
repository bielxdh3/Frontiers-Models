# Racing-bench — execution metrics / métricas de execução

## English

**Quota normalization (GPT-6.3 Astra):** The maintainer reports that these runs used Business with twice the Plus quota capacity at the time (2×). Raw observations are preserved. Plus-equivalent percentages multiply observed deltas by two, not token counts or durations; they are estimates under the reported ratio, not independently verified Plus charges. Window resets prevent net consumption inference. Concurrent usage may affect observed deltas.

Starting with **V3.4.1**, record token usage and execution time when evidence is available. These are descriptive resource measurements, not scores. Runs use different subscription plans and clients rather than a uniform metered API. Availability, precision, accounting and cache behavior can differ. Missing values are unknown, never zero. Do not infer API spend from subscription usage.

- Scope: target model's benchmark execution, from start to delivery. Exclude unrelated runs, post-delivery conversation, and usage attributed to other models from the target-model totals. If those components cannot be separated, report the limitation rather than claiming a precise total.
- Time: **active execution time is the primary displayed metric**. Estimate it from benchmark activity when necessary and report the method and uncertainty. Wall-clock duration, including idle periods, is supplementary context only. Do not substitute an API processing timer or an unrelated client session timer for active time.
- Tokens: report uncached input, output, cache writes and cache reads separately when exposed; total is their sum only when the counters are non-overlapping. Cache reads count repeated context reads, not newly generated text. If a client exposes only approximate or partial data, label it as such.
- Evidence: retain source, scope, units and confidence in the run registry. Do not treat different providers' totals as directly comparable without checking accounting definitions.

### Fable 5.2 (V3.4.1)

| Measurement | Reported value |
| --- | ---: |
| Start (UTC) | 2026-11-17 13:44 |
| Delivery (UTC) | 2026-11-18 05:17 |
| **Estimated active execution time** | **~11h (9.7–11.9h)** |
| Wall-clock time (supplementary) | 15h 33m (~15.5h) |
| Model calls | 817 |
| Uncached input tokens | 1,654 |
| Output tokens | 1,981,943 |
| Cache write tokens | 4,531,425 |
| Cache read tokens | 469,228,912 |
| **Total reported tokens** | **475,743,934** |

Source: owner-supplied summary of local Claude Code session usage records, scoped to November 17–18 through delivery. Active time is estimated from message gaps using different idle thresholds. The exact counters are transcribed from that summary, not independently audited against raw logs. Haiku 5.5 and Sonnet 5.5 usage and post-benchmark conversations are excluded; the scoped total already excludes them, so no second subtraction is performed. The separate rounded Claude Code usage report dated November 18 at 12:25 UTC has a different reporting scope, includes post-benchmark model usage, and does not reconcile to the scoped totals; it is not added to or subtracted from this record. Its API and wall timers and cost estimate are not benchmark-wide measurements. Earlier V3.4 runs have no execution metrics recorded here.

### GPT-6.2 Astra (V3.4.1)

| Measurement | Reported value |
| --- | ---: |
| Weekly Plus quota used | ~21% (rounded from owner-provided usage report) |
| Reliable token count | Unavailable |
| Active execution time | Unknown |
| Observed elapsed interval | 5h 02m (08:21 to 13:23, Cuiabá UTC-4, 2026-11-18) |
| Final verification | 2m 50s |

The elapsed interval is between the owner-reported creation of track.json and the final verification finish, not the entire run or an active-time estimate. Work may precede or follow these markers. The archived [run.json](./runs/gpt-astra-6.2-v3.4.1/source/verification/run.json) records final verification start 17:20:36.162 UTC and finish 17:23:26.360 UTC (170.198 seconds). The report shows 21.55% of the weekly limit for the chat and a 98% Astra model share (1% Terra and 1% Luna); ~21% is the owner-selected approximate Astra figure, not an independently metered model-specific quota. Quota percentage is a subscription-specific proxy, not a token count and not comparable directly with tokens or other plans.

### GPT-6.2 Sol (V3.5)

| Measurement | Value |
| --- | ---: |
| Weekly quota used | 5.75% |
| Execution duration | 1h 22m |
| Token count | Unavailable |

Exact values confirmed by the maintainer; subscription plan and timing method unspecified. No independent active-time or quota audit. Quota is not a token count.

### Gemini 4 Neon (V3.5)

| Measurement | Value |
| --- | ---: |
| Total execution time | 3h 03m 19s |
| Start / delivery (UTC, 2026-11-19) | 03:59:45Z / 07:03:04Z |
| Uncached input | 3,611,993 |
| Cache read | 29,075,830 |
| Output | 388,367 |
| Input + output | 4,000,360 |
| **Total tokens** | **33,076,190** |

Verified against the local Antigravity transcript.jsonl, inclusive steps 0-481 (482 records). The session totals include 139 model responses and one system checkpoint (389,898 input and 9,118 output tokens). Cache writes were not separately reported. The elapsed execution includes asset preparation, procedural modeling, rendering, physics, audio, iterative inspection and verification. It is not isolated model-active time.

### Kimi K3.1 Pro (V4.0)

| Measurement | Reported value |
| --- | ---: |
| Input tokens | 9,717,169 |
| Cache read tokens | 107,244,288 |
| Reasoning tokens | 423,828 |
| Output tokens | 360,352 |
| **Total accumulated tokens** | **117,745,637** |
| Cache share | 91.08% |
| Recorded responses | 887 |
| Responses valid for speed calculation | 852 |
| Excluded responses | 35 |
| Output tokens (speed subset) | 329,671 |
| Reasoning tokens (speed subset) | 406,534 |
| Generated tokens (speed subset) | 736,205 |
| Accumulated generation time | 13h 17m |
| **Accumulated request time, including initial wait** | **25h 14m** |
| Generation throughput | 15.39 TPS |
| Effective throughput (including initial wait) | 8.10 TPS |
| Median generation throughput | 19.36 TPS |

Source: owner-provided screenshots of the Racing V4 NVIDIA usage and speed reports. The speed calculation includes only Kimi responses, excludes other models and intervals between requests, and excludes 35 responses with invalid timing data. The speed subset is not an additional token total. The displayed API request time is neither total benchmark active time nor wall-clock duration across the several days. No independent raw-log audit was performed. See [execution integrity and conditions](./runs/kimi-k3.1-pro-v4/SOURCE-PROVENANCE.md).

### Fable 5.2 (V4.0)

| Measurement | Reported value |
| --- | ---: |
| Project elapsed time (first prompt to delivery) | 3h 42m 13.623s |
| Full session elapsed time | 4h 23m 51.418s |
| Sum of 6 turn_duration events | 1h 49m 48.845s |
| Uncached input | 518 |
| Cache creation | 1,209,598 |
| Cache read | 56,579,051 |
| Output | 534,644 |
| Thinking (included in output) | 166,644 |
| Input including cache | 57,789,167 |
| **Total tokens including cache** | **58,323,811** |
| Unique API response IDs | 255 |
| Assistant message records before deduplication | 548 |

Source: owner-provided Claude Code 2.1.346 JSONL summary, session cb6885bb-d823-4093-a15a-04846f0ac918, model claude-fable-5-2, December 11, 2026 (UTC−4). Automatic compactions occurred. The displayed time is project elapsed time, not active time; summed turn durations are distinct. Token totals are deduplicated session counters; the exact delivery cutoff and exclusion of other models have not been independently established. Thinking is not added twice. No TPS or monetary cost is inferred.

### GPT-6.3 Astra Persistent (V4.0)

| Measurement | Reported value |
| --- | ---: |
| Input total | 69,982,173 |
| Uncached input | 531,805 |
| Cache read | 69,450,368 |
| Cache write | 0 |
| Output | 181,075 |
| Reasoning (included in output) | 38,727 |
| Total tokens | 70,163,248 |
| Usage records | 324 |
| Elapsed first work to completion | 8h 15m 02.728s |
| Second work duration | 23m 14.655s |
| Business five-hour quota readings | 25% → 30% |
| Business weekly quota readings | 78% → 15% |
| Plus-equivalent five-hour quota | Unknown (window reset) |
| Plus-equivalent weekly quota | Unknown (window reset or changed readings) |

Codex CLI 0.177.1; model gpt-6.3-astra; persistent; context 828,400 tokens. Session 01a2683b-8a4e-7da1-873b-8c6d6fa01443 (Inspect racing-v4.zip), owner-supplied JSONL summary. Session created 23:11:02, first work 23:18:34, second work 07:10:22, last completion 07:33:36 (overnight, reported clock times). Elapsed includes gaps; total active time is unknown. Quota windows reset or readings changed; net consumption cannot be inferred. Cache and reasoning are included in input and output. No generation TPS or monetary cost inferred.

### GPT-6.3 Astra MAX (V4.0)

| Measurement | Reported value |
| --- | ---: |
| Total tokens | 12,770,657 |
| Input including cache | 12,694,999 |
| Cache read | 12,578,304 |
| Uncached input | 116,695 |
| Cache write | 0 |
| Output | 75,658 |
| Reasoning (included in output) | 7,510 |
| Usage records | 117 |
| Session elapsed time | 43m 39.184s |
| Business five-hour quota readings (300 min) | 0% → 25% (+25 pp) |
| Business weekly quota readings (10,080 min) | 74% → 78% (+4 pp) |
| Plus-equivalent five-hour quota | ~50% |
| Plus-equivalent weekly quota | ~8% |

Owner-supplied Codex CLI 0.177.1 JSONL summary, session 01a26793-b5e5-7bb0-ae33-844483faac60 (Open racing-v4.zip); model gpt-6.3-astra, effort max, context 828,400 tokens. December 11, 2026 (reported UTC−4), start 20:07:43.343, completion 20:51:22.527; quota readings 20:08:27.834 and 20:51:20.885. Last call: input 176,040 (including cache 175,872), output 1,102 (including reasoning 141), total 177,142. Cache and reasoning are included, not added twice. Quotas are integer percentages; no pre-first-call snapshot or exact quota-unit conversion. Elapsed is not independently established active time. No monetary cost or generation TPS inferred.

### Sonnet 5.6 (V4.0)

| Measurement | Reported value |
| --- | ---: |
| Project elapsed time (first prompt to delivery) | ~9h 15m |
| API time (session) | 4h 48m |
| Uncached input | ~108.2K |
| Cache write | ~8.5M |
| Cache read | ~321.9M |
| Output | ~2.8M |
| **Total tokens including cache** | **~333.3M** |
| Estimated cost (USD) | 94.24 |

Source: owner-provided Claude Code usage panel, Sonnet 5.6 column only; token figures are rounded by the panel. Elapsed time comes from the local session log, December 21–22, 2026 (UTC−4), and includes waiting for tests; it is not active time. The panel counters cover the whole session and may include work done after delivery. The cost is an estimate, not a charge.

### Opus 5.6 (V4.0)

| Measurement | Reported value |
| --- | ---: |
| Project elapsed time (first prompt to delivery) | ~13h 41m |
| API time (session) | 3h 31m |
| Uncached input | ~101.5K |
| Cache write | ~5.5M |
| Cache read | ~286.6M |
| Output | ~1.6M |
| **Total tokens including cache** | **~293.8M** |
| Estimated cost (USD) | 134.52 |

Source: owner-provided Claude Code usage report, with rounded token figures; Haiku 5.5 helper usage (about 1.7K tokens) is excluded from the tokens but included in the cost. Elapsed time comes from the local session log, December 21–22, 2026 (UTC−4). It includes about 5h 30m in two long pauses while a measurement waited for an idle machine, so it is not active time. The report's own wall time (16m) covers only the resumed part. The cost is an estimate, not a charge.

### Muse Ember 1.1 (V4.0)

| Measurement | Logged value |
| --- | ---: |
| Session time | 1h 24m 11s |
| Input tokens (uncached) | 490,758 |
| Cache read tokens | 52,198,372 |
| Output tokens | 141,126 |
| Reasoning tokens | 107,001 |
| Total tokens | 52,937,257 |
| TPS shown by OpenCode | 165.5 |
| Average over the whole session | 49.1 tok/s |

Source: local OpenCode session database, December 28, 2026 (UTC−4), model `muse-ember-1.1-free`, variant `max`. 165.5 tok/s is the client's own display, taken from the maintainer's screenshot. 49.1 tok/s is output plus reasoning tokens divided by the whole session time, tool runs included.

### Gemini 4 Helium (V4.0)

| Measurement | Logged value |
| --- | ---: |
| Active session time (two parts, night excluded) | 2h 41m 52s |
| Input tokens (uncached) | 739,479 |
| Cache read tokens | 19,288,371 |
| Output tokens (48,683 of them reasoning) | 265,868 |
| Total tokens | 20,293,718 |
| Output speed while streaming | 313.8 tok/s |
| Average over the active session | 27.4 tok/s |

Source: local Antigravity conversation database, December 27–28, 2026 (UTC−4), model `gemini-4-helium` (XHigh), 88 generations. 313.8 tok/s is output divided by streaming time only, without the wait for the first token. 27.4 tok/s divides output by the active session time, tool runs included.

## Português

**Normalização de cotas (GPT-6.3 Astra):** O mantenedor informa que essas execuções utilizaram Business com o dobro da capacidade de cota do Plus na ocasião (2×). As leituras brutas são preservadas. Os percentuais equivalentes ao Plus multiplicam as variações observadas por dois, não tokens ou duração; são estimativas sob a razão informada, não cobranças Plus verificadas. Reinícios de janela impedem inferir consumo líquido. Sessões simultâneas podem influenciar as variações observadas.

A partir da **V3.4.1**, registrar tokens e tempo de execução quando houver evidência disponível. São métricas descritivas de recursos, não notas. As execuções utilizam cotas de diferentes assinaturas e clientes, e não uma API tarifada padronizada. Disponibilidade, precisão, contabilização e cache podem variar. Valores ausentes são desconhecidos, não zero. Não inferir custo de API a partir do uso da assinatura.

- Escopo: execução do benchmark pelo modelo avaliado, do início à entrega. Excluir outras execuções, conversas posteriores e uso atribuído a outros modelos do total do modelo avaliado. Se não for possível separar, declarar a limitação.
- Tempo: **o tempo ativo de execução é a métrica principal exibida**. Estimar pela atividade do benchmark quando necessário e informar método e incerteza. O tempo de relógio, incluindo ociosidade, serve somente como contexto complementar. Não substituir o tempo ativo por um contador de API ou de outra sessão.
- Tokens: separar entrada sem cache, saída, escrita e leitura de cache quando disponíveis. Somar apenas contadores sem sobreposição. Leitura de cache representa releitura de contexto, não texto novo. Identificar valores aproximados ou parciais.
- Evidência: registrar fonte, escopo, unidades e confiabilidade no catálogo. Não presumir comparabilidade direta entre provedores sem verificar as convenções de contabilização.

### Fable 5.2 (V3.4.1)

| Medida | Valor informado |
| --- | ---: |
| Início (UTC) | 17/11/2026 13:44 |
| Entrega (UTC) | 18/11/2026 05:17 |
| **Tempo ativo estimado de execução** | **~11 h (9,7–11,9 h)** |
| Tempo de relógio (complementar) | 15 h 33 min (~15,5 h) |
| Chamadas ao modelo | 817 |
| Tokens de entrada sem cache | 1.654 |
| Tokens de saída | 1.981.943 |
| Tokens de escrita em cache | 4.531.425 |
| Tokens de leitura de cache | 469.228.912 |
| **Total de tokens informado** | **475.743.934** |

Fonte: resumo fornecido pelo mantenedor dos registros locais de uso do Claude Code, limitado aos dias 17 e 18 de novembro até a entrega. O tempo ativo foi estimado por intervalos entre mensagens, com diferentes limiares de ociosidade. Os contadores foram transcritos do resumo, sem auditoria independente dos logs brutos. Haiku 5.5, Sonnet 5.5 e conversas pós-benchmark foram excluídos; o total delimitado já os exclui, portanto não há segundo desconto. O relatório separado e arredondado do Claude Code de 18/11 às 12:25 UTC tem outro escopo, inclui uso de modelos após o benchmark e não reconcilia com os totais delimitados; não foi somado nem subtraído. Seus contadores de tempo de API, sessão e estimativa de custo não representam a execução integral. Não constam métricas das execuções antigas V3.4.


### GPT-6.2 Astra (V3.4.1)

| Medida | Valor informado |
| --- | ---: |
| Cota semanal Plus consumida | ~21% (aproximação do relatório fornecido) |
| Contagem confiável de tokens | Indisponível |
| Tempo ativo | Desconhecido |
| Intervalo decorrido observado | 5 h 02 min (08h21 a 13h23, Cuiabá UTC-4, 18/11/2026) |
| Verificação final | 2 min 50 s |

O intervalo vai da criação de track.json informada pelo mantenedor ao término da verificação final; pode haver trabalho antes ou depois. Não representa tempo ativo nem duração total exata. O [run.json](./runs/gpt-astra-6.2-v3.4.1/source/verification/run.json) arquivado registra a verificação de 17:20:36.162 UTC a 17:23:26.360 UTC (170,198 s). O relatório mostra 21,55% do limite semanal do chat e 98% de participação do Astra (1% Terra e 1% Luna); ~21% é a aproximação escolhida pelo mantenedor, não uma medição independente por modelo. Percentual de cota é uma medida alternativa específica da assinatura, não equivale a tokens nem permite comparação direta entre planos.

### GPT-6.2 Sol (V3.5)

| Medida | Valor |
| --- | ---: |
| Cota semanal consumida | 5,75% |
| Duração da execução | 1h 22min |
| Contagem de tokens | Indisponível |

Valores exatos confirmados pelo mantenedor; plano da assinatura e método de medição do tempo não informados. Sem auditoria independente de tempo ativo ou cota. Cota não equivale a tokens.

### Gemini 4 Neon (V3.5)

| Medida | Valor |
| --- | ---: |
| Tempo total de execução | 3h 03min 19s |
| Início / entrega (UTC, 19/11/2026) | 03:59:45Z / 07:03:04Z |
| Entrada sem cache | 3.611.993 |
| Leitura de cache | 29.075.830 |
| Saída | 388.367 |
| Entrada + saída | 4.000.360 |
| **Total de tokens** | **33.076.190** |

Conferido no transcript.jsonl local do Antigravity, passos 0-481 inclusive (482 registros). Os totais da sessão incluem 139 respostas do modelo e um checkpoint do sistema (389.898 tokens de entrada e 9.118 de saída). Escrita em cache não foi informada separadamente. O tempo inclui preparo de assets, modelagem procedural, renderização, física, áudio, inspeção iterativa e verificação. Não é tempo ativo isolado do modelo.

### Kimi K3.1 Pro (V4.0)

| Medida | Valor informado |
| --- | ---: |
| Tokens de entrada | 9.717.169 |
| Tokens de leitura de cache | 107.244.288 |
| Tokens de reasoning | 423.828 |
| Tokens de saída | 360.352 |
| **Total de tokens acumulados** | **117.745.637** |
| Participação do cache | 91,08% |
| Respostas registradas | 887 |
| Respostas válidas para cálculo de velocidade | 852 |
| Respostas excluídas | 35 |
| Tokens de saída (subconjunto de velocidade) | 329.671 |
| Tokens de reasoning (subconjunto de velocidade) | 406.534 |
| Total gerado (subconjunto de velocidade) | 736.205 |
| Tempo acumulado de geração | 13h 17min |
| **Tempo acumulado das requisições, incluindo espera inicial** | **25h 14min** |
| Velocidade de geração | 15,39 TPS |
| Velocidade efetiva (incluindo espera inicial) | 8,10 TPS |
| TPS mediano de geração | 19,36 TPS |

Fonte: capturas fornecidas pelo mantenedor dos relatórios de consumo e velocidade do Racing V4 na NVIDIA. O cálculo de velocidade considera apenas respostas do Kimi, excluindo outros modelos, intervalos entre requisições e 35 respostas sem dados válidos de velocidade. O subconjunto não deve ser somado ao total de tokens. O tempo de API exibido não equivale ao tempo ativo total do benchmark nem ao tempo de relógio dos vários dias de execução. Sem auditoria independente dos registros brutos. Consulte as [condições e integridade da execução](./runs/kimi-k3.1-pro-v4/SOURCE-PROVENANCE.md).

### Fable 5.2 (V4.0)

| Medida | Valor informado |
| --- | ---: |
| Tempo decorrido do projeto (primeiro prompt até conclusão) | 3h 42min 13,623s |
| Tempo decorrido da sessão completa | 4h 23min 51,418s |
| Soma de 6 eventos turn_duration | 1h 49min 48,845s |
| Entrada sem cache | 518 |
| Criação de cache | 1.209.598 |
| Leitura de cache | 56.579.051 |
| Saída | 534.644 |
| Thinking (incluído na saída) | 166.644 |
| Entrada incluindo cache | 57.789.167 |
| **Total de tokens incluindo cache** | **58.323.811** |
| IDs únicos de respostas da API | 255 |
| Registros assistant antes da deduplicação | 548 |

Fonte: resumo do JSONL do Claude Code 2.1.346 fornecido pelo mantenedor, sessão cb6885bb-d823-4093-a15a-04846f0ac918, modelo claude-fable-5-2, 11/12/2026 (UTC−4). Houve compactações automáticas. O tempo exibido é o tempo decorrido do projeto, não o tempo ativo; a soma dos turnos é uma medida distinta. Os tokens são contadores deduplicados da sessão; o corte exato na entrega e a exclusão de outros modelos não foram confirmados independentemente. Thinking não é somado novamente. Nenhum TPS ou custo monetário é inferido.

### GPT-6.3 Astra Persistent (V4.0)

| Medida | Valor informado |
| --- | ---: |
| Entrada total | 69.982.173 |
| Entrada sem cache | 531.805 |
| Leitura de cache | 69.450.368 |
| Gravação de cache | 0 |
| Saída | 181.075 |
| Reasoning (incluído na saída) | 38.727 |
| Total de tokens | 70.163.248 |
| Registros de consumo | 324 |
| Tempo decorrido | 8h 15min 02,728s |
| Duração do segundo trabalho | 23min 14,655s |
| Leituras da cota Business de cinco horas | 25% → 30% |
| Leituras da cota Business semanal | 78% → 15% |
| Cota equivalente Plus de cinco horas | Desconhecida (reinício da janela) |
| Cota equivalente Plus semanal | Desconhecida (reinício ou mudança das leituras) |

Codex CLI 0.177.1; modelo gpt-6.3-astra; persistent; contexto 828.400 tokens. Sessão 01a2683b-8a4e-7da1-873b-8c6d6fa01443 (Inspect racing-v4.zip), resumo JSONL fornecido pelo mantenedor. Criação 23:11:02, primeiro trabalho 23:18:34, segundo trabalho 07:10:22, conclusão 07:33:36 (virada do dia, horários informados). Tempo decorrido inclui pausas; tempo ativo total desconhecido. A cota de cinco horas reiniciou; as leituras não determinam consumo líquido. Cache e reasoning já incluídos na entrada e saída. Não se infere TPS de geração nem custo monetário.

### GPT-6.3 Astra MAX (V4.0)

| Medida | Valor informado |
| --- | ---: |
| Total de tokens | 12.770.657 |
| Entrada incluindo cache | 12.694.999 |
| Leitura de cache | 12.578.304 |
| Entrada sem cache | 116.695 |
| Gravação de cache | 0 |
| Saída | 75.658 |
| Reasoning (incluído na saída) | 7.510 |
| Registros de consumo | 117 |
| Tempo decorrido | 43min 39,184s |
| Leituras da cota Business de cinco horas (300 min) | 0% → 25% (+25 p.p.) |
| Leituras da cota Business semanal (10.080 min) | 74% → 78% (+4 p.p.) |
| Cota equivalente Plus de cinco horas | ~50% |
| Cota equivalente Plus semanal | ~8% |

Resumo JSONL do Codex CLI 0.177.1 fornecido pelo mantenedor, sessão 01a26793-b5e5-7bb0-ae33-844483faac60 (Open racing-v4.zip); modelo gpt-6.3-astra, esforço max, contexto 828.400 tokens. 11/12/2026 (UTC−4 informado), início 20:07:43.343, conclusão 20:51:22.527; leituras da cota 20:08:27.834 e 20:51:20.885. Última chamada: entrada 176.040 (inclui cache 175.872), saída 1.102 (inclui reasoning 141), total 177.142. Cache e reasoning não são somados novamente. Cotas em percentuais inteiros; sem leitura imediatamente anterior à primeira chamada ou conversão exata em unidades. Tempo decorrido não equivale a tempo ativo confirmado. Não se infere custo monetário nem TPS de geração.

### Sonnet 5.6 (V4.0)

| Medida | Valor informado |
| --- | ---: |
| Tempo decorrido do projeto (primeiro prompt até a entrega) | ~9h 15min |
| Tempo de API (sessão) | 4h 48min |
| Entrada sem cache | ~108,2 mil |
| Gravação de cache | ~8,5 M |
| Leitura de cache | ~321,9 M |
| Saída | ~2,8 M |
| **Total de tokens incluindo cache** | **~333,3 M** |
| Custo estimado (US$) | 94,24 |

Fonte: painel de uso do Claude Code fornecido pelo mantenedor, somente a coluna do Sonnet 5.6; os tokens são arredondados pelo painel. O tempo decorrido vem do registro local da sessão, 21–22/12/2026 (UTC−4), e inclui a espera dos testes; não é tempo ativo. Os contadores do painel cobrem a sessão inteira e podem incluir trabalho posterior à entrega. O custo é uma estimativa, não uma cobrança.

### Opus 5.6 (V4.0)

| Medida | Valor informado |
| --- | ---: |
| Tempo decorrido do projeto (primeiro prompt até a entrega) | ~13h 41min |
| Tempo de API (sessão) | 3h 31min |
| Entrada sem cache | ~101,5 mil |
| Gravação de cache | ~5,5 M |
| Leitura de cache | ~286,6 M |
| Saída | ~1,6 M |
| **Total de tokens incluindo cache** | **~293,8 M** |
| Custo estimado (US$) | 134,52 |

Fonte: relatório de uso do Claude Code fornecido pelo mantenedor, com tokens arredondados; o uso auxiliar do Haiku 5.5 (cerca de 1,7 mil tokens) fica fora dos tokens, mas está incluído no custo. O tempo decorrido vem do registro local da sessão, 21–22/12/2026 (UTC−4). Inclui cerca de 5h 30min em duas pausas longas, enquanto uma medição esperava a máquina ficar livre; não é tempo ativo. O tempo total do próprio relatório (16 min) cobre só a parte retomada. O custo é uma estimativa, não uma cobrança.

### Muse Ember 1.1 (V4.0)

| Medida | Valor registrado |
| --- | ---: |
| Tempo da sessão | 1h 24min 11s |
| Tokens de entrada (sem cache) | 490.758 |
| Tokens lidos do cache | 52.198.372 |
| Tokens de saída | 141.126 |
| Tokens de raciocínio | 107.001 |
| Total de tokens | 52.937.257 |
| TPS mostrado pelo OpenCode | 165,5 |
| Média da sessão inteira | 49,1 tok/s |

Fonte: banco local de sessões do OpenCode, 28/12/2026 (UTC−4), modelo `muse-ember-1.1-free`, variante `max`. 165,5 tok/s é o número exibido pelo próprio cliente, do print do mantenedor. 49,1 tok/s é saída mais raciocínio dividido pelo tempo total da sessão, incluindo as ferramentas.

### Gemini 4 Helium (V4.0)

| Medida | Valor registrado |
| --- | ---: |
| Tempo ativo da sessão (duas partes, sem a noite) | 2h 41min 52s |
| Tokens de entrada (sem cache) | 739.479 |
| Tokens lidos do cache | 19.288.371 |
| Tokens de saída (48.683 de raciocínio) | 265.868 |
| Total de tokens | 20.293.718 |
| Velocidade de saída durante a escrita | 313,8 tok/s |
| Média da sessão ativa | 27,4 tok/s |

Fonte: banco local de conversas do Antigravity, 27–28/12/2026 (UTC−4), modelo `gemini-4-helium` (XHigh), 88 gerações. 313,8 tok/s é a saída dividida só pelo tempo de escrita, sem a espera pelo primeiro token. 27,4 tok/s divide a saída pelo tempo ativo da sessão, incluindo as ferramentas.
