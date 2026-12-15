# 🏗️ Plano de Implementação Técnica (`plan.md`): Modularização da Infraestrutura Supabase Multiplayer e da ViewModel do Cidade Dorme

- **Branch:** `refactor/063-modularizar-multiplayer`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/063-refactor-modularizar-multiplayer/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#165`

---

## 1. Resumo Técnico

Refatoração estrutural pura nas camadas `model`, `infra`, `di` e `viewmodel`, mantendo 100% intactos os contratos públicos (`IMultiplayerRoomService`, `CidadeDormeState`, `CidadeDormeActions`) e o comportamento em runtime. Inclui ainda a correção pontual autorizada pelo usuário na regra `VIEWMODEL-IMPORT-PROIBIDO` de `scripts/check-arquitetura.mjs` (`@/view` → `@/view/`) para evitar falso positivo sobre composição legítima entre `@/viewmodel/*`. Na infraestrutura (`src/infra/services/`), adotamos a **Opção A (Purismo MVVM)**: extraímos 4 contratos especializados em `src/model/services/` (`IMultiplayerSessionService`, `IAdedonhaRoomService`, `ICidadeDormeRoomService`, `IDesenhoRoomService`), implementamos 4 classes concretas correspondentes usando `implements` e reduzimos `SupabaseMultiplayerRoomService` a uma fachada composta via injeção de dependências em `src/di/container.ts` (com fallback interno opcional para uso direto via construtor com `SupabaseServiceConfig` em testes existentes ou novos). Na apresentação lógica (`src/viewmodel/`), quebramos `useCidadeDormeViewModel.ts` em 3 sub-ViewModels seguindo o contrato `[XState, XActions]` (`useCidadeDormeRoomSyncViewModel`, `useCidadeDormeLobbyViewModel`, `useCidadeDormePhaseTimerViewModel`) orquestrados por `useCidadeDormeViewModel`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF` e cenários *Dado/Quando/Então* vinculados à Issue `#165`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem exclusivamente em `src/model/services/`, `src/infra/services/`, `src/di/container.ts` e `src/viewmodel/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/` e `src/view/` não são modificados; a navegação permanece exclusiva em `src/viewmodel/` e nenhum arquivo de `src/view/` é afetado.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `Service` e `UseCases`).
- [x] **Artigo II (Isolamento de Infraestrutura)**: Somente `src/di/container.ts` (e os testes em `tests/`) importará de `@/infra/*`; nenhuma classe em `src/infra/services/` importa outra classe de `@/infra/*` — toda colaboração ocorre via interfaces `I...Service` de `@/model/services/`.
- [x] **Artigo III (Design System)**: Sem alterações visuais nem valores literais em `src/view/`.
- [x] **Artigo IV (Testabilidade Offline e Convenções)**: `MemoryMultiplayerRoomService` continua operando offline via `src/di/container.ts`; zero `any`, zero imports relativos (`./` ou `../`), todas as ViewModels seguem `useXViewModel(...): [XState, XActions]`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  └─ services/
│     ├─ iMultiplayerSessionService.ts   # export interface IMultiplayerSessionService (credenciais, auth anônima, wrapError, client)
│     ├─ iAdedonhaRoomService.ts         # export interface IAdedonhaRoomService (UC08)
│     ├─ iCidadeDormeRoomService.ts      # export interface ICidadeDormeRoomService (UC07)
│     ├─ iDesenhoRoomService.ts          # export interface IDesenhoRoomService + StartDesenhoTurnInput + SubmitDesenhoGuessResult (UC12)
│     └─ iMultiplayerRoomService.ts      # extends IAdedonhaRoomService, ICidadeDormeRoomService, IDesenhoRoomService (+ getLocalPlayerId)
├─ infra/
│  └─ services/
│     ├─ supabaseMultiplayerSessionService.ts   # implements IMultiplayerSessionService (auth anônima, storage, client, canais/wrapError)
│     ├─ supabaseAdedonhaRoomService.ts         # implements IAdedonhaRoomService (recebe IMultiplayerSessionService + IRealtimeChannelService?)
│     ├─ supabaseCidadeDormeRoomService.ts      # implements ICidadeDormeRoomService (recebe IMultiplayerSessionService + IRealtimeChannelService?)
│     ├─ supabaseDesenhoRoomService.ts          # implements IDesenhoRoomService (recebe IMultiplayerSessionService + IRealtimeChannelService?)
│     └─ supabaseMultiplayerRoomService.ts      # Fachada enxuta (~160–220 linhas) implements IMultiplayerRoomService
├─ di/
│  └─ container.ts                              # Instancia os 4 serviços Supabase e injeta na fachada SupabaseMultiplayerRoomService
└─ viewmodel/
   ├─ useCidadeDormeRoomSyncViewModel.ts        # [CidadeDormeRoomSyncState, CidadeDormeRoomSyncActions]
   ├─ useCidadeDormeLobbyViewModel.ts           # [CidadeDormeLobbyState, CidadeDormeLobbyActions]
   ├─ useCidadeDormePhaseTimerViewModel.ts      # [CidadeDormePhaseTimerState, CidadeDormePhaseTimerActions]
   └─ useCidadeDormeViewModel.ts                # Orquestrador (~250–350 linhas) mantendo CidadeDormeState e CidadeDormeActions intactos
