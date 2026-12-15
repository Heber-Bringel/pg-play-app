# ✅ Lista de Tarefas (`tasks.md`): uc08-adedonha-duvida-animacoes

- **Input:** `specs/052-uc08-adedonha-duvida-animacoes/spec.md` e `specs/052-uc08-adedonha-duvida-animacoes/plan.md`
- **Issue:** `#149`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `tests` → `viewmodel` → `view`)

---

## Fase 1: Domínio Puro (`src/model/`)

- [x] **T001** Adicionar `doubtPlayerIds?: string[]` em `AdedonhaSubmission` (`src/model/entities/multiplayerSession.ts`)
- [x] **T002** Atualizar assinatura de `raiseDoubt(roomId, submissionId, playerId)` em `IMultiplayerRoomService` (`src/model/services/iMultiplayerRoomService.ts`)

---

## Fase 2: Infraestrutura & Banco (`src/infra/` e `supabase/migrations/`)

- [x] **T003** Implementar validação de auto-dúvida, voto único e manutenção de `doubtPlayerIds` no `MemoryMultiplayerRoomService` (`src/infra/services/memoryMultiplayerRoomService.ts`)
- [x] **T004** Criar migration `supabase/migrations/012_adedonha_raise_doubt_once.sql` com `doubt_user_ids`, validação em `adedonha_raise_doubt` e retorno em `adedonha_get_snapshot`
- [x] **T005** Atualizar `SupabaseMultiplayerRoomService` (`src/infra/services/supabaseMultiplayerRoomService.ts`) para mapear `doubt_user_ids` → `doubtPlayerIds` e validar/enviar `playerId` em `raiseDoubt` com fallback compatível

---

## Fase 3: Caso de Uso (`src/usecase/`)

- [x] **T006** Atualizar `IAdedonhaUseCases` e `AdedonhaUseCases.raiseDoubt(roomId, submissionId, playerId)` (`src/usecase/iAdedonhaUseCases.ts`, `src/usecase/adedonhaUseCases.ts`) validando `playerId`, impedindo auto-dúvida e bloqueando voto duplicado com `ValidationError`

---

## Fase 4: Testes Unitários da Regra de Negócio (`tests/unit/`)

- [x] **T007** Atualizar e ampliar `tests/unit/adedonhaUseCases.test.ts` cobrindo voto único e bloqueio de auto-dúvida

---

## Fase 5: Apresentação — ViewModel e Views (`src/viewmodel/` e `src/view/`)

- [x] **T008** Atualizar `useAdedonhaViewModel` (`src/viewmodel/useAdedonhaViewModel.ts`) com `reduceMotion`, atualização otimista de `doubtPlayerIds` e `handleRaiseDoubt` respeitando voto único
- [x] **T009** Atualizar `AdedonhaLobbySection` (`src/view/components/adedonhaLobbySection.tsx`) para exibir todas as `availableLetters` na escolha manual
- [x] **T010** Atualizar `AdedonhaFillingSection` (`src/view/components/adedonhaFillingSection.tsx`) com animação expressiva de roleta na abertura da letra e animação de impacto no alerta de `ADEDONHA!` (respeitando `reduceMotion`)
- [x] **T011** Atualizar `AdedonhaTallySection` (`src/view/components/adedonhaTallySection.tsx`) para 1 clique por jogador em respostas de outros (`"Dúvida registrada"`) e CTA contextual na última coluna da votação
- [x] **T012** Atualizar `AdedonhaSummarySection` (`src/view/components/adedonhaSummarySection.tsx`) removendo `"Ir para o Placar Final"` de `round_summary` e conectar props em `src/view/adedonha.tsx`

---

## Fase 6: Testes de Hook/Tela e Verificação (`tests/` e `npm run check`)

- [x] **T013** Atualizar `tests/hooks/useAdedonhaViewModel.test.ts` e `tests/mocks/adedonhaScreen.mock.test.tsx` cobrindo todos os critérios de aceite da Issue `#149`
- [x] **T014** Executar `npm run check` (`✅` aprovado com 0 violações) e realizar commits convencionais + PR seguindo `/commit-e-pr`
