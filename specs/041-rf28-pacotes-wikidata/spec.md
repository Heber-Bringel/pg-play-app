# 📋 Especificação de Funcionalidade (`spec.md`): Expandir Pacotes Não-Bíblicos via Wikidata (CC0) e IBGE (`RF28`)

- **Branch da Feature:** `feat/041-rf28-pacotes-wikidata`
- **Criado em:** 2026-12-01
- **Status:** Implementado (aguardando PR)
- **Caso(s) de Uso / Requisito(s):** `UC03`, `UC04`, `UC05`, `UC09`, `UC12` (`RF28`, `RF30`, `RNF06`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#112` (`v0.2.0 — Núcleo & Jogos em 1 Celular (UC01–UC06)`)
- **Antecessora:** `specs/030-rf28-ibge-forca/` (mesmo modelo: script de curadoria em tempo de desenvolvimento → DataSource `Memory*` gerado → offline)
- **Fontes dos Dados:**
  - [Wikidata](https://www.wikidata.org/) via [SPARQL](https://query.wikidata.org/) — dados estruturados sob **CC0 1.0** (domínio público), rótulos em `pt-br`/`pt`.
  - [Wikipédia em português](https://pt.wikipedia.org/) via API REST de resumo — **somente consulta de curadoria** (CC BY-SA 4.0); o texto não é distribuído no app.
  - [API de Localidades do IBGE](https://servicodados.ibge.gov.br/api/docs/localidades) — dados abertos, gratuitos, em português.

## Decisões já tomadas com o usuário (2026-12-01)

| Tema | Decisão |
| :--- | :--- |
| Categorias | Expandir todas as existentes não-bíblicas **e** criar poucas novas: Forca → `Objetos`, `Instrumentos Musicais`, `Corpo Humano`; Mímica → `Objetos`, `Comidas`; Quem Sou Eu → `Personagens Históricos`. |
| Curadoria | **Allowlist de QIDs** escolhida à mão no script; o Wikidata fornece o rótulo canônico em português e os fatos (capital, moeda, símbolo químico, data). Nada é importado “por classe inteira”. |
| Volume-alvo | **~30 itens por categoria** (mínimo `25`) nos pacotes expandidos/criados. |
| Dicas | **Resumos da Wikipédia (pt) como matéria-prima** das dicas da Forca e do Quem Sou Eu?: o script baixa os resumos para um cache de curadoria fora de `src/`; as dicas publicadas são **reescritas por nós** (curtas, sem vazamento). Nenhum texto da Wikipédia (CC BY-SA 4.0) é copiado para o app. |
| Mímica fácil de imitar | Toda carta nova ou revisada da Mímica deve poder ser **encenada só com o corpo, em poucos segundos, sem falar**. As cartas não-bíblicas atuais difíceis são revisadas nesta spec; o pacote **Bíblico** vai para a issue #119. |
| Rodada 2 (2026-12-01) | **Mais uma categoria** em quatro jogos — Forca → `Natureza`; Desenho → `Transportes`; Mímica → `Brincadeiras`; Quiz → `Natureza e Animais` (grupo biológico de cada animal) — e **~50 itens por categoria** (mínimo `45`). Curadoria extra em `scripts/curadoria/pacotes-wikidata-ampliacao.mjs`. |
| Arquitetura | **1 DataSource aberto gerado** (`MemoryOpenContentDataSource`) com itens de Forca, Mímica, Desenho, Quiz e Quem Sou Eu, mesclado ao catálogo e ao Quem Sou Eu (mesmo padrão do IBGE). |

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Jogar várias partidas sem repetir as mesmas palavras (Prioridade: P1)

Como **Líder / Moderador do PG**, ao abrir Forca, Mímica, Desenho Relâmpago ou Quem Sou Eu? e manter os pacotes não-bíblicos selecionados, desejo encontrar **dezenas de palavras/cartas por pacote**, em português correto e adequadas a todas as idades, para que o grupo jogue várias rodadas e encontros sem ver sempre os mesmos itens.

**Por que esta prioridade:** Hoje vários pacotes têm 1 a 3 itens (ex.: Forca `Animais` = `GIRAFA`; Mímica `Animais` = 2 cartas), o que esgota o jogo na primeira rodada.

**Como testar independentemente:** Rodar o app offline (modo avião), abrir cada jogo com apenas um pacote não-bíblico selecionado e jogar até o fim do baralho.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o aparelho está offline, **Quando** o líder seleciona só o pacote `Animais` na Forca, **Então** a arena sorteia entre ≥ 25 palavras de animais, cada uma com dica que **não contém** a resposta nem nenhum vocábulo de ≥ 3 letras dela.
2. **Dado** os pacotes padrão já existentes (ex.: `PORTUGAL`, `GIRAFA`), **Quando** o conteúdo aberto contém a mesma palavra, **Então** o item manual é mantido e o duplicado é descartado (comparação sem acento/caixa).
3. **Dado** o Quem Sou Eu? com o pacote `Animais`, **Quando** a partida começa, **Então** existem ≥ 25 cartas com nome em português e dica curta opcional.

---

### História de Usuário 1b — Mímica fácil de encenar (Prioridade: P1)

Como **Jogador da vez** na Mímica Expressiva, desejo receber cartas que eu consiga representar **só com gestos, em poucos segundos e sem falar** (ações e coisas concretas, ex.: “Escovar os Dentes”, “Pescar”, “Galinha”, “Goleiro Defendendo”), em vez de títulos, nomes próprios ou cenas longas difíceis de mostrar.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** qualquer carta não-bíblica da Mímica, **Então** ela tem no máximo 4 palavras, não contém dígitos nem nomes de marcas e descreve uma ação, animal, objeto, profissão, esporte ou comida concreta.
2. **Dado** as cartas não-bíblicas atuais difíceis de encenar (ex.: `Rei Leão`), **Quando** esta spec é implementada, **Então** elas são substituídas ou reescritas como ação encenável.
3. **Dado** o pacote `Bíblico` da Mímica, **Então** ele **não** é alterado aqui (issue separada).

---

### História de Usuário 2 — Novas categorias lúdicas (Prioridade: P1)

Como **Líder do PG**, desejo escolher os novos chips de pacote `Objetos`, `Instrumentos Musicais` e `Corpo Humano` (Forca), `Objetos` e `Comidas` (Mímica) e `Personagens Históricos` (Quem Sou Eu?), para variar a dinâmica conforme o perfil do grupo.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** a tela de pacotes da Forca, **Quando** ela carrega, **Então** os chips `Objetos`, `Instrumentos Musicais` e `Corpo Humano` aparecem (com ícone e descrição) e vêm selecionados por padrão, como os demais (`RF28`).
2. **Dado** que o líder desmarca todos os pacotes exceto `Corpo Humano`, **Quando** inicia a partida, **Então** só palavras dessa categoria são sorteadas.

---

### História de Usuário 3 — Quiz com perguntas novas baseadas em fatos (Prioridade: P2)

Como **Equipe da vez** no Quiz Relâmpago, desejo responder perguntas novas de `Geografia`, `História`, `Ciência` e `Conhecimentos Gerais` geradas a partir de fatos verificáveis (capitais, regiões do Brasil, moedas, símbolos químicos, anos de eventos), com **4 alternativas plausíveis** e explicação curta.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** uma pergunta gerada, **Então** ela tem exatamente 4 alternativas distintas (`A`–`D`), exatamente uma correta, e a correta não é sempre a mesma letra no conjunto (distribuição determinística por item).
2. **Dado** uma pergunta “Qual é a capital de X?”, **Então** as alternativas erradas são capitais de outros países (preferencialmente do mesmo continente), nunca nomes de países.

---

### História de Usuário 4 — Ordem sorteada a cada partida (Prioridade: P2)

Como **Líder do PG**, desejo que Mímica, Quiz e Desenho Relâmpago **embaralhem** o baralho a cada partida (como já fazem Forca e Quem Sou Eu?), para que o aumento de conteúdo realmente gere variedade em vez de sempre começar pelos mesmos itens.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** duas partidas seguidas de Mímica com os mesmos pacotes, **Quando** o gerador aleatório retorna valores diferentes, **Então** a ordem das cartas difere; com gerador fixo injetado, a ordem é determinística (testável).
2. **Dado** o Desenho Relâmpago, **Quando** um novo turno começa, **Então** a palavra secreta é sorteada entre as cartas ainda não usadas da sala.

---

### História de Usuário 5 — Curadoria reproduzível e licença limpa (Prioridade: P1)

Como **mantenedor do projeto**, desejo rodar `node scripts/importar-pacotes-wikidata.mjs` e obter **o mesmo arquivo** gerado (idempotente), com validação estrita antes de gravar, e com fontes/licenças documentadas, para publicar na Play Store sem problemas de direitos autorais.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um QID da allowlist não tem rótulo em português, **Quando** o script roda, **Então** ele aborta com `exit 1`, listando o QID, **sem** tocar no arquivo gerado.
2. **Dado** duas execuções seguidas com a mesma resposta do Wikidata, **Então** `git diff` fica vazio.
3. **Dado** o arquivo gerado, **Então** o cabeçalho cita “Fonte: Wikidata (CC0 1.0) e IBGE” e o comando que o gerou.

---

### Casos de Borda (Edge Cases)

- **Offline:** todo o conteúdo é estático em `src/infra/datasources/`; nenhuma requisição em tempo de execução.
- **Wikidata fora do ar / timeout:** o script aborta sem escrever; o app continua usando o último arquivo gerado.
- **Rótulo com caractere inválido para Forca** (dígitos, parênteses, apóstrofo, > 20 letras): item descartado **com erro** (a allowlist deve ser corrigida, não silenciada).
- **Rótulo científico ou pouco usual** (ex.: “Panthera leo”): a allowlist permite `labelOverride` explícito, registrado no script.
- **Itens impróprios para o público familiar** (armas, violência, figuras políticas contemporâneas polêmicas, religiões em pacotes não-bíblicos): proibidos pela curadoria e por uma `BLOCKLIST` de palavras verificada no script e nos testes.
- **Personagens Históricos:** apenas pessoas falecidas há mais de 50 anos (checado via `P570` data de óbito), evitando direitos de personalidade de pessoas vivas.
- **Duplicatas entre fontes** (manual × IBGE × Wikidata): prevalece manual → IBGE → Wikidata.
- **Resumo da Wikipédia ausente** (QID sem artigo em `pt`): o item continua válido se tiver dica curada; senão o script aborta.
- **Dica copiada da Wikipédia:** o script compara a dica publicada com o resumo em cache e aborta se houver trecho idêntico com ≥ 6 palavras seguidas (garante reescrita).
- **Ações do Dia a Dia (Mímica):** verbos/ações não são entidades do Wikidata; esse pacote é expandido com frases da **curadoria PG PLAY** (autoria própria, registrada como tal no arquivo gerado).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Criar `scripts/importar-pacotes-wikidata.mjs` (fora de `src/`) com allowlist curada de QIDs por jogo/categoria, consulta SPARQL em lote (`VALUES`) com timeout e `User-Agent` genérico, e emissão determinística de `src/infra/datasources/memoryOpenContentDataSource.ts`.
- **`RF-02`**: O script deve validar em memória, antes de gravar: ids únicos; palavras únicas por jogo (sem acento/caixa); Forca com `2 ≤ word.length ≤ 20` e regex `/^[A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ -]+$/`; dica sem vazamento (palavra inteira ou vocábulo ≥ 3 letras); dica ≤ 60 caracteres; `BLOCKLIST`; mínimo de 25 itens por categoria-alvo; Quiz com 4 alternativas distintas e 1 correta.
- **`RF-02b`**: O script deve baixar o resumo da Wikipédia em `pt` (título obtido via *sitelink* `ptwiki` do QID) para `scripts/curadoria/cache/wikipedia-resumos.json` (versionado, apenas apoio à curadoria) e validar que nenhuma dica publicada copia ≥ 6 palavras seguidas do resumo.
- **`RF-02c`**: Cartas não-bíblicas da Mímica devem ter ≤ 4 palavras, sem dígitos e sem marcas, seguindo o critério “encenável só com o corpo” registrado na curadoria; as cartas não-bíblicas atuais fora desse critério são revisadas.
- **`RF-03`**: Gerar, para cada jogo, itens nas categorias abaixo (≈ 30 cada):
  - **Forca (`UC05`)**: `Animais`, `Frutas e Comidas`, `Profissões`, `Esportes`, `Objetos`*, `Instrumentos Musicais`*, `Corpo Humano`* (`Países e Cidades` já coberto pelo IBGE).
  - **Mímica (`UC03`)**: `Animais`, `Profissões`, `Esportes`, `Ações do Dia a Dia`, `Objetos`*, `Comidas`*.
  - **Desenho Relâmpago (`UC12`)**: `Animais`, `Objetos`, `Comidas`, `Lugares e Natureza`.
  - **Quem Sou Eu? (`UC09`)**: `Animais`, `Profissões`, `Comidas`, `Objetos do Dia a Dia`, `Lugares do Mundo`, `Personagens Históricos`*.
  - **Quiz (`UC04`)**: `Geografia`, `História`, `Ciência`, `Conhecimentos Gerais`.
  - **Rodada 2:** + Forca `Natureza`*, Desenho `Transportes`*, Mímica `Brincadeiras`*, Quiz `Natureza e Animais`*; mínimo de **45** itens por categoria-alvo (antes 25).
  - (\* = categoria nova)
- **`RF-04`**: O catálogo (`MemoryGameCatalogDataSource`) e o `MemoryQuemSouEuDataSource` devem mesclar o conteúdo aberto com deduplicação, preservando itens manuais e convertendo falhas em `DataSourceError`.
- **`RF-05`**: Novas categorias aparecem como chips de pacote (`ContentPack` com `label`, `description`, `icon` do MaterialCommunityIcons) e entram nos arrays `ALL_*` das ViewModels, selecionadas por padrão.
- **`RF-06`**: Mímica e Quiz embaralham o baralho na ViewModel (função pura `shuffleDeck` com `randomFn` injetável, mesmo padrão de `shufflePuzzles` da Forca); Desenho sorteia a próxima carta não usada no `DesenhoUseCases` (com `randomFn` injetável no construtor).
- **`RF-07`**: Documentar fontes, licenças e como regenerar em `docs/` (créditos por jogo).

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`ForcaCategory`**: + `'Objetos' | 'Instrumentos Musicais' | 'Corpo Humano'`.
- **`MimicaCategory`**: + `'Objetos' | 'Comidas'`.
- **`QuemSouEuPack`**: + `'Personagens Históricos'`.
- **Rodada 2:** `ForcaCategory` + `'Natureza'`; `MimicaCategory` + `'Brincadeiras'`; `DesenhoCategory` + `'Transportes'`; `QuizCategory` + `'Natureza e Animais'`.
- Sem novas entidades: os itens gerados reutilizam `ForcaPuzzle`, `MimicaCard`, `DesenhoCard`, `QuizQuestion` e `QuemSouEuCard`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Conteúdo)**: Cada categoria-alvo de `RF-03` possui ≥ 45 itens no conteúdo gerado (rodada 2), verificados por teste.
- **`CS-02` (Qualidade)**: Testes garantem zero vazamento de dica, zero duplicatas, zero palavras da `BLOCKLIST` e Quiz bem-formado.
- **`CS-02b` (Licença)**: Nenhum texto da Wikipédia é distribuído em `src/`; dicas são autorais (verificado pelo script).
- **`CS-03` (Offline)**: Nenhum `fetch` em `src/`; o conteúdo vem do arquivo gerado.
- **`CS-04` (IHC)**: Novos chips usam `ExpressiveChip` existente, com ícone + texto (cor + forma + ícone, `design-system/06-acessibilidade.md`); nenhuma tela nova.
- **`CS-05` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc` + `jest`) com **0 violações**.
