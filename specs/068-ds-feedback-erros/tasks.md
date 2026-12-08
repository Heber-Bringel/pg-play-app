# ✅ Lista de Tarefas (`tasks.md`): Padronizar e Aprimorar o Feedback de Erros (`#187` & `#198`)

- **Input:** `specs/068-ds-feedback-erros/spec.md` e `specs/068-ds-feedback-erros/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `cloudflare`/`infra` → `usecase` → `tests unitários` → `design-system` & `view/components` → `viewmodel` → `view`/`app` → `tests de componentes/hooks/mocks` → `npm run check`)
- **Estratégia de Entregas:** Dividido em **Entrega 1 — Fase 1 (PR 1)** e **Entrega 2 — Fase 2 (PR 2)** para manter PRs enxutos e revisáveis.

> ✅ **Fase 1 Aprovada:** Checkpoint aprovado para execução da Entrega 1 (`T001`–`T019`). A Entrega 2 (`T020`–`T032`) permanece reservada para o segundo PR.

---

## 📦 ENTREGA 1 — FASE 1 (PR 1): Design System + `errors.ts` + Cloudflare Mínimo + Multiplayer (`#198`) + Núcleo Global

### Fase 1.1: Domínio Puro (`src/model/`)
- [x] **T001** Criar `src/model/entities/errorFeedback.ts` com `ErrorVisualKind` (`'generic' | 'connection' | 'validation' | 'conflict' | 'auth' | 'storage'`) e `ErrorFieldTarget` (`'nickname' | 'pin' | 'teamName' | 'general'`) sem dependências externas.
- [x] **T002** Atualizar `src/model/errors.ts`: adicionar `Object.setPrototypeOf(this, new.target.prototype)` em `DomainError` e subclasses, incluir `'DUPLICATE_NICKNAME'`, `'WRONG_GAME'` e `'PLAYER_KICKED'` em `DomainErrorCode`, e alterar o código padrão de `DataSourceError` de `'CONNECTION'` para `'UNKNOWN'`.

### Fase 1.2: Backend Cloudflare Mínimo (`cloudflare/realtime-signaling/src/`) & Infra Multiplayer (`src/infra/`)
- [x] **T003** Atualizar `cloudflare/realtime-signaling/src/adedonhaEngine.ts`, `cidadeDormeEngine.ts` e `desenhoEngine.ts` para lançar `RoomEngineError` com `code: 'duplicate_nickname'` e mensagem acionável (*"O apelido \"X\" já está em uso nesta sala. Escolha outro apelido e tente novamente."*).
- [x] **T004** Atualizar `cloudflare/realtime-signaling/src/roomTypes.ts`, `multiplayerRoomDO.ts` e `index.ts`: usar `code: 'wrong_game'` informando o nome legível do jogo dono do PIN, marcar tokens removidos e rejeitar jogador expulso com `code: 'player_kicked'` (socket `4403` + HTTP `403`, sem downgrade para convidado), remover mensagens técnicas de rotas/ações, proteger `request.json()` contra JSON inválido e adicionar `try/catch` global no `fetch` retornando JSON amigável com CORS.
- [x] **T005** Atualizar `src/infra/services/cloudflareMultiplayerRoomService.ts`: mapear `duplicate_nickname` → `ConflictError(msg, { code: 'DUPLICATE_NICKNAME' })`, `wrong_game` → `ConflictError(msg, { code: 'WRONG_GAME' })`, `player_kicked` → `AuthError(msg, { code: 'PLAYER_KICKED' })` + limpar sessão (inclusive ao receber `{ type: 'player_kicked' }` no WebSocket), proteger o apelido contra `TECHNICAL_JARGON_REGEX` e marcar erros reais de rede/timeout com `code: 'CONNECTION'`.
- [x] **T006** Atualizar `src/infra/services/memoryMultiplayerRoomService.ts`: impedir *hijack* silencioso em Adedonha e Cidade Dorme rejeitando apelido duplicado (normalizado com acentos/espaços) com `ConflictError(..., { code: 'DUPLICATE_NICKNAME' })`, e alinhar Desenho para o mesmo código e mensagem.

### Fase 1.3: Casos de Uso & Testes Unitários da Fase 1 (`src/usecase/` e `tests/unit/`)
- [x] **T007** Atualizar `src/usecase/adedonhaUseCases.ts`, `desenhoUseCases.ts` e `soundPreferenceUseCases.ts`: rejeitar apelido com mais de 20 caracteres na Adedonha (limite do Design System: máximo de 20 caracteres) e revisar mensagens técnicas/frias para linguagem natural e acionável.
- [x] **T008** Atualizar e expandir testes unitários em `tests/unit/friendlyErrorMessages.test.ts`, `tests/unit/cloudflareRoomEngines.test.ts` e `tests/unit/cloudflareMultiplayerRoomService.test.ts` (regressão `#198` para apelido duplicado inclusive com `"api"`/`"ána"`, `wrong_game` com nome do jogo, `MemoryMultiplayerRoomService` sem hijack, `instanceof DomainError`).

