# ✅ Lista de Tarefas (`tasks.md`): Nível de Dificuldade na Forca e no Quiz (`RF29`)

- **Input:** `specs/042-rf29-nivel-dificuldade/spec.md` e `plan.md`
- **Issue vinculada:** `#121`
- **Ordem de Execução Obrigatória:** `model` → `scripts`/`infra` → `usecase` → `tests` → `viewmodel` → Figma → `view` → `docs` → verificação
- **Pré-requisito:** branch criada a partir de `feat/041-rf28-pacotes-wikidata` (PR `#120`); o PR desta spec só deve ser aberto depois do merge do `#120`.

---

## Fase 1: Domínio (`src/model/`)
- [x] **T001** Criar `src/model/entities/difficulty.ts` (`ContentDifficulty`, `DifficultyFilter`, `DIFFICULTY_FILTER_OPTIONS`).
- [x] **T002** Adicionar `difficulty` em `ForcaPuzzle`/`QuizQuestion` (`arenaChallenge.ts`) e em `ForcaSettings`/`QuizSettings` + `DEFAULT_MATCH_SETTINGS` (`matchSettings.ts`, padrão `'misto'`).

## Fase 2: Conteúdo classificado (`scripts/` e `src/infra/`)
- [x] **T003** Classificar à mão os itens manuais de Forca e Quiz em `memoryGameCatalogDataSource.ts`.
- [x] **T004** `importar-pacotes-ibge.mjs`: emitir `difficulty` (capitais brasileiras e lista curada de países conhecidos = `facil`; demais = `dificil`) e regenerar.
- [x] **T005** Curadoria Wikidata: campo `nivel` nos conceitos da Forca e nos itens/templates do Quiz; gerador emite `difficulty`, valida o valor e exige ≥ 15 itens por nível; regenerar e revisar.

## Fase 3: Caso de Uso (`src/usecase/`)
- [x] **T006** `IPgPlayUseCases`/`PgPlayUseCases`: parâmetro `difficulty` em `listForcaPuzzles`/`listQuizQuestions`, validação de nível e de combinação vazia; `updateForcaSettings`/`updateQuizSettings` aceitam e validam `difficulty`.

## Fase 4: Testes de regra e dados (`tests/`)
- [x] **T007** Testes do Use Case (filtro, misto, inválido, vazio, settings).
- [x] **T008** Testes de persistência (configuração antiga → `misto`) e de snapshot (níveis válidos, ≥ 15 por nível).

## Fase 5: ViewModels (`src/viewmodel/`)
- [x] **T009** `useForcaViewModel` e `useQuizViewModel`: `state.difficulty`, `actions.handleSelectDifficulty`, carregar o nível salvo, recarregar/embaralhar o baralho e exibir aviso de combinação vazia.
- [x] **T010** Testes dos hooks.

## Fase 6: Protótipo e View (`Figma` → `src/view/`)
- [x] **T011** Prototipar no Figma (`pg-play-app`, página `07 · Issue #121`, node `74-65`) a fileira “Nível de dificuldade” nas telas de parâmetros da Forca e do Quiz (aprovado pelo usuário: “pode dar prosseguimento de tudo”).
- [x] **T012** `src/view/forca.tsx` e `src/view/quiz.tsx`: fileira de `ExpressiveChip` com `accessibilityLabel` “Nível …”; testes de tela/mocks.

## Fase 7: Documentação
- [x] **T013** Atualizar `RF29` em `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `docs/jogos/jogo-da-forca.md` e `docs/jogos/quiz-relampago.md`.

## Fase 8: Verificação e Pull Request
- [x] **T014** `npm run check` com **0 violações**.
- [ ] **T015** Commits convencionais e PR para `develop` com `Closes #121` — **somente quando o usuário pedir**.
