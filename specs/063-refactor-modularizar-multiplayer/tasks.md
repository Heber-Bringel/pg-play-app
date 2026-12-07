# ✅ Lista de Tarefas (`tasks.md`): Modularização da Infraestrutura Supabase Multiplayer e da ViewModel do Cidade Dorme

- **Input:** `specs/063-refactor-modularizar-multiplayer/spec.md` e `specs/063-refactor-modularizar-multiplayer/plan.md`
- **Issue vinculada:** `#165`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `di` → `tests` → `viewmodel` → `tests` → `npm run check` → `/commit-e-pr`)
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Contratos Segregados no Domínio (`src/model/services/`)
*Objetivo: Extrair interfaces puras por responsabilidade sem qualquer dependência externa (`MODEL-DOMINIO-PURO`) e preservar 100% de retrocompatibilidade em `IMultiplayerRoomService`.*

- [x] **T001** Criar `src/model/services/iMultiplayerSessionService.ts` com `export interface IMultiplayerSessionService` (`ensureCredentials`, `ensureAuthenticatedUserId`, `rotateAnonymousUserId`, `getCachedUserId`, `getLocalPlayerId`, `wrapError`, `getActiveRoomId`, `setActiveRoomId`)
- [x] **T002** Criar `src/model/services/iAdedonhaRoomService.ts` com `export interface IAdedonhaRoomService` reunindo todos os métodos de Adedonha Bíblica (`UC08`)
- [x] **T003** Criar `src/model/services/iCidadeDormeRoomService.ts` com `export interface ICidadeDormeRoomService` reunindo todos os métodos de Cidade Dorme (`UC07`)
- [x] **T004** Criar `src/model/services/iDesenhoRoomService.ts` com `export interface IDesenhoRoomService` (plus `StartDesenhoTurnInput` e `SubmitDesenhoGuessResult`) para Desenho Relâmpago (`UC12`)
- [x] **T005** Atualizar `src/model/services/iMultiplayerRoomService.ts` para estender `IAdedonhaRoomService`, `ICidadeDormeRoomService` e `IDesenhoRoomService`, mantendo `getLocalPlayerId` e os reexports de `StartDesenhoTurnInput` e `SubmitDesenhoGuessResult`

---

## Fase 2: Infraestrutura Supabase Especializada (`src/infra/services/`)
*Objetivo: Quebrar `supabaseMultiplayerRoomService.ts` (4.151 linhas) em 4 serviços especializados + fachada enxuta, todos usando `implements I...Service` e sem imports `@/infra/*` cruzados.*

- [x] **T006** Criar `src/infra/services/supabaseMultiplayerSessionService.ts` (`export class SupabaseMultiplayerSessionService implements IMultiplayerSessionService`) encapsulando `SupabaseServiceConfig`, `resolveTemporaryAuthStorage`, `getClient`, `ensureCredentials`, `ensureAuthenticatedUserId`, `rotateAnonymousUserId`, `getLocalPlayerId`, `wrapError` e estado de `activeRoomId`
- [x] **T007** Criar `src/infra/services/supabaseAdedonhaRoomService.ts` (`export class SupabaseAdedonhaRoomService implements IAdedonhaRoomService`) com cache, mapeamento, RPCs, Postgres, Supabase Realtime e Cloudflare Realtime de Adedonha Bíblica
- [x] **T008** Criar `src/infra/services/supabaseCidadeDormeRoomService.ts` (`export class SupabaseCidadeDormeRoomService implements ICidadeDormeRoomService`) com cache, mapeamento, RPCs, Postgres, reconexão/coalescing, Supabase Realtime e Cloudflare Realtime de Cidade Dorme
- [x] **T009** Criar `src/infra/services/supabaseDesenhoRoomService.ts` (`export class SupabaseDesenhoRoomService implements IDesenhoRoomService`) com cache, deltas de canvas, RPCs, Postgres, Supabase Realtime e Cloudflare Realtime de Desenho Relâmpago
- [x] **T010** Refatorar `src/infra/services/supabaseMultiplayerRoomService.ts` para uma fachada enxuta (~160–220 linhas) `implements IMultiplayerRoomService` compondo `{ sessionService, adedonhaService, cidadeDormeService, desenhoService }` e preservando suporte opcional a `delegateService`

---