```

### Detalhamento de Dependências sem Violação de `DI-ISOLAMENTO-INFRA`
1. **Como os sub-serviços compartilham `SupabaseClient`, `ensureAuthenticatedUserId()`, `rotateAnonymousUserId()` e `wrapError()` sem importar `@/infra/` entre si:**
   - `IMultiplayerSessionService` (em `src/model/services/iMultiplayerSessionService.ts`) define o contrato de sessão e utilitários agnósticos ao domínio do Supabase:
     - Nota sobre **Artigo II / Domínio Puro (`MODEL-DOMINIO-PURO`)**: `src/model/` **não pode** importar `@supabase/supabase-js`! Portanto, `IMultiplayerSessionService` em `src/model/services/` expõe apenas tipos puros de TypeScript (`ensureCredentials(): void`, `ensureAuthenticatedUserId(): Promise<string>`, `rotateAnonymousUserId(): Promise<string>`, `getCachedUserId(): string | null`, `getLocalPlayerId(roomId?: string): Promise<string | null>`, `wrapError(err: unknown, fallbackMessage: string): never`, `getActiveRoomId(): string | null`, `setActiveRoomId(roomId: string | null): void`).
     - Como `SupabaseAdedonhaRoomService`, `SupabaseCidadeDormeRoomService` e `SupabaseDesenhoRoomService` (todos na camada `src/infra/services/`) precisam do `SupabaseClient` tipado para acessar `.from(...)`, `.rpc(...)` e `.channel(...)`, há duas formas 100% conformes:
       1. Cada sub-serviço recebe `sessionService: IMultiplayerSessionService` e `clientFactory: () => SupabaseClient` (ou `customClient?: SupabaseClient` + `config: SupabaseServiceConfig` criando/reutilizando `createClient` se não injetado — mas **compartilhar o mesmo `SupabaseClient` e `activeChannels` via uma função `getClient: () => SupabaseClient` injetada pelo `src/di/container.ts`** evita criar 3 instâncias de `SupabaseClient` em produção e permite compartilhar o mesmo `fake.client` nos testes sem que `src/model/` importe `@supabase/supabase-js`).
       2. Exemplo limpo no `src/di/container.ts`:
          ```ts
          const sessionService = new SupabaseMultiplayerSessionService({ supabaseUrl, supabaseAnonKey });
          const getSupabaseClient = () => sessionService.getClient();
          const adedonhaService = new SupabaseAdedonhaRoomService(sessionService, getSupabaseClient, cloudflareRealtimeClient);
          const cidadeDormeService = new SupabaseCidadeDormeRoomService(sessionService, getSupabaseClient, cloudflareRealtimeClient);
          const desenhoService = new SupabaseDesenhoRoomService(sessionService, getSupabaseClient, cloudflareRealtimeClient);
          const multiplayerRoomService = new SupabaseMultiplayerRoomService(
            { sessionService, adedonhaService, cidadeDormeService, desenhoService }
          );
          ```
       - Isso garante:
         - `src/model/services/iMultiplayerSessionService.ts` tem **0 imports externos** (`MODEL-DOMINIO-PURO` OK).
         - Nenhum arquivo em `src/infra/services/` importa `@/infra/*` (`DI-ISOLAMENTO-INFRA` OK).
         - Um único `SupabaseClient` e cache de `cachedUserId` são compartilhados em produção e nos testes!
         - Cada classe em `src/infra/services/` declara `implements I...Service` (`INFRA-IMPLEMENTS` OK).

2. **Separação dos 3 sub-ViewModels de Cidade Dorme (`src/viewmodel/`):**
   - `useCidadeDormeRoomSyncViewModel.ts`: gerencia `room`, `currentPlayerId`, `loading`, `error`, `confirmingExit`, `runWithConnectionTimeout`, `acceptRoomSnapshot` (incluindo detecção de remoção pelo moderador e controle de `lastVersionRef`/`lastRoomIdRef`), `applyRoomState`, `subscribeToRoom`, `handleRequestExit`, `handleCancelExit`, `handleExitArena`, `handleRetry`.
   - `useCidadeDormeLobbyViewModel.ts`: gerencia `isPlayersModalVisible`, `isLobbySettingsOpen`, `pinCopied`, `handleCreateRoom`, `handleJoinRoom`, `handleRemovePlayer`, `handleUpdateConfig`, `handleOpenLobbySettings`, `handleCloseLobbySettings`, `handleOpenPlayersModal`, `handleClosePlayersModal`, `handleCopyPin`, `handleStartMatch` (recebendo callbacks de `RoomSync` e estado `pendingAction` compartilhado).
   - `useCidadeDormePhaseTimerViewModel.ts`: gerencia `secondsRemaining`, `isRoleVisible`, `isNightCardRevealed`, `isDawnHighlightActive`, `hasSubmittedNightAction`, `selectedNightTargetId`, `selectedVoteTargetId`, `reduceMotion`, cronômetro `phaseEndsAt`, watchdog pós-expiração, auto-avanço noturno do anfitrião, narração automática por fase + cleanup de áudio e handlers de seleção/sigilo (`handleToggleRoleVisibility`, `handleToggleNightCardVisibility`, `handleHideNightCard`, `handleSelectNightTarget`, `handleSelectVoteTarget`, `handleSetReduceMotion`, `resetPhaseUiState`).
   - `useCidadeDormeViewModel.ts`: compõe os 3 sub-ViewModels, mantém os handlers de turno noturno/diurno (`handleConfirmRoleReady`, `handleConfirmAssassinTarget`, `handleConfirmAngelProtection`, `handleConfirmDetectiveInvestigation`, `handleAdvanceToDawn`, `handleAutoAdvanceNightTurn`, `handleStartVotingPhase`, `handleCastVote`, `handleTallyVotes`, `handleStartNextNight`, `handleRestartMatch`) e retorna `[CidadeDormeState, CidadeDormeActions]`.

---

## 4. Inventário do Design System (`PG Play Expressive`)

Não aplicável — esta tarefa é uma refatoração interna nas camadas `model`, `infra`, `di` e `viewmodel` e **não altera** `src/view/` nem `src/app/`.

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Infraestrutura (`tests/unit/`):**
  - Atualizar `tests/unit/supabaseMultiplayerRoomService.test.ts` e `tests/unit/supabaseMultiplayerRoomService.desenho.test.ts` utilizando helper local de montagem dos 4 serviços concretos + fachada `SupabaseMultiplayerRoomService` (mesmos cenários e asserts, sem perda de cobertura).
  - Criar `tests/unit/supabaseMultiplayerSessionService.test.ts` cobrindo credenciais ausentes (`AuthError` lazy), reutilização de sessão anônima compartilhada, `rotateAnonymousUserId()`, `getLocalPlayerId()` e delegação via `delegateService` na fachada.
- **Testes de ViewModel e Integração (`tests/hooks/` e `tests/mocks/`):**
  - Validar que `tests/hooks/useCidadeDormeViewModel.test.ts` e `tests/mocks/cidadeDormeScreen.mock.test.tsx` passam 100% sem regressões.
  - Adicionar casos de teste unitário em `tests/hooks/useCidadeDormeSubViewModels.test.ts` cobrindo diretamente `useCidadeDormeRoomSyncViewModel`, `useCidadeDormeLobbyViewModel` e `useCidadeDormePhaseTimerViewModel` (timeout 10s, remoção pelo moderador, cleanup de timers/áudio ao desmontar, watchdog).
- **Portão Final:**
  - `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) com **0 violações** e `npm run test:coverage` mantendo `>= 80%` nas 4 métricas.
