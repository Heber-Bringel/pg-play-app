# Tarefas de Implementação: Melhorias no Jogo da Forca (Proposta v2 · Issue #111)

- **Feature ID:** `037-uc05-forca-melhorias-ihc`
- **Issue:** `#111`
- **Ordem:** De dentro para fora (`viewmodel` → `view/components` → `view` → `tests` → `check`).

---

## Fase 1 — ViewModel (`src/viewmodel/`)
- [x] **T001** Atualizar `src/viewmodel/useForcaViewModel.ts`:
  - Incluir `'setup'` em `ForcaPhase` e iniciar a sessão em `'setup'`.
  - Adicionar ação `handleStartMatch` (`'setup'` → `'pass-turn'`).
  - Implementar fluxo justo de troca de palavra (1 troca por equipe): `confirmingSwap`, `remainingSwapsForCurrentTeam`, `canSwapWord`, `handleRequestSwapWord`, `handleCancelSwapWord`, `handleConfirmSwapWord` (descarta palavra atual, sorteia próxima do `freshDeck`, zera tentativas/letras e registra uso da troca para `currentTeam.id`).
  - Expor `sortedTeams` (ordenado por `score` decrescente), `nextTeamName` e `isLastTurn` para enriquecer o `word-result`.

## Fase 2 — Componente `HangmanFigure` (`src/view/components/`)
- [x] **T002** Atualizar `src/view/components/hangmanFigure.tsx`:
  - Exibir na legenda do estado normal o formato unificado `X/Y erros · Z restantes` (ou `1 restante`), mantendo o estado crítico (`Última tentativa!` / `Últimas 2 tentativas!`) e o estado esgotado (`X/Y erros`).

## Fase 3 — Tela da Forca (`src/view/forca.tsx`)
- [x] **T003** Implementar fase `'setup'` (`00 · Configurar Partida`) conforme Proposta v2:
  - TopBar limpa (`Sair` + `Jogo da Forca` / `Configurar partida`), cards de Pacotes e Parâmetros com `ExpressiveChip` e CTA `Começar Partida`.
- [x] **T004** Implementar fase `'pass-turn'` (`01 · Passa-Celular`) limpa conforme Proposta v2:
  - TopBar limpa (`Sair` + `Jogo da Forca`), card centralizado com inicial da equipe, `ExpressiveTag` `Passa-Celular · Rodada X de Y`, destaque do nome da equipe e CTA `Estou Pronto!`.
- [x] **T005** Refatorar fase `'playing'` (`02/03/07`) e `ConfirmModal` de troca (`04`):
  - TopBar sem pills (`Sair` + equipe/rodada + `ExpressiveButton` `icon` `refresh` 48 dp).
  - Card único com 1 `ExpressiveTag` (Categoria), Dica centralizada, `HangmanFigure` oficial e slots adaptativos para palavras longas/compostas (`wordGroups`).
  - Teclado `LetterKey` ancorado embaixo sem botão `Reiniciar Palavra`.
  - `ConfirmModal` de troca de palavra com regra de 1 troca por equipe.
- [x] **T006** Refatorar fase `'word-result'` (`05/06`):
  - Card Hero de Vitória (`ExpressiveTag` `success`, palavra em `font.display`, `+X pts` em `font.title`, breakdown em linha) e Derrota (`ExpressiveTag` `error`, `HangmanFigure` 6/6, palavra em `font.display`).
  - Card `Placar Parcial` com destaque `card.borderLeader` + `ExpressiveTag` `Líder` para o líder.
  - CTA Jumbo indicando `Passar para <Próxima Equipe>` (ou `Ver Placar Final` no último turno).

## Fase 4 — Testes Automatizados (`tests/`)
- [x] **T007** Atualizar e expandir `tests/components/hangmanFigure.test.tsx` para cobrir a nova legenda unificada (`X/Y erros · Z restantes`).
- [x] **T008** Atualizar e expandir `tests/hooks/useForcaViewModel.test.ts` para cobrir: fase inicial `'setup'` → `handleStartMatch`, regra de 1 troca por equipe (`handleRequestSwapWord` / `handleConfirmSwapWord` / `canSwapWord`), `sortedTeams`, `nextTeamName` e `isLastTurn`.
- [x] **T009** Atualizar e expandir `tests/mocks/forcaScreen.mock.test.tsx` para cobrir o novo fluxo completo (`setup` → `pass-turn` → `playing` → modal de troca → `word-result` com placar parcial).

## Fase 5 — Verificação Final
- [x] **T010** Executar `npm run check` (`check-arquitetura` + `tsc --noEmit` + `jest`) e garantir **0 violações e 0 erros**.
