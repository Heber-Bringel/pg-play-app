# ✅ Lista de Tarefas (`tasks.md`): Alerta de Início de Turno e Detecção de Inatividade do Desenhista no Desenho Relâmpago

- **Input:** `specs/071-fix-desenho-alerta-inatividade/spec.md` e `specs/071-fix-desenho-alerta-inatividade/plan.md`
- **Issue Vinculada:** `#190` (`Heber-Bringel/pg-play-app#190`)
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra`/`cloudflare` → `usecase` → `tests` unitários → `viewmodel` → `view` → `tests` hooks/telas → `npm run check`)
- **Receitas do Harness:** `/revisar-arquitetura`, `/nova-funcionalidade`, `/nova-tela`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Definir tipos de motivo de encerramento, estado de início/cutucada do turno e contrato do serviço sem dependências externas.*

- [x] **T001** Adicionar `export type DesenhoTurnEndReason = 'timeout' | 'all_guessed' | 'drawer_left' | 'drawer_inactive'` e os campos opcionais `hasDrawerStarted?: boolean`, `nudgeCount?: number`, `lastNudgedBy?: string | null` e `lastTurnEndReason?: DesenhoTurnEndReason | null` em `DesenhoRoom` (`src/model/entities/multiplayerSession.ts`)
- [x] **T002** Atualizar `IDesenhoRoomService` em `src/model/services/iDesenhoRoomService.ts` adicionando `nudgeDesenhoDrawer(roomId: string, playerId: string): Promise<DesenhoRoom>` e o parâmetro opcional `reason?: DesenhoTurnEndReason` em `finishDesenhoTurn`

---

## Fase 2: Infraestrutura Offline e Cloudflare (`src/infra/` e `cloudflare/`)
*Objetivo: Implementar rastreamento irreversível do 1º traço no turno, ação de cutucada e encerramento seguro por inatividade em memória e no Durable Object.*

- [x] **T003** Atualizar `MemoryMultiplayerRoomService` (`src/infra/services/memoryMultiplayerRoomService.ts`) inicializando `hasDrawerStarted: false`, `nudgeCount: 0`, `lastNudgedBy: null` e `lastTurnEndReason: null` em `startDesenhoTurn`, marcando `hasDrawerStarted: true` em `addDesenhoElement`, implementando `nudgeDesenhoDrawer` e tratando `reason` (com guarda idempotente para `'drawer_inactive'`) em `finishDesenhoTurn`, `submitDesenhoGuess` e `leaveDesenhoRoom`
- [x] **T004** Espelhar `DesenhoTurnEndReason`, os novos campos de `DesenhoRoom`, a autorização `nudgeDrawer: 'playerId'` e a lógica de `nudgeDesenhoDrawerState` / `finishDesenhoTurnState` em `cloudflare/realtime-signaling/src/roomTypes.ts`, `roomAuth.ts`, `desenhoEngine.ts` e `multiplayerRoomDO.ts`
- [x] **T005** Implementar `nudgeDesenhoDrawer` e o envio de `reason` em `finishDesenhoTurn` no `CloudflareMultiplayerRoomService` (`src/infra/services/cloudflareMultiplayerRoomService.ts`)

---

## Fase 3: Casos de Uso (`src/usecase/`)
*Objetivo: Orquestrar alertas sonoros/hápticos acessíveis e regras de negócio de inatividade nos UseCases.*

- [x] **T006** Adicionar e implementar `notifyDrawerTurnStart` e `notifyDrawerNudge` em `src/usecase/iGameFeedbackUseCases.ts` e `src/usecase/gameFeedbackUseCases.ts`, respeitando `soundPreferenceUseCases.isSoundEnabled()` e suprimindo vibração quando `options.reduceMotion === true`
- [x] **T007** Exportar `DESENHO_INACTIVITY_WARNING_SECONDS = 15` e `DESENHO_INACTIVITY_SKIP_SECONDS = 30`, adicionar `nudgeDrawer(roomId, playerId)` (com validações `ValidationError`) e propagar `reason?: DesenhoTurnEndReason` em `finishTurn` nos arquivos `src/usecase/iDesenhoUseCases.ts` e `src/usecase/desenhoUseCases.ts`

---

## Fase 4: Testes Unitários da Regra de Negócio (`tests/unit/`)
*Objetivo: Validar isoladamente os UseCases e motores de sala antes da camada de apresentação.*

- [x] **T008** Adicionar testes unitários em `tests/unit/gameFeedbackUseCases.test.ts` cobrindo `notifyDrawerTurnStart` e `notifyDrawerNudge` (som ativo/inativo e `reduceMotion` ativo/inativo)
- [x] **T009** Adicionar testes unitários em `tests/unit/desenhoUseCases.test.ts` e `tests/unit/cloudflareRoomEngines.test.ts` cobrindo `hasDrawerStarted` após `undo`/`clear`, `nudgeDrawer` e proteção idempotente de `finishTurn(..., 'drawer_inactive')`

---

## Fase 5: Apresentação — ViewModel e View (`src/viewmodel/` e `src/view/`)
*Objetivo: Conectar o alerta inicial, a cutucada aos 15s e o pulo aos 30s na ViewModel e renderizar com tokens semânticos do Design System.*

- [x] **T010** Atualizar `src/viewmodel/useDesenhoViewModel.ts` disparando `notifyDrawerTurnStart` na entrada do turno do desenhista, expondo `hasDrawerStarted`, `isDrawerInactiveWarning`, `nudgeNotice` e `handleNudgeDrawer`, acionando `notifyDrawerNudge` ao receber cutucada/aviso de 15s e disparando `finishTurn(room.id, 'drawer_inactive')` aos `30 s` sem traço
- [x] **T011** Atualizar `src/view/desenho.tsx` aplicando destaque `card.bgHighlight` / `card.borderHighlight` e `ExpressiveTag` (`bell-ring`) ao turno do desenhista, lembrete até o 1º traço, `FeedbackBanner` de inatividade aos `15 s` com botão *"Cutucar desenhista"* para adivinhadores e `StatusBannerCard` de turno pulado por inatividade em `turn_summary`

---

## Fase 6: Testes de Hook, Tela e Verificação Final (`tests/` e `npm run check`)
*Objetivo: Cobrir regressão na ViewModel e na View e garantir 0 violações no Harness.*

- [x] **T012** Adicionar testes de regressão em `tests/hooks/useDesenhoViewModel.test.ts`, `tests/mocks/desenhoScreen.mock.test.tsx` e atualizar mock de `gameFeedbackUseCases` em `tests/integration/desenho.integration.test.tsx`
- [x] **T013** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) confirmando **0 violações**
- [x] **T014** Realizar commits convencionais separados por camada/categoria de teste e abrir Pull Request vinculado a `Closes #190` seguindo `/commit-e-pr`
