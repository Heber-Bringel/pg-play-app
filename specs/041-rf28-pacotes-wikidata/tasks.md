# ✅ Lista de Tarefas (`tasks.md`): Expandir Pacotes Não-Bíblicos via Wikidata (CC0) e IBGE (`RF28`)

- **Input:** `specs/041-rf28-pacotes-wikidata/spec.md` e `specs/041-rf28-pacotes-wikidata/plan.md`
- **Issue vinculada:** `#112`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `scripts` → `infra` → `usecase` → `di` → `tests` → `viewmodel` → `docs` → verificação)
- **Receitas do Harness:** `/nova-funcionalidade`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)

- [x] **T001** Em `src/model/entities/arenaChallenge.ts`, acrescentar `'Objetos' | 'Instrumentos Musicais' | 'Corpo Humano'` a `ForcaCategory` e `'Objetos' | 'Comidas'` a `MimicaCategory`.
- [x] **T002** Em `src/model/entities/quemSouEuCard.ts`, acrescentar `'Personagens Históricos'` a `QuemSouEuPack`.
- [x] **T003** Criar `src/model/datasources/iOpenContentDataSource.ts` com `export interface IOpenContentDataSource` (`listForcaPuzzles`, `listMimicaCards`, `listDesenhoCards`, `listQuizQuestions`, `listQuemSouEuCards`, todos `Promise<...[]>`), importando apenas `import type` de `@/model/entities/*`.

---

## Fase 2: Curadoria e Script Gerador (`scripts/`)

- [x] **T004** Criar `scripts/curadoria/pacotes-wikidata.mjs` com:
  - allowlist de QIDs (~30 por categoria-alvo de `RF-03`), cada entrada com `qid`, usos por jogo (`forca`, `mimica`, `desenho`, `qse`) e opcionais `labelOverride` / `hint`;
  - frases curadas de `Ações do Dia a Dia` (Mímica);
  - allowlists e templates do Quiz (países, elementos químicos, planetas, eventos históricos);
  - `BLOCKLIST` de termos impróprios.
- [x] **T004b** Baixar os resumos da Wikipédia `pt` dos QIDs para `scripts/curadoria/cache/wikipedia-resumos.json` (modo `--atualizar-cache`) e escrever as dicas autorais da Forca e do Quem Sou Eu? a partir deles.
- [x] **T004c** Aplicar o critério “encenável só com o corpo” às cartas da Mímica na curadoria (≤ 4 palavras, ações/coisas concretas).
- [x] **T005** Criar `scripts/importar-pacotes-wikidata.mjs`: SPARQL em lote (`VALUES`, ≤ 100 QIDs, timeout 30 s, `User-Agent` genérico) + IBGE (estados/regiões); normalização de rótulos; geração dos itens por jogo; PRNG semeado por QID para o Quiz; validação estrita (`RF-02`, `RF-02b` anti-cópia da Wikipédia, `RF-02c` Mímica encenável) abortando com `exit 1` sem gravar; emissão determinística (`\n`, ordem estável) com cabeçalho de fonte/licença.
- [x] **T006** Executar o script 2×, revisar manualmente o conteúdo gerado (qualidade e adequação ao público familiar) e confirmar idempotência (`git diff` vazio na 2ª execução).

---

## Fase 3: Infraestrutura (`src/infra/`)

- [x] **T007** Gerar `src/infra/datasources/memoryOpenContentDataSource.ts` (saída de T005/T006): arrays `OPEN_*` readonly + `export class MemoryOpenContentDataSource implements IOpenContentDataSource` com cópias defensivas e `DataSourceError`.
- [x] **T008** Atualizar `src/infra/datasources/memoryGameCatalogDataSource.ts`: aceitar `IOpenContentDataSource` (fábrica `withExternalContent({ ibge, openContent })`, mantendo `withIbgeLocalidades`); mesclar/deduplicar em `listForcaPuzzles`, `listMimicaCards`, `listDesenhoCards` e `listQuizQuestions` (manual → IBGE → Wikidata); adicionar os 5 novos `ContentPack` (Forca ×3, Mímica ×2); revisar as cartas não-bíblicas manuais da Mímica fora do critério encenável (ex.: `Rei Leão`), sem tocar no pacote `Bíblico`.
- [x] **T009** Atualizar `src/infra/datasources/memoryQuemSouEuDataSource.ts`: aceitar `IOpenContentDataSource` opcional e mesclar/deduplicar por nome normalizado.

