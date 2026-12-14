# ✅ Lista de Tarefas (`tasks.md`): Remoção do Termômetro de Pedidos (`UC11`)

- **Input:** `specs/083-uc11-remover-termometro/spec.md` e `plan.md`
- **Ordem:** por ser uma remoção, o código sai de fora para dentro (quem consome sai antes do que é consumido), para o `tsc` não quebrar entre commits.
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`
- **Issue:** `#239` · **Aprovação humana:** ✅ concedida em 2026-12-14

---

## Fase 1: Testes

- [x] **T001** `tests/unit/pgPlayUseCases.hub.test.ts`: esperar 8 jogos sem `termometro` e busca por "termometro" vazia; mesmas contagens em `tests/hooks/useHubViewModel.test.ts` (deve falhar antes da Fase 2)
- [x] **T002** Remover `useTermometroViewModel.test.ts`, `termometroUseCases.test.ts` e `termometroScreen.mock.test.tsx`
- [x] **T003** `tests/components.test.tsx`: tirar `(UC11, RF39)` da descrição, mantendo o caso

## Fase 2: Código (`src/`)

- [x] **T004** Catálogo: remover a entrada `termometro` de `memoryGameCatalogDataSource.ts`
- [x] **T005** Remover `src/app/termometro.tsx` e `src/view/termometro.tsx` juntos
- [x] **T006** Remover `src/viewmodel/useTermometroViewModel.ts`
- [x] **T007** `src/di/container.ts`: remover imports e export `termometroUseCases`
- [x] **T008** Remover `iTermometroUseCases.ts` e `termometroUseCases.ts`
- [x] **T009** Remover `src/model/entities/termometro.ts` e limpar `MinigameRoute` e `MinigameIconName` em `minigame.ts`

## Fase 3: Site

- [x] **T010** `site/index.html`: meta description, contagens "9 jogos", marquee, chip e card; remover `termometro.webp`
- [x] **T011** `site/privacidade.html` (versão 1.4) e `site/termos.html` (versão 1.3), com nova data
- [x] **T012** `tests/unit/siteIntegrity.test.ts`: atualizar a lista de jogos

## Fase 4: Documentação

- [x] **T013** Requisitos: remover `UC11`, `RF38`–`RF40`, `RNF12`, ator, diagrama e matriz; registrar a remoção na versão 1.5.0
- [x] **T014** Remover `docs/jogos/termometro-de-pedidos.md` e sua seção em `docs/jogos/README.md`
- [x] **T015** `design-system/`: ajustar a redação listada no `plan.md`, sem alterar valores
- [x] **T016** Spec 019: adicionar a nota de supersessão

## Fase 5: Verificação e entrega

- [x] **T017** Busca final por referências (`CS-01`) e `npm run check` com 0 violações
- [ ] **T018** Commits convencionais por camada e PR para `develop` via `/commit-e-pr` (`Closes #239`)
