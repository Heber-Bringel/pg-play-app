# ✅ Lista de Tarefas (`tasks.md`): Reconexão de sala, espera amigável e otimismo seguro

- **Input:** `specs/093-fix-sessao-sala-espera-otimista/spec.md` e `specs/093-fix-sessao-sala-espera-otimista/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `di` → `tests` → `viewmodel` → `view` → `app`)
- **Receitas do Harness:** `/nova-funcionalidade`, `/nova-tela`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)

- [x] **T001** Adicionar `isConnected?: boolean` em `CidadeDormePlayer` e `DesenhoPlayer` em `src/model/entities/multiplayerSession.ts`.

## Fase 2: Infraestrutura (`src/infra/` e Worker Cloudflare)

- [x] **T002** Tornar `saveSession`/`clearSession` assíncronos no `CloudflareMultiplayerRoomService`, aguardar gravação em `create*`/`join*`/`leave*` e enviar `X-Player-Token` nos `/join*` (passando `roomId`).
- [x] **T003** Em `MemoryMultiplayerRoomService`, permitir resolver salas por `id` ou `code` e `getLocalPlayerId` por código, mantendo paridade com o serviço online.
- [x] **T004** No Worker (`cloudflare/realtime-signaling/src/multiplayerRoomDO.ts` e `roomTypes.ts`): `/join` retoma jogador existente via `X-Player-Token`; projetar `isConnected` nas três salas; broadcast de presença ao conectar/desconectar WebSocket em todas as salas.

## Fase 3: Caso de Uso e DI (`src/usecase/` e `src/di/`)

- [x] **T005** Adicionar `clearRoomPin(gameKey)` em `IMultiplayerEntryPreferenceUseCases` e implementar em `MultiplayerEntryPreferenceUseCases`.
- [x] **T006** Confirmar que `src/di/container.ts` não precisa de novas instâncias (serviços e use cases existentes são reutilizados).

## Fase 4: Testes Unitários (`tests/`)

- [x] **T007** Cobrir `clearRoomPin` em `tests/unit/multiplayerEntryPreference.test.ts`.
- [x] **T008** Cobrir persistência aguardada, `X-Player-Token` no join/retomada e limpeza de sessão persistida em `tests/unit/cloudflareMultiplayerRoomService.test.ts`.

## Fase 5: Apresentação (`src/viewmodel/`, `src/view/`)

- [x] **T009** `useAdedonhaViewModel`: estado `isRestoringSession`, restauração automática por PIN+sessão, limpeza de PIN em sala fechada/expulsa/saída explícita e guarda de rollback otimista.
- [x] **T010** `useCidadeDormeViewModel`/`useCidadeDormeRoomSyncViewModel`/`useCidadeDormeLobbyViewModel`: restauração automática, limpeza de PIN, remoção otimista de jogador e guarda de rollback.
- [x] **T011** `useDesenhoViewModel`: restauração automática, limpeza de PIN, palpite otimista no feed e guarda de rollback; manter cleanup de unmount.
- [x] **T012** `ServerWaitBanner` com botão opcional “Cancelar” e `MultiplayerEntrySection` com `onCancelRequest`, mensagem por etapa, legenda e aba “Entrar com PIN” automática quando houver PIN salvo.
- [x] **T013** Telas `adedonha.tsx`, `cidade-dorme.tsx` e `desenho.tsx`: estado visual de reconexão, `onCancelRequest` ligado às ações e passagem de estado para listas de lobby.
- [x] **T014** Lobbies de Cidade Dorme e Desenho com indicador “Desconectado” (`ExpressiveTag` + `wifi-off`).
- [x] **T015** Atualizar mocks de tela (`tests/mocks/adedonhaScreen.mock.test.tsx`, `cidadeDormeScreen.mock.test.tsx`, `desenhoScreen.mock.test.tsx`) para o novo campo `isRestoringSession`.

## Fase 6: Testes de ViewModel/Componentes e Verificação

- [x] **T016** Testes de hook para restauração automática (sucesso, sala encerrada, falha de conexão), remoção otimista (Cidade Dorme), palpite otimista (Desenho) e rollback seguro.
- [x] **T017** Testes de componente: Cancelar no `ServerWaitBanner`/entrada, mensagem por etapa, aba Entrar com PIN automática e tag Desconectado.
- [x] **T018** Executar `npm run check` e confirmar **0 violações** (`check-arquitetura`, `check-design-system`, `tsc` e `jest`).