### Fase 1.4: Design System (`design-system/` & `src/view/components/`)
- [x] **T009** Documentar os novos componentes em `design-system/04-componentes/banner-de-feedback.md` e `design-system/04-componentes/card-de-erro.md`, e atualizar `design-system/README.md` (`v1.6.0`, 19 componentes) e `design-system/CHANGELOG.md`.
- [x] **T010** Implementar `FeedbackBanner` em `src/view/components/feedbackBanner.tsx` usando apenas tokens de `@/view/theme` (`banner.error.*` / `banner.warning.*`, `border.thin`, `banner.radius`), ícone explícito (`wifi-off` para `connection`, `alert-circle` para os demais), `accessibilityRole="alert"`, `accessibilityLiveRegion="assertive"`, animação leve respeitando `useReduceMotion` (`0 ms` quando reduzido) e botões opcionais (`Tentar novamente`, `Fechar`, `Continuar offline`) com alvo `>= 48 dp`.
- [x] **T011** Implementar `ErrorStateCard` em `src/view/components/errorStateCard.tsx` para estados bloqueantes, com ícone em destaque (`wifi-off` / `alert-circle`), título acolhedor, descrição acionável, animação respeitando `useReduceMotion` e botões `ExpressiveButton` (`Tentar novamente` com `icon="refresh"` + ação secundária opcional `Voltar aos Jogos` / `Continuar offline`).
- [x] **T012** Evoluir `ExpressiveTextField` em `src/view/components/expressiveTextField.tsx`: usar `accessibilityLiveRegion="assertive"` e `accessibilityRole="alert"` quando `hasError` for verdadeiro, associar erro ao `TextInput`, aplicar `maxFontSizeMultiplier` e ocultar ícones decorativos da árvore de acessibilidade.

### Fase 1.5: ViewModels, Views e Rota Fina — Multiplayer & Núcleo Global
- [x] **T013** Atualizar `useAdedonhaViewModel.ts`, `useCidadeDormeLobbyViewModel.ts`, `useCidadeDormeRoomSyncViewModel.ts`, `useCidadeDormeViewModel.ts` e `useDesenhoViewModel.ts`: expor `errorVisualKind`, `errorFieldTarget`, `clearError`, detectar jogador expulso (`PLAYER_KICKED` / ausência em `players`) limpando a sala e exibindo aviso claro, corrigir abort do timeout de 10s no Cidade Dorme, fechar `catch` sem `else` (`finalizeOnZero` na Adedonha; `handleUndoElement`, `handleClearCanvas`, `handleFinishTurn` no Desenho) e corrigir `handleSubmitGuess` no Desenho para usar tom `'error'`.
- [x] **T014** Atualizar `src/view/components/multiplayerEntrySection.tsx`, `adedonhaLobbySection.tsx`, `desenhoLobbySection.tsx`, `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx` e `src/view/desenho.tsx`: integrar `FeedbackBanner`, destacar `Seu Apelido` / `Código PIN da Sala` com `errorText` no apelido duplicado/PIN mantendo o PIN preenchido, limpar erro ao digitar/trocar aba, rolar para o erro visível, substituir os 5 banners artesanais e garantir botão de saída/cancelar em loadings e erros.
- [x] **T015** Atualizar ViewModels do Núcleo Global (`useTeamsViewModel.ts`, `useWelcomeViewModel.ts`, `useHubViewModel.ts`, `useScoreboardViewModel.ts`, `useThemePreferenceViewModel.ts`, `useSoundPreferenceViewModel.ts`): separar `fieldError` de `error` global em Equipes, separar `actionError` (reset) de `error` (carga) em Boas-vindas/Placar, desacoplar `getScoreboard()` do catálogo no Início, adicionar `clearError`/`retry` em Tema/Som e revisar mensagens secas.
- [x] **T016** Atualizar Views do Núcleo e App (`src/view/teams.tsx`, `src/view/index.tsx`, `src/view/welcome.tsx`, `src/view/scoreboard.tsx`, `src/view/+not-found.tsx`, `src/app/+not-found.tsx`, `src/app/_layout.tsx`): manter `AppHeader` e `ShortNavigationBar` montados em erros do Início e Placar, usar `FeedbackBanner` e `ErrorStateCard` sem apagar o pódio/ranking no erro de reset, exibir erros de Tema/Som no `_layout.tsx` com `ErrorBoundary` global e criar rota fina `+not-found.tsx`.