## Fase 3: Injeção de Dependências (`src/di/container.ts`)
*Objetivo: Montar os 4 serviços Supabase no único ponto autorizado a importar `@/infra/*`.*

- [x] **T011** Atualizar `src/di/container.ts` para instanciar `SupabaseMultiplayerSessionService`, `SupabaseAdedonhaRoomService`, `SupabaseCidadeDormeRoomService`, `SupabaseDesenhoRoomService` e injetá-los na fachada `SupabaseMultiplayerRoomService`, mantendo `MemoryMultiplayerRoomService` quando offline

---

## Fase 4: Testes Unitários da Infraestrutura (`tests/unit/`)
*Objetivo: Validar toda a camada de infraestrutura modularizada antes de refatorar a ViewModel.*

- [x] **T012** Atualizar `tests/unit/supabaseMultiplayerRoomService.test.ts` e `tests/unit/supabaseMultiplayerRoomService.desenho.test.ts` para utilizar o helper de composição dos 4 serviços com a fachada `SupabaseMultiplayerRoomService`
- [x] **T013** Criar `tests/unit/supabaseMultiplayerSessionService.test.ts` validando credenciais ausentes (`AuthError` lazy), compartilhamento de sessão anônima, rotação de usuário e `delegateService`, e executar a suíte de testes da infraestrutura (`npx jest tests/unit/supabaseMultiplayer`)

---

## Fase 5: Modularização da ViewModel do Cidade Dorme (`src/viewmodel/`)
*Objetivo: Quebrar `useCidadeDormeViewModel.ts` (1.284 linhas) em 3 sub-ViewModels coesos no padrão `[XState, XActions]` + orquestrador enxuto.*

- [x] **T014** Criar `src/viewmodel/useCidadeDormeRoomSyncViewModel.ts` (`[CidadeDormeRoomSyncState, CidadeDormeRoomSyncActions]`) com `runWithConnectionTimeout`, `acceptRoomSnapshot`, `applyRoomState`, subscrição realtime, remoção pelo moderador, `loading`, `error`, `confirmingExit`, `handleRetry` e saída segura (`handleRequestExit`, `handleCancelExit`, `handleExitArena`)
- [x] **T015** Criar `src/viewmodel/useCidadeDormeLobbyViewModel.ts` (`[CidadeDormeLobbyState, CidadeDormeLobbyActions]`) com `handleCreateRoom`, `handleJoinRoom`, `handleRemovePlayer`, `handleUpdateConfig`, `handleStartMatch`, modais de configurações/jogadores e cópia de PIN
- [x] **T016** Criar `src/viewmodel/useCidadeDormePhaseTimerViewModel.ts` (`[CidadeDormePhaseTimerState, CidadeDormePhaseTimerActions]`) com cronômetro `phaseEndsAt`, watchdog pós-expiração, auto-avanço noturno, destaque do amanhecer, narração automática + cleanup de áudio, sigilo e seleções (`isRoleVisible`, `isNightCardRevealed`, `hasSubmittedNightAction`, `selectedNightTargetId`, `selectedVoteTargetId`)
- [x] **T017** Refatorar `src/viewmodel/useCidadeDormeViewModel.ts` como orquestrador enxuto (~250–350 linhas) compondo os 3 sub-ViewModels e preservando todos os exports públicos (`CidadeDormeState`, `CidadeDormeActions`, `CidadeDormePendingAction`, `CidadeDormeTimelineStepId`, `CidadeDormeTimelineStep` e `useCidadeDormeViewModel`)

---

## Fase 6: Testes da ViewModel, Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM, cobertura >= 80% e rastreabilidade completa no GitHub.*

- [x] **T018** Criar `tests/hooks/useCidadeDormeSubViewModels.test.ts` e validar `tests/hooks/useCidadeDormeViewModel.test.ts` e `tests/mocks/cidadeDormeScreen.mock.test.tsx`
- [x] **T019** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) e `npm run test:coverage`, confirmando **0 violações** (com correção autorizada do prefixo `@/view/` em `scripts/check-arquitetura.mjs`) e cobertura `>= 80%`
- [x] **T020** Realizar commits convencionais, push da branch `refactor/063-modularizar-multiplayer` e abrir Pull Request para `develop` vinculado à Issue `#165` (`/commit-e-pr`)
