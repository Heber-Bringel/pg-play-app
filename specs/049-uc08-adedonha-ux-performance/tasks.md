# ✅ Lista de Tarefas (`tasks.md`): uc08-adedonha-ux-performance

- **Input:** `specs/049-uc08-adedonha-ux-performance/spec.md` e `specs/049-uc08-adedonha-ux-performance/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `di` → `tests` → `viewmodel` → `view` → `app`)

---

## Fase 1: Domínio Puro (`src/model/`)

- [x] **T001** Estender `IMultiplayerRoomService` em `src/model/services/iMultiplayerRoomService.ts` com `removeAdedonhaPlayer` e `restartAdedonhaMatch`.

## Fase 2: Infraestrutura & Migration (`supabase/migrations/`, `src/infra/`)

- [x] **T002** Criar `supabase/migrations/010_adedonha_perf_rpcs.sql` com `adedonha_get_snapshot`, `adedonha_update_config`, `adedonha_remove_player`, `adedonha_spin_and_open`, `adedonha_submit_and_stop`, `adedonha_start_tally` (batch SQL sem N+1), `adedonha_judge_submission`, `adedonha_advance_tally`, `adedonha_advance_round` e `adedonha_restart_match`.
- [x] **T003** Implementar `removeAdedonhaPlayer` e `restartAdedonhaMatch` em `src/infra/services/memoryMultiplayerRoomService.ts`.
- [x] **T004** Atualizar `src/infra/services/supabaseMultiplayerRoomService.ts` com `adedonhaRoomCache`, `broadcast` `{ version, phase }`, version-gating em `subscribeToRoom`, e uso das RPCs da `010`/`004` com fallback seguro.

## Fase 3: Caso de Uso (`src/usecase/`)

- [x] **T005** Atualizar `src/usecase/iAdedonhaUseCases.ts` e `src/usecase/adedonhaUseCases.ts` com `removePlayer`, `restartMatch` e economia de roundtrip em `spinRoulette`.

## Fase 4: Apresentação — ViewModel e Views (`src/viewmodel/`, `src/view/`)

- [x] **T006** Atualizar `src/viewmodel/useAdedonhaViewModel.ts` com `pendingAction`, UI otimista + rollback, `secondsRemaining` via `phaseEndsAt`, `isLobbySettingsOpen`, `pinCopied`, `handleRemovePlayer` e `handleRestartMatch`.
- [x] **T007** Ajustar `src/view/components/multiplayerEntrySection.tsx` (proteção de `← Voltar` e `"Entrar com PIN"` em 1 linha).
- [x] **T008** Atualizar `src/view/adedonha.tsx` e `src/view/components/adedonhaLobbySection.tsx`, `adedonhaFillingSection.tsx`, `adedonhaTallySection.tsx` e `adedonhaSummarySection.tsx` conforme protótipo `09 · Adedonha Bíblica`.

## Fase 5: Testes, Verificação e Pull Request (`tests/`)

- [x] **T009** Atualizar e expandir testes em `tests/unit/adedonhaUseCases.test.ts`, `tests/unit/supabaseMultiplayerRoomService.test.ts`, `tests/hooks/useAdedonhaViewModel.test.ts`, `tests/mocks/adedonhaScreen.mock.test.tsx` e `tests/components/multiplayerEntryAndLobby.test.tsx`.
- [x] **T010** Executar `npm run check` e garantir **0 violações** (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`).
- [x] **T011** Realizar commits convencionais e abrir Pull Request vinculado à Issue `#141` sem incluir `docs/auditoria-ux-ui/`.
