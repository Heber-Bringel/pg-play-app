# ✅ Lista de Tarefas (`tasks.md`): Feedback de Sala Encerrada e Reconexão de WebSocket

- **Input:** `specs/080-fix-multiplayer-sala-encerrada-reconexao/spec.md` e `specs/080-fix-multiplayer-sala-encerrada-reconexao/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `di` → `tests` → `viewmodel` → `view` → `app`)
- **Receitas do Harness:** `/nova-funcionalidade`, `/nova-tela`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Definir os tipos de evento de conexão e atualizar os contratos de assinatura multiplayer sem dependências externas.*

- [x] **T001** Definir `RoomConnectionStatus` e `RoomConnectionEvent` em `src/model/entities/multiplayerSession.ts`
- [x] **T002** Atualizar `subscribeToRoom`, `subscribeToCidadeDormeRoom` e `subscribeToDesenhoRoom` com `onConnectionChange?: (event: RoomConnectionEvent) => void` em `src/model/services/iAdedonhaRoomService.ts`, `src/model/services/iCidadeDormeRoomService.ts` e `src/model/services/iDesenhoRoomService.ts`

---

## Fase 2: Infraestrutura (`src/infra/`)
*Objetivo: Restaurar token persistido ao abrir WebSocket e emitir eventos de conexão/encerramento no serviço Cloudflare, mantendo compatibilidade no serviço em memória.*

- [x] **T003** Atualizar `subscribeRoomGeneric` e `buildWsUrl` em `src/infra/services/cloudflareMultiplayerRoomService.ts` (resolução de token via `getSession` com fast path síncrono, emissão de `connected`/`reconnecting`/`disconnected`/`closed`/`kicked` e limpeza de sessão em encerramento/remoção)
- [x] **T004** Atualizar `subscribeToRoom`, `subscribeToCidadeDormeRoom` e `subscribeToDesenhoRoom` em `src/infra/services/memoryMultiplayerRoomService.ts` para aceitar `onConnectionChange?`

---

## Fase 3: Caso de Uso (`src/usecase/`)
*Objetivo: Repassar `onConnectionChange?` nos UseCases dos 3 jogos multiplayer.*

- [x] **T005** Atualizar `subscribeToRoom` em `src/usecase/iAdedonhaUseCases.ts`, `src/usecase/adedonhaUseCases.ts`, `src/usecase/iCidadeDormeUseCases.ts`, `src/usecase/cidadeDormeUseCases.ts`, `src/usecase/iDesenhoUseCases.ts` e `src/usecase/desenhoUseCases.ts`

---

## Fase 4: Testes Unitários da Infraestrutura (`tests/unit/`)
*Objetivo: Validar eventos WebSocket, limpeza de sessão e restauração de token via `AsyncStorage`.*

- [x] **T006** Expandir `tests/unit/cloudflareMultiplayerRoomService.test.ts` cobrindo `room_closed`, `4404`, `404` na reconciliação, `player_kicked`, `reconnecting` → `disconnected` → `connected`, restauração de token do `AsyncStorage` e `unsubscribe()` durante leitura assíncrona

---

## Fase 5: Apresentação — ViewModels e Views (`src/viewmodel/` e `src/view/`)
*Objetivo: Expor estado/ações de conexão nas 3 ViewModels e exibir `RoomConnectionBanner` nas 3 telas usando apenas tokens do Design System.*

- [x] **T007** Atualizar `src/viewmodel/useAdedonhaViewModel.ts`, `src/viewmodel/useCidadeDormeRoomSyncViewModel.ts`, `src/viewmodel/useCidadeDormeViewModel.ts` e `src/viewmodel/useDesenhoViewModel.ts` para expor `connectionStatus`, `roomClosedMessage` e `handleReturnToEntry`
- [x] **T008** Criar `src/view/components/roomConnectionBanner.tsx` compondo `FeedbackBanner` e `ServerWaitBanner` com tokens de `@/view/theme` e suporte a `themeMode` e `reduceMotion`
- [x] **T009** Integrar `RoomConnectionBanner` em `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx` e `src/view/desenho.tsx`

---

## Fase 6: Testes de Apresentação, Verificação e Pull Request
*Objetivo: Cobrir ViewModels e componente visual, validar 0 violações no Harness e abrir PR.*

- [x] **T010** Criar `tests/components/roomConnectionBanner.test.tsx` e atualizar `tests/hooks/useAdedonhaViewModel.test.ts`, `tests/hooks/useCidadeDormeSubViewModels.test.ts` e `tests/hooks/useDesenhoViewModel.test.ts`
- [x] **T011** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) e confirmar **0 violações**
- [ ] **T012** Realizar commits convencionais e abrir Pull Request vinculando `Closes #207` (`/commit-e-pr`)

---

## Fase 7: Correções da Revisão e do Teste no Navegador
*Objetivo: Corrigir o que a revisão e o teste no Chrome encontraram antes do PR.*

- [x] **T013** Trazer a `develop` para a branch, resolvendo conflitos em `src/viewmodel/useAdedonhaViewModel.ts`, `tests/hooks/useDesenhoViewModel.test.ts` e `tests/unit/cloudflareMultiplayerRoomService.test.ts`, e renumerar a spec de `078` para `080`
- [x] **T014** Criar `reconnectRoom` em `src/model/services/iMultiplayerRoomService.ts`, `src/infra/services/cloudflareMultiplayerRoomService.ts` e `src/infra/services/memoryMultiplayerRoomService.ts`, e `reconnectToRoom` nos UseCases dos 3 jogos
- [x] **T015** Adicionar `handleReconnect` e `isRoomClosed` às ViewModels e parar de marcar `connected` ao recarregar a mesma sala por HTTP
- [x] **T016** Ligar o `"Tentar novamente"` a `handleReconnect` e esconder as ações da partida com a sala encerrada em `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx` e `src/view/desenho.tsx`
- [x] **T017** Usar a mensagem padrão quando o motivo de sala encerrada só repete o título e filtrar também códigos técnicos (`UPPER_SNAKE_CASE`)
- [x] **T018** Cobrir reconexão imediata, motivo curto, recarga sem esconder aviso e tela com sala encerrada nos testes de `tests/unit/`, `tests/hooks/` e `tests/mocks/`
