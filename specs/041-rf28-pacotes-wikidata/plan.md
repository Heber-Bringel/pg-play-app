# 🏗️ Plano de Implementação Técnica (`plan.md`): Expandir Pacotes Não-Bíblicos via Wikidata (CC0) e IBGE (`RF28`)

- **Branch:** `feat/041-rf28-pacotes-wikidata`
- **Data:** 2026-12-01
- **Especificação de Origem:** `specs/041-rf28-pacotes-wikidata/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#112`

---

## 1. Resumo Técnico

Um script de desenvolvimento (`scripts/importar-pacotes-wikidata.mjs`) lê uma **allowlist curada de QIDs** (`scripts/curadoria/pacotes-wikidata.mjs`), consulta o SPARQL do Wikidata em lote (rótulos `pt-br`/`pt` + fatos) e a API de Localidades do IBGE (regiões dos estados para o Quiz), valida tudo em memória e grava **um único** arquivo estático `src/infra/datasources/memoryOpenContentDataSource.ts`. Esse DataSource implementa o novo contrato puro `IOpenContentDataSource` (`src/model/datasources/`) e é injetado no `MemoryGameCatalogDataSource` e no `MemoryQuemSouEuDataSource` pelo `container.ts`, que mesclam e deduplicam o conteúdo (manual → IBGE → Wikidata). Os types de categoria ganham as 6 categorias novas, os `ContentPack` ganham chips correspondentes e as ViewModels de Mímica/Quiz + o `DesenhoUseCases` passam a embaralhar o baralho com `randomFn` injetável. Nenhuma tela nova; nenhuma requisição em tempo de execução.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` completa, vinculada a `RF28`/`UC03`/`UC04`/`UC05`/`UC09`/`UC12` e à Issue `#112`.
- [x] **Artigo II (MVVM 7 Pastas)**: código de app só em `model`, `infra`, `usecase`, `di` e `viewmodel`; o script e a allowlist ficam em `scripts/` (fora de `src/`, como o `importar-pacotes-ibge.mjs`).
- [x] **Artigo II (Rotas Finas e View Burra)**: nenhuma rota/tela nova; chips já são renderizados a partir de `ContentPack` + arrays `ALL_*` da ViewModel.
- [x] **Artigo II (Vocabulário)**: `IOpenContentDataSource` / `MemoryOpenContentDataSource` — sem `Repository`/`Connector`.
- [x] **Artigo III (Design System)**: só `ExpressiveChip` existente; ícones novos são nomes de `MaterialCommunityIcons` (dados, não estilo); zero cor literal.
- [x] **Artigo IV (Testabilidade Offline)**: o DataSource gerado já é `Memory*`; importado apenas por `src/di/container.ts` e `tests/`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
scripts/
├─ curadoria/cache/wikipedia-resumos.json   # NOVO: resumos pt da Wikipédia (só apoio à curadoria, não vai para o app)
├─ curadoria/pacotes-wikidata.mjs          # NOVO: allowlist de QIDs por jogo/categoria, overrides de rótulo, dicas curadas,
│                                          #       frases de "Ações do Dia a Dia", templates do Quiz e BLOCKLIST
└─ importar-pacotes-wikidata.mjs           # NOVO: SPARQL em lote (VALUES) + IBGE, validação estrita, emissão determinística

