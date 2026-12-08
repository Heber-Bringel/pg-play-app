# Plano Técnico 071 — Transferência de Moderação no Lobby Multiplayer

## Constitution Check
- **MVVM 7 camadas:** `infra` (`MemoryMultiplayerRoomService`) atualiza estado em memória sem vazar para View/ViewModel; `viewmodel` (`useHostModerationViewModel` + ViewModels dos 3 jogos) concentra rastreamento de mudança de `hostId` e geração de mensagens; `view/components` permanece sem importar `@/viewmodel/*`; `view` apenas renderiza `FeedbackBanner`, `ConfirmModal` e repassa `hostNickname`.
- **Design System PG Play Expressive:** Utiliza apenas tokens existentes em `src/view/theme.ts` (`component.banner.info.*`, `border.thin`, `banner.radius`), adicionando `tone="info"` ao `FeedbackBanner` com `accessibilityRole="summary"` e `accessibilityLiveRegion="polite"`.
- **Protótipo Figma:** Página `16 · Issue #203 · Transferência de Moderação (Protótipo)` no arquivo `gTeNyC4aTTDBoSORZBLWG3`.

## Arquivos por Camada
- `src/infra/services/memoryMultiplayerRoomService.ts`: paridade de transferência de moderação em `leaveAdedonhaRoom` e `leaveCidadeDormeRoom`.
- `src/viewmodel/useHostModerationViewModel.ts`: hook compartilhado + helpers puros (`resolveHostNickname`, `resolveNextHostNickname`, `buildExitConfirmDescription`, `buildHostTransferNotice`).
- `src/viewmodel/useDesenhoViewModel.ts`, `src/viewmodel/useAdedonhaViewModel.ts`, `src/viewmodel/useCidadeDormeViewModel.ts`: exposição de `hostNickname`, `nextHostNickname`, `hostTransferNotice`, `exitConfirmDescription` e `handleDismissHostTransferNotice`.
- `src/view/components/feedbackBanner.tsx`: suporte a `tone="info"`.
- `src/view/components/{desenhoLobbySection,desenhoPodiumSection,adedonhaLobbySection,adedonhaTallySection,adedonhaSummarySection,cidadeDormeLobbySection,cidadeDormeDaySection}.tsx`: mensagens de espera e aviso de configuração com nome do moderador.
- `src/view/{desenho,adedonha,cidade-dorme}.tsx`: banner de transferência e `ConfirmModal` dinâmico.
- `design-system/04-componentes/banner-de-feedback.md` e `design-system/05-padroes.md`.
- `tests/`: novos testes unitários/hook/componentes/mocks + atualização de snapshots textuais existentes.
