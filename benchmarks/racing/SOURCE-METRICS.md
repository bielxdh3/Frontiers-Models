# Racing-bench — source code metrics

## English

### Source-line comparison (selected pinned V3.4 / V3.4.1 / V3.5 / V4.0 archives)

This comparison excludes V2.6 legacy runs and Kimi K3.1 Pro, for which source-line metrics are not published here.

| Model | Own code: physical lines | Code including vendored/generated files | Git-tracked files |
| --- | ---: | ---: | ---: |
| Gemini 3.8 Flash | 6,630 | 6,630 | 188 |
| GPT-6.1 Sol | 720 | 720 | 104 |
| GPT-6 Astra | 1,106 | 513,771 | 1,183 |
| GPT-6.2 Astra (V3.4.1) | **2,302** | **831,439** | 2,394 |
| Opus 5.5 | **10,566** | **1,261,313** | 2,100 |
| Gemini 4 Argon | **14,128** | **171,500** | 450 |
| Sonnet 5.5 | **144,734** | **1,186,637** | 2,085 |
| Fable 5.2 (V3.4.1) | **14,256** | **96,628** | 487 |
| Opus 5.6 (V4.0) | **5,394** | **10,773** | 828 |
| Sonnet 5.6 (V4.0) | **17,419** | **272,788** | 1,158 |
| Fable 5.2 (V4.0) | **3,699** | **80,506** | 604 |
| GPT-6.3 Astra MAX (V4.0) | **6,754** | **11,093** | 526 |
| Gemini 4 Hydrogen | **11,833** | **16,235** | 319 |
| GPT-6.2 Sol (V3.5) | **5,439** | **11,000** | 553 |
| Gemini 4 Neon (V3.5) | **12,973** | **19,169** | 319 |

Counted from the **pinned Git blobs**, reproducibly with `python scripts/count-racing-source-lines.py` from the repository root. Physical lines include blanks and comments (not language-aware logical statements). “Own code” includes JS/TS, Python, HTML, CSS and other code extensions while excluding bundled dependencies (`node_modules/`, `vendor/`), builds (`dist/`), images, generated/verification artifacts and JSON/data. “Including vendored/generated” counts code files inside those directories too, **not** binary media or JSON. Opus's snapshot contains 1,495 tracked `node_modules/` files. Minification and generated code can radically distort both comparisons; **line count is not a quality or benchmark score**.

## Português

### Comparação das linhas de código (arquivos V3.4 / V3.4.1 / V3.5 / V4.0 selecionados)

Esta comparação exclui as execuções V2.6 legadas e Kimi K3.1 Pro, cujas métricas de linhas não são publicadas aqui.

| Modelo | Código próprio: linhas físicas | Código incluindo dependências/gerados | Arquivos rastreados pelo Git |
| --- | ---: | ---: | ---: |
| Gemini 3.8 Flash | 6.630 | 6.630 | 188 |
| GPT-6.1 Sol | 720 | 720 | 104 |
| GPT-6 Astra | 1.106 | 513.771 | 1.183 |
| GPT-6.2 Astra (V3.4.1) | **2.302** | **831.439** | 2.394 |
| Opus 5.5 | **10.566** | **1.261.313** | 2.100 |
| Gemini 4 Argon | **14.128** | **171.500** | 450 |
| Sonnet 5.5 | **144.734** | **1.186.637** | 2.085 |
| Fable 5.2 (V3.4.1) | **14.256** | **96.628** | 487 |
| Opus 5.6 (V4.0) | **5.394** | **10.773** | 828 |
| Sonnet 5.6 (V4.0) | **17.419** | **272.788** | 1.158 |
| Fable 5.2 (V4.0) | **3.699** | **80.506** | 604 |
| GPT-6.3 Astra MAX (V4.0) | **6.754** | **11.093** | 526 |
| Gemini 4 Hydrogen | **11.833** | **16.235** | 319 |
| GPT-6.2 Sol (V3.5) | **5.439** | **11.000** | 553 |
| Gemini 4 Neon (V3.5) | **12.973** | **19.169** | 319 |

Contagem direta dos **blobs Git fixados**, reproduzível com `python scripts/count-racing-source-lines.py` a partir da raiz do repositório. Linhas físicas incluem comentários e linhas em branco, não equivalendo a instruções lógicas. “Código próprio” conta JS/TS, Python, HTML, CSS e outras extensões de código, excluindo dependências (`node_modules/`, `vendor/`), builds (`dist/`), imagens, artefatos de verificação e JSON/dados. “Incluindo dependências/gerados” considera esses arquivos de código também, **não** mídias binárias ou JSON. O arquivo do Opus possui 1.495 arquivos em `node_modules/`. Minificação e código gerado podem distorcer bastante a comparação; **quantidade de linhas não é nota de qualidade ou do benchmark**.
