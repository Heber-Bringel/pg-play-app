# Plano Técnico 076 — Issue #194: Perda de respostas na Adedonha, Presença e Performance

## 1. Constitution Check

- **Artigo I (SDD):** `spec.md`, `plan.md` e `tasks.md` criados em `specs/076-fix-adedonha-perda-respostas/`.
- **Artigo II (MVVM 7 camadas):**
  - `src/model/`: entidades puras (`AdedonhaPlayer`, `AdedonhaRoom`, `AdedonhaStopReason`, `AdedonhaSubmissionSyncStatus`, `ADEDONHA_LATE_SUBMISSION_GRACE_MS`) e interface `IAdedonhaRoomService`. Zero dependências externas.
  - `src/infra/`: `CloudflareMultiplayerRoomService` e `MemoryMultiplayerRoomService` implementando `IMultiplayerRoomService` com paridade de regras.
  - `src/usecase/`: `AdedonhaUseCases` e `IAdedonhaUseCases` sem `GET` redundante e com `startTimeOutCountdown`.
  - `src/viewmodel/`: `useAdedonhaViewModel.ts` gerencia envio imediato, retry, status real e memoizações (`useMemo`).
  - `src/view/`: `adedonha.tsx`, `adedonhaLobbySection.tsx`, `adedonhaFillingSection.tsx` e `adedonhaTallySection.tsx` apenas renderizam estado e disparam ações.
- **Artigo III (Design System PG Play Expressive):**
  - Uso exclusivo de tokens de `useTheme()` e componentes `ExpressiveTag`, `FeedbackBanner`, `ExpressiveButton`.
  - Nenhuma cor literal fora de `src/view/theme.ts`.
  - Presença e status combinam cor + ícone + texto (`Online`/`wifi`/`success`, `Offline`/`wifi-off`/`error`, `Enviado`/`check`/`success`, `Enviando...`/`cloud-upload-outline`/`action`, `Não enviado`/`alert-circle-outline`/`error`).
- **Artigo IV (Qualidade e Verificação):** `npm run check` e `tsc --noEmit` no Worker Cloudflare com 0 erros.

---

## 2. Mapa de Arquivos Afetados

| Camada | Arquivo | Alteração |
| :--- | :--- | :--- |
| `model` | `src/model/entities/multiplayerSession.ts` | `isConnected?`, `tallyStartedAt?`, `tallyLocked?`, `AdedonhaStopReason`, `AdedonhaSubmissionSyncStatus`, `ADEDONHA_LATE_SUBMISSION_GRACE_MS` |
| `model` | `src/model/services/iAdedonhaRoomService.ts` | `triggerAdedonhaStop(..., reason?)` e `startTallyPhase(..., classifiedSubmissions?, expectedPhase?)` |
| `cloudflare` | `cloudflare/realtime-signaling/src/roomTypes.ts` | Espelhar novos campos e `AdedonhaStopReason` |
| `cloudflare` | `cloudflare/realtime-signaling/src/adedonhaEngine.ts` | Classificação autoritativa O(N), janela de graça de 3s, `tallyLocked` em julgamento/avanço e `reason: 'timeout'` |
| `cloudflare` | `cloudflare/realtime-signaling/src/multiplayerRoomDO.ts` | Presença em memória via WebSockets (`webSocketClose`, `webSocketError`, `GET /ws`) sem escrita em SQLite |
| `infra` | `src/infra/services/cloudflareMultiplayerRoomService.ts` | Enviar `reason` opcional em `triggerStop` e omitir `classifiedSubmissions` quando não fornecido |
| `infra` | `src/infra/services/memoryMultiplayerRoomService.ts` | Paridade completa com `adedonhaEngine.ts` + helper de teste `setAdedonhaPlayerConnection` |
| `usecase` | `src/usecase/iAdedonhaUseCases.ts` | Adicionar `startTimeOutCountdown` |
| `usecase` | `src/usecase/adedonhaUseCases.ts` | Implementar `startTimeOutCountdown`, remover `GET` redundante em `submitAnswers` e `finalizeStopCountdown` |
| `viewmodel` | `src/viewmodel/useAdedonhaViewModel.ts` | Envio imediato ao entrar em `stop_countdown`, 1 retry automático, `handleRetrySubmitAnswers`, `submissionSyncStatus`, `submittedPlayersCount`, `missingTallyPlayers` e `useMemo` |
| `view` | `src/view/adedonha.tsx` | Conectar novas props de sincronização e ausentes |
| `view` | `src/view/components/adedonhaLobbySection.tsx` | Exibir badge `Online`/`Offline` por jogador |
| `view` | `src/view/components/adedonhaFillingSection.tsx` | Status real de envio, contador da sala, banner de reenvio e título para timeout |
| `view` | `src/view/components/adedonhaTallySection.tsx` | Badge `Online`/`Offline`, banner de reenvio tardio dentro da tolerância e cards de `(Sem envio registrado)` |
| `tests` | `tests/unit/cloudflareRoomEngines.test.ts`, `tests/unit/adedonhaUseCases.test.ts`, `tests/hooks/useAdedonhaViewModel.test.ts`, `tests/mocks/adedonhaScreen.mock.test.tsx` | Regressão com 5 jogadores, corrida `startTally`, janela de graça de 3s, falha+reenvio e presença |