src/
├─ model/
│  ├─ entities/arenaChallenge.ts           # ALTERAR: ForcaCategory (+Objetos, Instrumentos Musicais, Corpo Humano)
│  │                                       #          MimicaCategory (+Objetos, Comidas)
│  ├─ entities/quemSouEuCard.ts            # ALTERAR: QuemSouEuPack (+Personagens Históricos)
│  └─ datasources/iOpenContentDataSource.ts# NOVO: interface IOpenContentDataSource {
│                                          #   listForcaPuzzles(); listMimicaCards(); listDesenhoCards();
│                                          #   listQuizQuestions(); listQuemSouEuCards(); }
├─ infra/datasources/
│  ├─ memoryOpenContentDataSource.ts       # NOVO (GERADO): arrays OPEN_* readonly + class MemoryOpenContentDataSource
│  ├─ memoryGameCatalogDataSource.ts       # ALTERAR: construtor/fábrica aceita IOpenContentDataSource; mescla e deduplica
│  │                                       #          em listForca/Mimica/Desenho/QuizQuestions; 6 novos ContentPack (chips)
│  └─ memoryQuemSouEuDataSource.ts         # ALTERAR: aceita IOpenContentDataSource opcional; mescla e deduplica por nome
├─ usecase/
│  └─ desenhoUseCases.ts                   # ALTERAR: randomFn injetável; sorteia 1ª e próximas cartas entre as não usadas
├─ di/
│  └─ container.ts                         # ALTERAR: instancia MemoryOpenContentDataSource e injeta no catálogo e no QSE
└─ viewmodel/
   ├─ useForcaViewModel.ts                 # ALTERAR: ALL_FORCA_CATEGORIES (+3)
   ├─ useMimicaViewModel.ts                # ALTERAR: ALL_MIMICA_CATEGORIES (+2) e embaralhar (randomFn injetável)
   ├─ useQuizViewModel.ts                  # ALTERAR: embaralhar perguntas (randomFn injetável)
   └─ useQuemSouEuViewModel.ts             # ALTERAR: ALL_QUEM_SOU_EU_PACKS (+1)