---

## Fase 4: Caso de Uso e Injeção de Dependências (`src/usecase/` e `src/di/`)

- [x] **T010** Atualizar `src/usecase/desenhoUseCases.ts`: `randomFn: () => number = Math.random` como parâmetro opcional do construtor; sortear a 1ª carta e as seguintes entre as não usadas.
- [x] **T011** Atualizar `src/di/container.ts`: instanciar `MemoryOpenContentDataSource` e injetá-lo no catálogo e no `MemoryQuemSouEuDataSource`.

---

## Fase 5: Testes (`tests/`)

- [x] **T012** Criar `tests/unit/openContentSnapshot.test.ts` (integridade, anti-vazamento, `BLOCKLIST`, Mímica encenável, ≥ 25 por categoria, Quiz bem-formado e com `correctKey` distribuído).
- [x] **T013** Criar `tests/unit/gameCatalogOpenContent.test.ts` (mescla, deduplicação com prioridade, novas categorias e `ContentPack`, `DataSourceError`).
- [x] **T014** Cobrir a mescla do Quem Sou Eu? e o pacote `Personagens Históricos`.
- [x] **T015** Atualizar os testes do `DesenhoUseCases` com `randomFn` injetado (sorteio e exclusão das usadas).

---

## Fase 6: Apresentação — ViewModels (`src/viewmodel/`)

- [x] **T016** `useForcaViewModel.ts`: acrescentar as 3 novas categorias em `ALL_FORCA_CATEGORIES`.
- [x] **T017** `useMimicaViewModel.ts`: acrescentar `Objetos` e `Comidas` em `ALL_MIMICA_CATEGORIES`; exportar `shuffleDeck` e embaralhar ao carregar/trocar pacotes com `randomFn` injetável (parâmetro opcional final).
- [x] **T018** `useQuizViewModel.ts`: embaralhar perguntas ao carregar/trocar pacotes com `randomFn` injetável.
- [x] **T019** `useQuemSouEuViewModel.ts`: acrescentar `Personagens Históricos` em `ALL_QUEM_SOU_EU_PACKS`.
- [x] **T020** Ajustar `tests/hooks/` de Mímica e Quiz para injetar `randomFn` determinístico e adicionar teste de embaralhamento.

---

## Fase 7: Documentação (`docs/`)

- [x] **T021** Criar `docs/fontes-de-conteudo.md` (Wikidata CC0 1.0, IBGE Dados Abertos, curadoria própria; como regenerar) e atualizar `docs/jogos/*.md` dos 5 jogos com os novos pacotes e créditos.

---

## Fase 7b: Rodada 2 — mais categorias e ~50 itens por categoria

- [x] **T024** Tipos, chips (`ContentPack`), arrays `ALL_*` e serviços do Desenho com `Natureza` (Forca), `Brincadeiras` (Mímica), `Transportes` (Desenho) e `Natureza e Animais` (Quiz).
- [x] **T025** Curadoria `scripts/curadoria/pacotes-wikidata-ampliacao.mjs` (~600 itens) + `CLASSE_ANIMAL` para o Quiz; cache incremental (`--atualizar-cache`, `--tudo`).
- [x] **T026** Gerar, revisar manualmente e validar com mínimo de 45 por categoria; atualizar testes e `docs/jogos/`.

## Fase 8: Verificação e Pull Request

- [x] **T022** Executar `npm run check` com **0 violações** (arquitetura, Design System, `tsc`, `jest`).
- [ ] **T023** Commits convencionais por camada e PR para `develop` com `Closes #112`, `specs/041-rf28-pacotes-wikidata/` e Milestone `v0.2.0` (`/commit-e-pr`) — **somente quando o usuário pedir**.
