# ✅ Lista de Tarefas (`tasks.md`): Sincronização Autoritativa do Timer de Turno no Desenho Relâmpago

- **Input:** `specs/073-fix-desenho-sincronia-timer/spec.md` e `specs/073-fix-desenho-sincronia-timer/plan.md`
- **Issue Vinculada:** `#195` (`Heber-Bringel/pg-play-app#195`)
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra`/`cloudflare` → `usecase` → `tests` unitários → `viewmodel` → `tests` hooks → `npm run check`)
- **Receitas do Harness:** `/revisar-arquitetura`, `/nova-funcionalidade`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Estender a entidade e o contrato do serviço com timestamp autoritativo do servidor.*

- [x] **T001** Adicionar `serverNow?: string | null` em `DesenhoRoom` (`src/model/entities/multiplayerSession.ts`) e tornar `phaseEndsAt?: string` opcional em `StartDesenhoTurnInput` (`src/model/services/iDesenhoRoomService.ts`)

---

## Fase 2: Infraestrutura Offline e Cloudflare (`src/infra/` e `cloudflare/`)
*Objetivo: Gerar `phaseEndsAt` exclusivamente no relógio do servidor e projetar `serverNow` em cada snapshot.*

- [x] **T002** Atualizar `MemoryMultiplayerRoomService.startDesenhoTurn` e `projectDesenhoRoomForViewer` em `src/infra/services/memoryMultiplayerRoomService.ts` para calcular `phaseEndsAt` no servidor usando `room.config.turnDurationSeconds` e incluir `serverNow: new Date().toISOString()`
- [x] **T003** Espelhar `serverNow?: string | null` e o cálculo autoritativo de `phaseEndsAt` + `serverNow` em `cloudflare/realtime-signaling/src/roomTypes.ts` e `cloudflare/realtime-signaling/src/desenhoEngine.ts` (`startDesenhoTurnState` e `projectDesenhoForViewer`)

---

## Fase 3: Caso de Uso (`src/usecase/`)
*Objetivo: Remover a dependência do relógio local do Moderador ao iniciar ou avançar turnos.*

- [x] **T004** Atualizar `DesenhoUseCases.startMatch` e `DesenhoUseCases.advanceTurn` em `src/usecase/desenhoUseCases.ts` removendo o cálculo local de `phaseEndsAt` pelo cliente anfitrião

---

## Fase 4: Testes Unitários (`tests/unit/`)
*Objetivo: Validar o deadline gerado no servidor e a emissão de `serverNow` antes de ajustar a ViewModel.*

- [x] **T005** Criar testes unitários em `tests/unit/desenhoTimerSync.test.ts` (e validar `tests/unit/desenhoUseCases.test.ts` e `tests/unit/cloudflareRoomEngines.test.ts`) cobrindo geração autoritativa de `phaseEndsAt` sob latência simulada e presença de `serverNow`

---

## Fase 5: ViewModel (`src/viewmodel/`)
*Objetivo: Compensar clock skew cliente-servidor, limitar teto à regra configurada e eliminar congelamento/deriva local.*

- [x] **T006** Atualizar `src/viewmodel/useDesenhoViewModel.ts` para estimar `clockOffsetMs` via `room.serverNow`, limitar `computeSecondsFromEndsAt` a `turnDurationSeconds`, recalcular `secondsRemaining` continuamente a partir de `phaseEndsAt` e não pausar o cronômetro durante `confirmingExit`

---

## Fase 6: Testes de Regressão na ViewModel e Verificação Final (`tests/hooks/` e `npm run check`)
*Objetivo: Comprovar tolerância `<= 1s` entre clientes com relógios desalinhados e 0 violações no Harness.*

- [x] **T007** Adicionar testes de regressão em `tests/hooks/useDesenhoViewModel.test.ts` simulando 5 clientes com *clock skew* (`-3s` a `+6s`) e abertura/cancelamento do `ConfirmModal` durante o turno
- [x] **T008** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) confirmando **0 violações**
- [x] **T009** Realizar commits convencionais por camada/categoria de teste e abrir Pull Request vinculado a `Closes #195` seguindo `/commit-e-pr`
