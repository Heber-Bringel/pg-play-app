# Tarefas 077 — Correção da Issue #189 (de dentro para fora)

- [x] **T01 (Git + Spec Kit):** Atualizar `develop`, criar branch `fix/189-adedonha-tempo-minimo-grito` e criar `spec.md`, `plan.md` e `tasks.md`.
- [x] **T02 (`model` + `roomTypes`):** Adicionar `ADEDONHA_MIN_STOP_ELAPSED_SECONDS = 15` e `stopAvailableAt?: string | null`.
- [x] **T03 (`cloudflare`):** Implementar `stopAvailableAt` e bloqueio antes dos 15s em `adedonhaEngine.ts`.
- [x] **T04 (`infra`):** Atualizar `memoryMultiplayerRoomService.ts` com paridade completa.
- [x] **T05 (`usecase`):** Atualizar `adedonhaUseCases.ts` (`startStopCountdown` com validação de tempo mínimo e preservação em corrida).
- [x] **T06 (`viewmodel`):** Atualizar `useAdedonhaViewModel.ts` (`stopLockSecondsRemaining`, `lostStopRaceWinner`, `incompleteColumnsOnStop`).
- [x] **T07 (`view`):** Atualizar `adedonha.tsx` e `adedonhaFillingSection.tsx`.
- [x] **T08 (`tests`):** Atualizar testes existentes e adicionar regressão da #189.
- [x] **T09 (`verificação`):** Executar `npm run check` e `npm run typecheck` em `cloudflare/realtime-signaling/` com 0 erros.