### Fase 1.6: Testes de Componentes, Hooks, Mocks e Portão Final (Fase 1)
- [x] **T017** Criar `tests/components/feedbackBanner.test.tsx` e `tests/components/errorStateCard.test.tsx`, e atualizar `tests/components/expressiveTextField.test.tsx` e `tests/components/multiplayerEntryAndLobby.test.tsx` (incluindo cenário completo `#198`).
- [x] **T018** Atualizar testes em `tests/hooks/` e `tests/mocks/` para Adedonha, Cidade Dorme, Desenho, Equipes, Início, Boas-vindas, Placar, Tema e Som.
- [x] **T019** Executar `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) e confirmar **0 violações** antes do PR 1.

---

## 📦 ENTREGA 2 — FASE 2 (PR 2): Jogos em 1 Celular (`UC03`, `UC04`, `UC05`, `UC09`, `UC10`, `UC11`)

### Fase 2.1: Infraestrutura & Casos de Uso (`src/model/`, `src/infra/`, `src/usecase/`, `tests/unit/`)
- [ ] **T020** Atualizar DataSources locais (`asyncStorageTeamDataSource.ts`, `asyncStorageMatchSettingsDataSource.ts`, `memoryGameCatalogDataSource.ts`, `memoryIbgeForcaDataSource.ts`, `memoryOpenContentDataSource.ts`, `memoryQuemSouEuDataSource.ts`, `memoryVerseDataSource.ts`): aplicar `code: 'STORAGE'` + `cause`, recuperação segura de JSON corrompido em equipes/preferências e degradação graciosa para catálogo base.
- [ ] **T021** Atualizar `src/model/datasources/iVerseDataSource.ts` (sinalização compatível de modo offline/tradução real) e `src/infra/datasources/helloAoVerseDataSource.ts` (converter `TypeError`/`AbortError` em `DataSourceError(..., { code: 'CONNECTION' })` e informar fallback offline).
- [ ] **T022** Atualizar `src/infra/services/expoSensorsTiltSensorService.ts` para reportar falhas de inscrição/permissão do acelerômetro sem engolir silenciosamente.
- [ ] **T023** Atualizar `src/usecase/pgPlayUseCases.ts`, `quemSouEuUseCases.ts`, `versiculoUseCases.ts`, `termometroUseCases.ts` e `gameFeedbackUseCases.ts`: validar listas vazias e `teamId`, não assumir som ligado (`true`) em falha de leitura do storage, proteger promises com `.catch` e revisar mensagens acionáveis.
- [ ] **T024** Atualizar e adicionar testes unitários em `tests/unit/` para todos os DataSources/UseCases modificados na Fase 2.

### Fase 2.2: ViewModels & Views dos 6 Jogos em 1 Celular
- [ ] **T025** Atualizar `useMimicaViewModel.ts` e `src/view/mimica.tsx`: separar `inlineError`/`categoryWarning` do erro fatal, pausar timer em erro, corrigir `handleRetry`, migrar para `FeedbackBanner` e `ErrorStateCard` (com `"Voltar aos Jogos"`, `icon="refresh"` e `useHardwareBackGuard` desligado em erro).
- [ ] **T026** Atualizar `useQuizViewModel.ts` e `src/view/quiz.tsx`: fechar `catch` sem `else` em `handleSelectOption`, corrigir falso `"Equipes Insuficientes"` em erro de carga, validar `0` perguntas em `handleStartTurn`, posicionar `FeedbackBanner` próximo à origem (incluindo dificuldade) e migrar tela fatal para `ErrorStateCard` com saída.
- [ ] **T027** Atualizar `useForcaViewModel.ts`, `src/view/forca.tsx` e `src/view/components/forcaSetupSection.tsx`: fechar `catch` sem `else` em `handleGuessLetter`, corrigir `handleRetry` em `word-result`, impedir tela em branco com `currentPuzzle === null`, migrar `categoryWarning` para `FeedbackBanner` próximo ao seletor e tela fatal para `ErrorStateCard` (`icon="refresh"` + saída).
- [ ] **T028** Atualizar `useQuemSouEuViewModel.ts` e `src/view/quem-sou-eu.tsx`: expor falha do sensor de inclinação com `FeedbackBanner` + botão para alternar para **Modo Botões**, tornar `FeedbackBanner` visível em todas as fases (inclusive perto do botão de resumo), e corrigir falso `"Equipes Insuficientes"` usando `ErrorStateCard` com `reloadTeams`.
- [ ] **T029** Atualizar `useVersiculoViewModel.ts` e `src/view/versiculo.tsx`: exibir aviso discreto de modo offline com a tradução real carregada (`Bíblia Livre`), migrar banner artesanal para `FeedbackBanner` visível no setup/review, e corrigir falso `"Equipes Insuficientes"` com `ErrorStateCard`.
- [ ] **T030** Atualizar `useTermometroViewModel.ts` e `src/view/termometro.tsx`: fechar os **12 `catch` sem `else`** e proteger os **2 handlers de saída** (`handleBackToHub`, `handleConfirmExit`), tornar `FeedbackBanner` visível em todas as etapas (`setup`, `turn`, `summary`, `prayer`, `closed`), evitar `ValidationError` fantasma em `00:00` ao minimizar, e migrar tela fatal para `ErrorStateCard` com `"Voltar aos Jogos"`.

### Fase 2.3: Testes de Hooks, Mocks e Portão Final (Fase 2)
- [ ] **T031** Atualizar e expandir testes em `tests/hooks/` e `tests/mocks/` para Mímica, Quiz, Forca, Quem Sou Eu?, Complete o Versículo e Termômetro de Pedidos.
- [ ] **T032** Executar `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) e confirmar **0 violações** antes do PR 2 e validação final de encerramento da `#187` e `#198`.