docs/
├─ jogos/{jogo-da-forca,mimica-expressiva,quiz-relampago,quem-sou-eu,desenho-relampago}.md  # créditos e novos pacotes
└─ fontes-de-conteudo.md                   # NOVO: fontes, licenças (CC0 / Dados Abertos IBGE / curadoria própria) e como regenerar
```

> `src/view/` e `src/app/` **não** mudam: as telas de pacotes já iteram sobre `ContentPack`. Se alguma tela tiver lista fixa de categorias, ela será ajustada na ViewModel (nunca na View).

### Decisões técnicas

- **Contrato único com 5 métodos** em vez de 5 contratos: um só arquivo gerado, uma só injeção (decisão do usuário).
- **Mescla no DataSource, não no Use Case**: mesmo padrão aprovado em `030-rf28-ibge-forca` (`withIbgeLocalidades`). A fábrica passa a ser `MemoryGameCatalogDataSource.withExternalContent({ ibge, openContent })`, mantendo `withIbgeLocalidades` como atalho compatível.
- **Prioridade na deduplicação**: manual → IBGE → Wikidata, comparando com `normalizeWordKey` (sem acento/caixa/espaços extras).
- **Rótulos do Wikidata**: `rdfs:label` em `pt-br`, fallback `pt`; `labelOverride` na allowlist para casos científicos/estranhos (registrado no script). Forca usa caixa alta; Mímica/Desenho/QSE usam *Title Case* em português (artigos/preposições minúsculos).
- **Dicas (Forca e QSE)**: o script baixa o resumo da Wikipédia `pt` de cada QID (*sitelink* `ptwiki` → `/api/rest_v1/page/summary/<título>`) para `scripts/curadoria/cache/wikipedia-resumos.json`, que serve de **matéria-prima**. A dica publicada é **reescrita por nós** na allowlist (≤ 60 caracteres, sem vazamento). Validação: aborta se a dica repetir ≥ 6 palavras seguidas do resumo. Modo `--atualizar-cache` refaz o download; sem ele, o script usa o cache (rodadas idempotentes e sem rede para a Wikipédia).
- **Mímica encenável**: critério registrado na curadoria (ação, animal, objeto, profissão, esporte ou comida concreta; ≤ 4 palavras; sem dígitos/marcas). As cartas não-bíblicas manuais de `DEFAULT_MIMICA_CARDS` fora do critério (ex.: `Rei Leão`) são revisadas em `memoryGameCatalogDataSource.ts`. Pacote `Bíblico` fica para a issue #119.
- **Quiz por templates determinísticos**, distratores escolhidos com PRNG semeado pelo QID (idempotente):
  - *Geografia*: capital de país (`P36`, distratores do mesmo continente `P30`); região do Brasil de um estado (IBGE `regiao`).
  - *Conhecimentos Gerais*: moeda de país (`P38`); idioma oficial (`P37`).
  - *Ciência*: símbolo químico (`P246`); planeta por fato curado (ordem a partir do Sol).
  - *História*: ano de evento (`P585`/`P580`, allowlist de eventos marcantes), distratores = anos vizinhos plausíveis.
  - Posição da alternativa correta varia por item (PRNG), testada para não ser sempre a mesma letra.
- **Personagens Históricos**: só QIDs com `P570` (óbito) anterior a 1976 — o script valida e aborta se violar.
- **Rede no script**: `User-Agent` genérico (`pg-play-curadoria/1.0`), timeout de 30 s, consultas em lote de ≤ 100 QIDs, sem dados pessoais.
- **Embaralhamento**: `shuffleDeck<T>(items, randomFn)` (Fisher–Yates) exportada em cada ViewModel que precisa (Mímica/Quiz), espelhando `shufflePuzzles` da Forca; no `DesenhoUseCases`, `randomFn` vai como 3º parâmetro opcional do construtor (default `Math.random`).


### Ajustes feitos durante a implementação (2026-12-01)

- **Chave da curadoria = título da pt.wikipedia** (ex.: `Leão`, `Manga (fruta)`), resolvido para o QID pelo próprio script (`action=query&prop=pageprops`). É uma allowlist equivalente à de QIDs, porém legível na revisão do PR; os QIDs resolvidos ficam registrados em `scripts/curadoria/cache/wikidata-entidades.json` e nos ids gerados (`forca-wd-Q140`).
- **API `wbgetentities` no lugar do SPARQL**: lotes de 50 ids, rótulos `pt-br` → `pt` → `mul` (nomes próprios no Wikidata passaram a usar `mul`). Pausa de 1,5 s entre chamadas e novas tentativas respeitando `Retry-After` (o Wikidata responde HTTP 429).
- **Cache versionado**: o download só ocorre com `--atualizar-cache`; sem a flag, o script gera a partir do cache (idempotente e sem rede).
- **Datas de eventos**: conferidas com `P580` (início) e depois `P585`; perguntas cuja data divergia foram reescritas para o fato que o Wikidata registra.

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Novos chips de pacote (Forca, Mímica, QSE) | `ExpressiveChip` (já usado nas telas de pacotes) | Sem tokens novos — herdam os já usados pelos chips existentes |
| Ícones dos novos pacotes | `MaterialCommunityIcons` via `ContentPack.icon` (ex.: `lamp`, `guitar-acoustic`, `human`, `food-apple`, `bank`) | — |

> Nenhum token ou componente novo é necessário; nenhuma tela nova a prototipar no Figma.

---

## 5. Estratégia de Testes (`tests/`)

- **`tests/unit/openContentSnapshot.test.ts`** (NOVO): integridade do arquivo gerado — ids/palavras únicos, regex e tamanho da Forca, anti-vazamento de dica, `BLOCKLIST`, ≥ 25 itens por categoria-alvo, Quiz com 4 alternativas distintas e 1 correta, distribuição de `correctKey` não degenerada, cópia defensiva.
- **Mímica encenável** (em `openContentSnapshot.test.ts` e no teste do catálogo): toda carta não-bíblica com ≤ 4 palavras, sem dígitos.
- **`tests/unit/gameCatalogOpenContent.test.ts`** (NOVO): mescla e deduplicação no catálogo (manual prevalece; IBGE + Wikidata convivem), filtro por categoria nova, `ContentPack` das novas categorias, conversão de erro em `DataSourceError`.
- **`tests/unit/quemSouEuDataSource.test.ts`** (ALTERAR/NOVO): mescla do pacote aberto e `Personagens Históricos`.
- **`tests/unit/desenhoUseCases.test.ts`** (ALTERAR): sorteio com `randomFn` injetado e exclusão de cartas usadas.
- **`tests/hooks/useMimicaViewModel.test.ts`** e **`tests/hooks/useQuizViewModel.test.ts`** (ALTERAR): injetar `randomFn` identidade para manter os testes atuais determinísticos + teste dedicado de embaralhamento.
- **Script**: o próprio script se autovalida (aborta com `exit 1`); idempotência conferida rodando 2× e verificando `git diff` vazio.
