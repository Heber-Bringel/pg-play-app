# 🏗️ Plano de Implementação Técnica (`plan.md`): Feedback de Sala Encerrada e Reconexão de WebSocket

- **Branch:** `fix/207-multiplayer-sala-encerrada-reconexao`
- **Data:** 2026-12-09
- **Especificação de Origem:** `specs/080-fix-multiplayer-sala-encerrada-reconexao/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução adiciona observabilidade explícita do ciclo de vida do WebSocket nas 3 arenas multiplayer (**Adedonha Bíblica**, **Cidade Dorme** e **Desenho Relâmpago**) de dentro para fora: define `RoomConnectionStatus` e `RoomConnectionEvent` em `src/model/entities/multiplayerSession.ts`, adiciona o callback opcional `onConnectionChange` nos contratos de serviço (`src/model/services/`) e de UseCase (`src/usecase/`), atualiza `CloudflareMultiplayerRoomService` para restaurar o token do `AsyncStorage` antes de abrir o WebSocket e emitir eventos `connected`, `reconnecting`, `disconnected`, `closed` e `kicked`, expõe o estado nas ViewModels e renderiza o componente burro `RoomConnectionBanner` nas três telas usando exclusivamente tokens de `@/view/theme`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF`/`UC`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` ou `di`.
- [x] **Artigo II (Rotas Finas e View Burra)**: As rotas em `src/app/` permanecem com 2 linhas e toda a navegação/estado de conexão fica na `ViewModel`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `DataSource` e `Service`).
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente tokens de `@/view/theme` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: Toda dependência de `src/infra/` possui implementação `Memory*` (`MemoryMultiplayerRoomService`) injetada via `src/di/container.ts`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  ├─ entities/multiplayerSession.ts             # RoomConnectionStatus e RoomConnectionEvent
│  └─ services/
│     ├─ iAdedonhaRoomService.ts                 # onConnectionChange? em subscribeToRoom
│     ├─ iCidadeDormeRoomService.ts              # onConnectionChange? em subscribeToCidadeDormeRoom
│     ├─ iDesenhoRoomService.ts                  # onConnectionChange? em subscribeToDesenhoRoom
│     └─ iMultiplayerRoomService.ts              # reconnectRoom(roomId) para o "Tentar novamente"
├─ infra/
│  └─ services/
│     ├─ cloudflareMultiplayerRoomService.ts     # buildWsUrl com getSession + eventos de conexão/encerramento + reconnectRoom
│     └─ memoryMultiplayerRoomService.ts         # compatibilidade com onConnectionChange e reconnectRoom sem efeito
├─ usecase/
│  ├─ iAdedonhaUseCases.ts / adedonhaUseCases.ts
│  ├─ iCidadeDormeUseCases.ts / cidadeDormeUseCases.ts
│  └─ iDesenhoUseCases.ts / desenhoUseCases.ts   # repasse de onConnectionChange?
├─ viewmodel/
│  ├─ useAdedonhaViewModel.ts
│  ├─ useCidadeDormeRoomSyncViewModel.ts
│  ├─ useCidadeDormeViewModel.ts
│  └─ useDesenhoViewModel.ts                     # connectionStatus, roomClosedMessage, isRoomClosed, handleReturnToEntry, handleReconnect
└─ view/
   ├─ components/roomConnectionBanner.tsx        # Componente reutilizável (reconnecting / disconnected / closed)
   ├─ adedonha.tsx
   ├─ cidade-dorme.tsx
   └─ desenho.tsx                                # Exibição de <RoomConnectionBanner /> abaixo da ArenaTopBar
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Aviso de sala encerrada / sem conexão | `RoomConnectionBanner` → `FeedbackBanner` (`tone="error" \| "warning"`, `kind="connection"`) | `component.banner.error`, `component.banner.warning`, `space.md`, `radius.xl` |
| Aviso compacto de reconexão em andamento | `RoomConnectionBanner` → `ServerWaitBanner` (`variant="compact"`) | `component.banner.warning`, `radius.full`, `space.sm` |
| Botões `"Tentar novamente"` e `"Voltar para a entrada"` | `ExpressiveButton` (via `FeedbackBanner`) | `color.error`, `color.action`, `space.sm`, `themeMode` (`light` / `dark`) |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes Unitários de Infra (`tests/unit/cloudflareMultiplayerRoomService.test.ts`)**:
  - Emissão de `{ status: 'closed' }` em `room_closed`, fechamento `4404` e HTTP `404` na reconciliação (limpando sessão local e sem duplicar evento).
  - Emissão de `{ status: 'kicked' }` em `player_kicked` / fechamento `4403`.
  - Ciclo `{ status: 'reconnecting' }` → `{ status: 'disconnected' }` (após `>= 3` falhas) → `{ status: 'connected' }` após `onopen`.
  - Restauração assíncrona do token do `AsyncStorage` em `buildWsUrl` após reinício do app e cancelamento seguro ao chamar `unsubscribe()` antes da resolução.
- **Testes de ViewModel (`tests/hooks/useAdedonhaViewModel.test.ts`, `tests/hooks/useCidadeDormeSubViewModels.test.ts`, `tests/hooks/useDesenhoViewModel.test.ts`)**:
  - Reação aos eventos `reconnecting`, `disconnected`, `connected`, `closed` (com `handleReturnToEntry`) e `kicked`.
- **Testes de Componente (`tests/components/roomConnectionBanner.test.tsx`)**:
  - Renderização nos estados `connected` (nulo), `reconnecting`, `disconnected` (acionando `onRetry`) e `closed` (acionando `onReturnToEntry`), incluindo `themeMode="dark"`.
