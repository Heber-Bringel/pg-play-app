# Plano Técnico 077 — Issue #189: Tempo mínimo do grito, corrida de cliques e aviso de coluna incompleta

## 1. Constitution Check
- **Artigo I (SDD):** `spec.md`, `plan.md` e `tasks.md` criados em `specs/077-fix-adedonha-tempo-minimo-grito/`.
- **Artigo II (MVVM 7 camadas):** alterações restritas a `model`, `infra` (+ `cloudflare/realtime-signaling`), `usecase`, `viewmodel`, `view` e `tests`, sem violar dependências entre camadas.
- **Artigo III (Design System PG Play Expressive):** apenas tokens via `useTheme()` e componentes `ExpressiveButton`, `ExpressiveTag` e `FeedbackBanner`.
- **Artigo IV (Verificação):** `npm run check` e `npm run typecheck` em `cloudflare/realtime-signaling/` com 0 erros.

---

## 2. Mapa de Arquivos Afetados

| Camada | Arquivo | Alteração |
| :--- | :--- | :--- |
| `model` | `src/model/entities/multiplayerSession.ts` | `ADEDONHA_MIN_STOP_ELAPSED_SECONDS = 15` e `stopAvailableAt?: string \| null` em `AdedonhaRoom` |
| `cloudflare` | `cloudflare/realtime-signaling/src/roomTypes.ts` | `stopAvailableAt?: string \| null` em `AdedonhaRoom` |
| `cloudflare` | `cloudflare/realtime-signaling/src/adedonhaEngine.ts` | `ADEDONHA_MIN_STOP_ELAPSED_SECONDS = 15`, preenchimento de `stopAvailableAt` em `openRoundFilling` e trava `409` em `triggerAdedonhaStop` |
| `infra` | `src/infra/services/memoryMultiplayerRoomService.ts` | Paridade completa com `adedonhaEngine.ts` (`stopAvailableAt` + bloqueio `ConflictError` antes de 15s) |
| `usecase` | `src/usecase/adedonhaUseCases.ts` | Checagem prévia de `stopAvailableAt` e preservação de respostas em `startStopCountdown` quando `stop_countdown` já começou |
| `viewmodel` | `src/viewmodel/useAdedonhaViewModel.ts` | `stopLockSecondsRemaining` (no timer único de `filling`), `lostStopRaceWinner`, `incompleteColumnsOnStop` (`useMemo`) e tratamento da corrida em `handleTriggerAdedonha` |
| `view` | `src/view/adedonha.tsx` | Conectar `stopLockSecondsRemaining`, `lostStopRaceWinner` e `incompleteColumnsOnStop` |
| `view` | `src/view/components/adedonhaFillingSection.tsx` | Contagem regressiva no botão `ADEDONHA!`, banner de derrota na corrida e alerta de colunas não concluídas (`FeedbackBanner` + `ExpressiveTag`) |
| `tests` | `tests/unit/cloudflareRoomEngines.test.ts`, `tests/unit/adedonhaUseCases.test.ts`, `tests/unit/sincronizacaoSalas.test.ts`, `tests/hooks/useAdedonhaViewModel.test.ts`, `tests/mocks/adedonhaScreen.mock.test.tsx` | Atualizar cenários existentes para respeitar 15s e adicionar suíte de regressão da #189 |
