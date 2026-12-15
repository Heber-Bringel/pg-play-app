# Tarefas 076 — Correção da Issue #194 (de dentro para fora)

- [x] **T01 (Git + Spec Kit):** Criar branch `fix/194-adedonha-perda-respostas` a partir de `origin/develop` e criar `spec.md`, `plan.md` e `tasks.md`.
- [x] **T02 (`model` + `roomTypes`):** Atualizar `src/model/entities/multiplayerSession.ts`, `src/model/services/iAdedonhaRoomService.ts` e `cloudflare/realtime-signaling/src/roomTypes.ts`.
- [x] **T03 (`cloudflare`):** Implementar classificação autoritativa O(N), janela de graça de 3s, trava `tallyLocked`, `reason: 'timeout'` em `adedonhaEngine.ts` e presença em memória em `multiplayerRoomDO.ts`.
- [x] **T04 (`infra`):** Atualizar `cloudflareMultiplayerRoomService.ts` e `memoryMultiplayerRoomService.ts` com paridade completa.
- [x] **T05 (`usecase`):** Atualizar `iAdedonhaUseCases.ts` e `adedonhaUseCases.ts` (`startTimeOutCountdown`, remoção de `GET` redundante).
- [x] **T06 (`viewmodel`):** Atualizar `useAdedonhaViewModel.ts` (envio imediato, 1 retry automático, `handleRetrySubmitAnswers`, `missingTallyPlayers`, `submittedPlayersCount` e `useMemo`).
- [x] **T07 (`view`):** Atualizar `adedonha.tsx`, `adedonhaLobbySection.tsx`, `adedonhaFillingSection.tsx` e `adedonhaTallySection.tsx`.
- [x] **T08 (`tests`):** Atualizar testes afetados e criar suíte de regressão (5 jogadores, corrida `startTally`, janela de 3s, falha+reenvio e presença).
- [x] **T09 (`verificação`):** Executar `npm run check` com 0 erros.
