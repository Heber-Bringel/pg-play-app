# ✅ Lista de Tarefas (`tasks.md`): ds-componentes-dedicados-gamecard

- **Input:** `specs/065-ds-componentes-dedicados-gamecard/spec.md` e `specs/065-ds-componentes-dedicados-gamecard/plan.md`
- **Issue:** `#140`

---

## Fase 1: Prototipação no Figma

- [x] **T001** Criar página `15 · Issue #140 · Componentes Dedicados (Protótipo)` no Figma com componentes reutilizáveis (`RankingTeamRow`, `EmptyStateCard`, `StatusBannerCard`, `QuizQuestionCard`) e comparativo HOJE vs DEPOIS

## Fase 2: Novos Componentes Dedicados (`src/view/components/`)

- [x] **T002** Criar `src/view/components/rankingTeamRow.tsx`
- [x] **T003** Criar `src/view/components/emptyStateCard.tsx`
- [x] **T004** Criar `src/view/components/statusBannerCard.tsx`
- [x] **T005** Criar `src/view/components/quizQuestionCard.tsx`

## Fase 3: Substituição de Usos Reciclados de `GameCard` (`src/view/`)

- [x] **T006** Atualizar `src/view/scoreboard.tsx` (`RankingTeamRow`, `EmptyStateCard` com `"Escolher Jogo"`, `StatusBannerCard`)
- [x] **T007** Atualizar `src/view/index.tsx`, `src/view/teams.tsx` e `src/view/welcome.tsx`
- [x] **T008** Atualizar `src/view/quiz.tsx` (`QuizQuestionCard`, `EmptyStateCard`, `StatusBannerCard`)
- [x] **T009** Atualizar `src/view/mimica.tsx`, `src/view/forca.tsx` e `src/view/components/forcaResultSection.tsx`
- [x] **T010** Atualizar `src/view/termometro.tsx`, `src/view/versiculo.tsx`, `src/view/quem-sou-eu.tsx`, `src/view/desenho.tsx` e `src/view/components/desenhoLobbySection.tsx`

## Fase 4: Documentação, Testes e Verificação

- [x] **T011** Atualizar `design-system/04-componentes/card-de-jogo.md`
- [x] **T012** Adicionar testes dos 4 componentes em `tests/components.test.tsx`
- [x] **T013** Atualizar `tests/mocks/scoreboardScreen.mock.test.tsx` e `tests/mocks/quizScreen.mock.test.tsx`
- [x] **T014** Verificar que `GameCard` só existe em `gameCard.tsx`, `index.tsx` e `multiplayerEntrySection.tsx`
- [x] **T015** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest --passWithNoTests`) com **0 violações**
