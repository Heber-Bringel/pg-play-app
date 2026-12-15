# Plano Técnico 078 — Issue #191: Reentrada em sala multiplayer, mensagem honesta e memória de apelido/PIN

## 1. Constitution Check
- **Artigo I (SDD):** `spec.md`, `plan.md` e `tasks.md` criados em `specs/078-fix-multiplayer-reentrada/` antes de qualquer alteração em `src/`, `cloudflare/` ou `tests/`.
- **Artigo II (MVVM 7 camadas):** alterações organizadas estritamente em `model`, `infra` (+ `cloudflare/realtime-signaling`), `usecase`, `di`, `viewmodel`, `view` e `tests`, respeitando o grafo de dependências e o vocabulário canônico (`DataSource`, `Service`, `UseCase`).
- **Artigo III (Design System PG Play Expressive):** uso exclusivo de tokens via `useTheme()` e dos componentes existentes (`MultiplayerEntrySection`, `FeedbackBanner`, `ExpressiveButton`, `ExpressiveTag`, `ExpressiveTextField`, `CidadeDormeRoleSection`, `CidadeDormeNightSection`, `CidadeDormeDaySection`), atendendo ao Padrão 4.
- **Artigo IV (Verificação):** `npm run check` (arquitetura + design system + `tsc --noEmit` + `jest`) e `npm run typecheck` em `cloudflare/realtime-signaling/` com 0 erros.
- **Artigo V (Governança Git):** branch `fix/191-multiplayer-reentrada` vinculada à Issue `#191` e à spec `specs/078-fix-multiplayer-reentrada/`.

---

## 2. Mapa de Arquivos Afetados por Camada

