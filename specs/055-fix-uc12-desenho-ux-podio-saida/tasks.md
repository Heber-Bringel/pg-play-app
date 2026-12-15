# Tarefas 055 — Issue #154 (`Desenho Relâmpago — UC12`)

- [x] **T001 (Model):** Adicionar `expectedPhase?: DesenhoPhase` em `StartDesenhoTurnInput` (`src/model/services/iMultiplayerRoomService.ts`).
- [x] **T002 (SQL):** Criar `supabase/migrations/013_desenho_guards_and_leave.sql` com `desenho_start_turn` (`p_expected_phase` + `CONFLICT_PHASE`) e `desenho_leave_room(p_room_id uuid)`.
- [x] **T003 (Infra Memory):** Atualizar `startDesenhoTurn` e `leaveDesenhoRoom` em `src/infra/services/memoryMultiplayerRoomService.ts`.
- [x] **T004 (Infra Supabase):** Atualizar `startDesenhoTurn`, `leaveDesenhoRoom` e tornar `broadcastDesenhoUpdate` não bloqueante em `src/infra/services/supabaseMultiplayerRoomService.ts`.
- [x] **T005 (UseCase):** Validar fase em `startMatch` e `advanceTurn` (`ConflictError` + `expectedPhase`) em `src/usecase/desenhoUseCases.ts`.
- [x] **T006 (ViewModel):** Implementar `pendingAction`, `pendingActionRef`, limpeza/atualização otimista e saída imediata + unmount cleanup em `src/viewmodel/useDesenhoViewModel.ts`.
- [x] **T007 (Config & View Components):** Atualizar `app.json`, criar `src/view/components/desenhoPodiumSection.tsx` e atualizar `src/view/components/desenhoLobbySection.tsx`.
- [x] **T008 (View):** Atualizar `src/view/desenho.tsx` (dock de palpite acima do teclado, `onSubmitEditing`, botões com feedback de progresso e `DesenhoPodiumSection`).
- [x] **T009 (Tests):** Atualizar/criar testes em `tests/` cobrindo todos os cenários de regressão.
- [x] **T010 (Check):** Executar `npm run check` com 0 violações.
