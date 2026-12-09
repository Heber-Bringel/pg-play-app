# Tarefas 078 — Transferência de Moderação no Lobby Multiplayer

- [x] **T1 (`infra/`):** Atualizar `leaveAdedonhaRoom` e `leaveCidadeDormeRoom` em `src/infra/services/memoryMultiplayerRoomService.ts` para transferir moderação ao primeiro jogador restante quando o host sai (ou remover sala vazia).
- [x] **T2 (`viewmodel/`):** Criar `src/viewmodel/useHostModerationViewModel.ts` seguindo o contrato MVVM (`HostModerationState`, `HostModerationActions`, `useHostModerationViewModel`).
- [x] **T3 (`viewmodel/`):** Integrar `useHostModerationViewModel` em `useDesenhoViewModel.ts`, `useAdedonhaViewModel.ts` e `useCidadeDormeViewModel.ts`.
- [x] **T4 (`view/components/`):** Estender `FeedbackBanner` com `tone="info"` e atualizar mensagens de espera/configuração nos componentes de lobby, apuração, resumo e pódio dos 3 jogos.
- [x] **T5 (`view/`):** Renderizar banner de transferência de moderação e `ConfirmModal` com `state.exitConfirmDescription` em `desenho.tsx`, `adedonha.tsx` e `cidade-dorme.tsx`.
- [x] **T6 (`design-system/`):** Documentar `tone="info"` em `design-system/04-componentes/banner-de-feedback.md` e transferência de moderação no Padrão 4 de `design-system/05-padroes.md`.
- [x] **T7 (`figma`):** Prototipar os 3 estados no Figma (`gTeNyC4aTTDBoSORZBLWG3`).
- [x] **T8 (`tests/`):** Criar `tests/hooks/useHostModerationViewModel.test.ts` e atualizar testes de `FeedbackBanner`, hooks, mocks de tela e `multiplayerEntryAndLobby.test.tsx`.
- [x] **T9 (`check`):** Executar `npm run check` e garantir 0 violações e 100% dos testes passando.