| Camada | Arquivo | Alteração |
| :--- | :--- | :--- |
| `model` | `src/model/errors.ts` | Adicionar `'ROOM_FINISHED'` em `DomainErrorCode`, mapear para `'conflict'` em `toErrorVisualKind` e `'general'` em `toMultiplayerFieldTarget` |
| `model` | `src/model/entities/multiplayerSession.ts` | Adicionar `isSpectator?: boolean` em `CidadeDormePlayer` |
| `model` | `src/model/entities/multiplayerEntryPreference.ts` | *(Novo)* Definir `MultiplayerGameKey`, `MultiplayerEntryPreference` e `DEFAULT_MULTIPLAYER_ENTRY_PREFERENCE` |
| `model` | `src/model/datasources/iMultiplayerEntryPreferenceDataSource.ts` | *(Novo)* Contrato `IMultiplayerEntryPreferenceDataSource` (`getEntryPreference`, `saveEntryPreference`) |
| `cloudflare` | `cloudflare/realtime-signaling/src/roomTypes.ts` | Adicionar `'room_finished'` em `RoomEngineErrorCode`, `isSpectator?: boolean` em `CidadeDormePlayer`, snapshots de saída (`departedPlayersByNickname`) em `DesenhoInternalState` e tipo de snapshot para Adedonha |
| `cloudflare` | `cloudflare/realtime-signaling/src/desenhoEngine.ts` | Bloquear `finished` (`room_finished`), salvar/restaurar pontuação + `guessedTurnKey` na saída/reentrada, inserir jogador no `drawerOrder` em `drawing`/`turn_summary`, ajustar `currentDrawerIndex` ao sair, limpar snapshots em `restartDesenhoLobbyState` |
| `cloudflare` | `cloudflare/realtime-signaling/src/adedonhaEngine.ts` | Bloquear `finished` (`room_finished`), salvar/restaurar pontuação na saída/reentrada migrando `playerId` e `doubtPlayerIds` em `submissions`, limpar snapshots em `restartAdedonhaMatch` |
| `cloudflare` | `cloudflare/realtime-signaling/src/cidadeDormeEngine.ts` | Bloquear `finished` (`room_finished`), inserir late-joiner como espectador (`isAlive: false`, `role: null`, `isReady: true`, `isSpectator: true`) quando `phase !== 'lobby'`, limpar `isSpectator: false` em `startCidadeDormeMatchState` |
| `cloudflare` | `cloudflare/realtime-signaling/src/multiplayerRoomDO.ts` | Garantir que metadados internos de saída não vazem na projeção `projectForViewer` da Adedonha |
| `infra` | `src/infra/datasources/memoryMultiplayerEntryPreferenceDataSource.ts` | *(Novo)* Implementação em memória de `IMultiplayerEntryPreferenceDataSource` |
| `infra` | `src/infra/datasources/asyncStorageMultiplayerEntryPreferenceDataSource.ts` | *(Novo)* Persistência local em `AsyncStorage` do último apelido e último PIN por jogo |
| `infra` | `src/infra/services/cloudflareMultiplayerRoomService.ts` | Mapear `code === 'room_finished'` para `ConflictError(..., { code: 'ROOM_FINISHED' })` |
| `infra` | `src/infra/services/memoryMultiplayerRoomService.ts` | Paridade completa com os 3 engines Cloudflare (remover bloqueios contraditórios, bloquear apenas `finished` com `ROOM_FINISHED`, remover jogador ao sair fora de `lobby` em Adedonha/Cidade Dorme, preservar placar em Desenho/Adedonha, incluir no `drawerOrder` no Desenho, espectador no Cidade Dorme) |
| `usecase` | `src/usecase/iMultiplayerEntryPreferenceUseCases.ts` | *(Novo)* Interface `IMultiplayerEntryPreferenceUseCases` |
| `usecase` | `src/usecase/multiplayerEntryPreferenceUseCases.ts` | *(Novo)* Validação/normalização e persistência de apelido e PIN por jogo |
| `usecase` | `src/usecase/desenhoUseCases.ts` | Garantir em `advanceTurn` que todos os jogadores ativos em `room.players` façam parte de `drawerOrder` |
| `di` | `src/di/container.ts` | Registrar `AsyncStorageMultiplayerEntryPreferenceDataSource` e exportar `multiplayerEntryPreferenceUseCases` |
| `viewmodel` | `src/viewmodel/useDesenhoViewModel.ts` | Carregar `savedNickname`/`savedRoomCode` e persistir ao criar/entrar com sucesso |
| `viewmodel` | `src/viewmodel/useAdedonhaViewModel.ts` | Carregar `savedNickname`/`savedRoomCode`, persistir ao criar/entrar e não disparar auto-envio vazio ao entrar em `stop_countdown`/`tally` sem submissões |
| `viewmodel` | `src/viewmodel/useCidadeDormeViewModel.ts` | Carregar `savedNickname`/`savedRoomCode`, excluir espectadores de `eliminatedCount` |
| `viewmodel` | `src/viewmodel/useCidadeDormeLobbyViewModel.ts` | Persistir apelido/PIN ao criar/entrar e usar `applyError` no `onError` do `runProgressiveRequest` |
| `view` | `src/view/components/multiplayerEntrySection.tsx` | Suportar `initialNickname`/`initialRoomCode` (hidratação sem sobrescrever digitação) e botão `"Tentar novamente"` no `FeedbackBanner` para erros recuperáveis |
| `view` | `src/view/desenho.tsx`, `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx` | Passar `initialNickname` e `initialRoomCode` para `MultiplayerEntrySection` |
| `view` | `src/view/components/cidadeDormeRoleSection.tsx`, `cidadeDormeNightSection.tsx`, `cidadeDormeDaySection.tsx` | Exibir estado dedicado de **Modo Espectador** para quem entrou com a partida em andamento (`currentPlayer?.isSpectator`) |
| `tests` | `tests/unit/multiplayerEntryPreference.test.ts` *(novo)*, `cloudflareRoomEngines.test.ts`, `cloudflareMultiplayerRoomService.test.ts`, `sincronizacaoSalas.test.ts`, `desenhoUseCases.test.ts`, `friendlyErrorMessages.test.ts`, `tests/hooks/useDesenhoViewModel.test.ts`, `tests/hooks/useAdedonhaViewModel.test.ts`, `tests/hooks/useCidadeDormeViewModel.test.ts`, `tests/components/multiplayerEntryAndLobby.test.tsx` | Cobrir reentrada com preservação de placar, `drawerOrder`, espectador no Cidade Dorme, `ROOM_FINISHED`, botão `"Tentar novamente"`, sem auto-envio vazio e memória de apelido/PIN |

---

## 3. Componentes e Tokens do Design System Utilizados
- `MultiplayerEntrySection` (`src/view/components/multiplayerEntrySection.tsx`): mantém o card único *"Identificação na Sala"* (Padrão 4), hidratando `nicknameInput` e `roomCodeInput` com os valores lembrados e acionando `primaryActionLabel="Tentar novamente"` no `FeedbackBanner` quando o erro for `conflict`, `connection` ou `generic`.
- `FeedbackBanner` (`src/view/components/feedbackBanner.tsx`): utiliza os tokens existentes `banner.error.*` e `ExpressiveButton` (`variant="outlined"`, `icon="refresh"`), sem novos tokens nem cores literais.
- `CidadeDormeRoleSection`, `CidadeDormeNightSection`, `CidadeDormeDaySection`: utilizam `ExpressiveTag` e `banner.info.*` / `card.*` via `useTheme()` para diferenciar Espectador de jogador eliminado.
