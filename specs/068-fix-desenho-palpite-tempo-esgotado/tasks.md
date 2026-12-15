# ✅ Lista de Tarefas (`tasks.md`): fix-desenho-palpite-tempo-esgotado

- **Issue:** `#197`

- [x] **T001** Criar branch e artefatos Spec Kit em `specs/068-fix-desenho-palpite-tempo-esgotado/`
- [x] **T002** Validar `phaseEndsAt` expirado em `MemoryMultiplayerRoomService.submitDesenhoGuess` e `submitDesenhoGuessState`
- [x] **T003** Bloquear `handleChangeGuessDraft` e `handleSubmitGuess` quando tempo esgotado em `useDesenhoViewModel.ts`
- [x] **T004** Desabilitar `ExpressiveTextField` e `ExpressiveButton` no `guessDock` de `src/view/desenho.tsx`
- [x] **T005** Adicionar testes de regressão em `tests/` e executar `npm run check` com 0 violações
