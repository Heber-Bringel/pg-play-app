# Tarefas: Feedback Progressivo de Espera e Timeout

- **Feature**: `068-ux-feedback-espera-timeout`
- **Branch**: `feat/185-ux-feedback-espera-timeout`
- **Issue**: `#185`

> **Ordem de execução**: de dentro para fora (`model` → `infra` → `viewmodel` → `view` → `tests` → `check`).
> Tarefas aprovadas e implementadas; a Fase de Revisão abaixo registra as correções feitas depois da revisão do código.

---

## Tarefas

- [x] **T001** (`model`): Adicionar `'TIMEOUT'` a `DomainErrorCode` e criar `TimeoutError extends DataSourceError` em `src/model/errors.ts`.
- [x] **T002** (`infra`): Atualizar `src/infra/services/cloudflareMultiplayerRoomService.ts` e `src/infra/datasources/helloAoVerseDataSource.ts` para lançar `TimeoutError` em caso de `AbortError` (preservando o *fallback* offline quando aplicável).
- [x] **T003** (`viewmodel`): Criar o hook `src/viewmodel/useProgressiveRequestViewModel.ts` com limiares de `300 ms` (`isLoadingVisible`), `4000 ms` (`isSlow`), controle de `requestSeq`, `cancel()` e `retry()`.
- [x] **T004** (`viewmodel`): Integrar `useProgressiveRequest` e tratamento amigável de `TimeoutError` em `useAdedonhaViewModel.ts`, `useCidadeDormeViewModel.ts`, `useDesenhoViewModel.ts` e `useVersiculoViewModel.ts`.
- [x] **T005** (`view`): Criar `src/view/components/serverWaitBanner.tsx` compondo o `StatusBannerCard` do Design System (tons `warning`/`error`), `ExpressiveButton` e `MaterialCommunityIcons`.
- [x] **T006** (`view`): Integrar `ServerWaitBanner` em `src/view/components/multiplayerEntrySection.tsx` e nas telas de `adedonha`, `cidade-dorme`, `desenho` e `versiculo` em `src/view/`.
- [x] **T007** (`tests`): Criar `tests/hooks/useProgressiveRequestViewModel.test.ts` e `tests/components/serverWaitBanner.test.tsx`.
- [x] **T008** (`tests`): Atualizar/adicionar testes em `tests/unit/cloudflareMultiplayerRoomService.test.ts`, `tests/unit/friendlyErrorMessages.test.ts` e `tests/components/multiplayerEntryAndLobby.test.tsx`.
- [x] **T009** (`verificação`): Executar `npm run check` e `npm test`, garantindo 0 violações de arquitetura e todos os testes passando.

---

## Fase de Revisão (correções após revisão do código)

- [x] **T010** (`viewmodel`): `run` do hook ganha `onLateSuccess`; Adedonha, Desenho e Cidade Dorme saem da sala (`leaveRoom`) quando uma criação/entrada cancelada conclui depois; no Cidade Dorme, o mesmo vale para a requisição que conclui após o timeout de `10 s`.
- [x] **T011** (`viewmodel`): se o `onSuccess` falhar, o hook encerra com erro e `canRetry` em vez de ficar em carregamento; o objeto de ações passa a ser estável (`useMemo`).
- [x] **T012** (`viewmodel`/`view`): `useSlowPendingFlag` expõe `isActionSlow` nas arenas (jogadas com mais de `4 s`), exibido no `ServerWaitBanner` sem botão Cancelar.
- [x] **T013** (`viewmodel`): Versículo ignora toques repetidos em iniciar enquanto a preparação roda (`isRunning`), antes do loading visível.
- [x] **T014** (`view`): `ServerWaitBanner` passa a compor o `StatusBannerCard` em vez de estilos próprios.
- [x] **T015** (`tests`): cenários de `onLateSuccess`, falha no `onSuccess`, ações estáveis, `useSlowPendingFlag`, compensação na Adedonha e no timeout do Cidade Dorme, e banner sobre `StatusBannerCard`.
- [x] **T016** (`view`): entrada do `ServerWaitBanner` com mola M3 Expressive — escala (`motion.scale.pressed` → `rest`) e deslocamento (`-space.sm` → `0`) com `motion.spring.spatial`, opacidade com `motion.spring.effects`; reanima a cada troca de estado e respeita "Reduzir movimento". Botões Cancelar/Tentar novamente herdam a mola de toque do `ExpressiveButton` (#204).
- [x] **T017** (`view`): `ExpressiveLoadingIndicator` (forma M3 Expressive que gira e se transforma com `motion.spring.spatial`) e prop `loading` no `ExpressiveButton` (ícone → indicador, toque bloqueado, `busy`); ligado nos 20 botões de espera ("Entrando...", "Girando roleta...", "Registrando voto..." etc.). Nas entradas de sala o indicador só aparece após 300 ms.
- [x] **T018** (`tests`/`design-system`): testes do indicador, do botão com `loading` e da entrada multiplayer; estado *Carregando* documentado em `design-system/04-componentes/botao.md`.
- [x] **T019** (`view`): `ServerWaitBanner` sai do topo e fica junto à ação: dentro do card de entrada abaixo de Criar/Entrar (ou abaixo da partida de exemplo, conforme o último toque), no carregamento e abaixo de Iniciar Partida no Versículo, e via prop `feedback` no fim da área de ações de cada seção das arenas (Adedonha, Cidade Dorme, Desenho; no Desenho, também no painel de palpite e no resumo do turno). Protótipo da página 17 atualizado.
- [x] **T020** (`view`/`tests`/`docs`): novo visual M3 Expressive dos avisos — `ExpressiveLinearProgress` indeterminado, `ServerWaitBanner` reescrito em containers tonais sem borda (`radius.xl`), sem botões *Cancelar*/*Tentar novamente* (lento: spinner + *"Conexão lenta..."* + barra de progresso; erro: ícone cheio + *"Não deu certo"*; arena `variant="compact"`: pílula *"Enviando sua jogada..."*), entrada com mola subindo de baixo para cima (`+space.sm → 0`), remoção de `onCancelRequest`/`onRetry` nas telas (`multiplayerEntrySection`, `adedonha`, `cidade-dorme`, `desenho`, `versiculo`), atualização dos testes (`serverWaitBanner.test.tsx`, `multiplayerEntryAndLobby.test.tsx`, `serverWaitBannerPlacement.test.tsx`, novo `expressiveLinearProgress.test.tsx`) e da spec 068.
