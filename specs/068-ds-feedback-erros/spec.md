# 📋 Especificação de Funcionalidade (`spec.md`): Padronizar e Aprimorar o Feedback Visual, Acessível e Textual de Erros

- **Branch da Feature:** `feat/068-ds-feedback-erros` (Fase 1) e `feat/068-ds-feedback-erros-fase-2` (Fase 2) — entrega planejada em **2 PRs revisáveis**
- **Criado em:** 2026-12-08
- **Status:** Aprovado (Fase 1 em execução)
- **Caso(s) de Uso / Requisito(s):** Transversal (`UC01–UC12`, `RNF04`, `RNF06`, `RNF07`, `RNF08`, `RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `design-system/02-tokens.md`, `design-system/03-fundamentos.md`, `design-system/06-acessibilidade.md`
- **Issue(s) vinculada(s):** `#187` (principal) · `#198` (critério de aceitação do bug de apelido duplicado — mantida aberta até aprovação dos critérios)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Entrada em sala multiplayer com apelido duplicado, PIN inválido ou PIN de outro jogo (`#198`) (Prioridade: P1 · Fase 1)

Como participante tentando entrar ou criar uma sala multiplayer (*Adedonha Bíblica*, *Cidade Dorme* ou *Desenho Relâmpago*), quando eu informar um apelido já usado na sala, um código PIN inexistente ou um código pertencente a outro minigame, quero ver imediatamente uma mensagem clara, visível junto ao campo e com orientação do que fazer, mantendo o código PIN preenchido e sem esperar dezenas de segundos nem ver textos genéricos.

**Por que esta prioridade:** É o principal ponto de atrito em dinâmicas presenciais de grupo (`#198`), pois hoje o jogador fica preso no botão *"Entrando..."* ou recebe banner genérico fora da área visível sem saber que basta trocar o apelido.

**Como testar independentemente:** Simular entrada com apelido duplicado (inclusive com acentos/maiúsculas diferentes ou contendo palavras como `api`/`anon`), PIN inexistente, PIN de outro jogo e falha de conexão nos modos online (`CloudflareMultiplayerRoomService` + `cloudflare/realtime-signaling`) e offline (`MemoryMultiplayerRoomService`), verificando o estado nas ViewModels e a renderização em `MultiplayerEntrySection`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que já existe um jogador chamado `"Ana"` na sala de PIN `"8NJRQC"` (online ou em memória), **Quando** outra pessoa tenta entrar com `"Ana"` (ou `"ána"`), **Então** o sistema retorna rapidamente o erro específico (`code: 'DUPLICATE_NICKNAME'`), exibe a mensagem acionável *"O apelido \"Ana\" já está em uso nesta sala. Escolha outro apelido e tente novamente."*, destaca o campo `"Seu Apelido"` com `errorText`, mantém o `"Código PIN da Sala"` preenchido e garante visibilidade do feedback mesmo com o teclado aberto.
2. **Dado** que um erro de entrada está visível em `MultiplayerEntrySection`, **Quando** o usuário edita `"Seu Apelido"`, altera `"Código PIN da Sala"` ou alterna entre `"Criar Sala"` e `"Entrar com PIN"`, **Então** o erro anterior é limpo imediatamente.
3. **Dado** que o usuário digita o PIN válido de uma sala de *Adedonha Bíblica* dentro da tela de *Desenho Relâmpago*, **Quando** confirma a entrada, **Então** recebe uma mensagem informando a qual jogo o PIN pertence e como proceder (ex.: *"Este código PIN pertence a uma sala de Adedonha Bíblica. Abra esse jogo e entre por lá."*).
4. **Dado** que ocorre falha de rede ou tempo limite ao entrar/criar sala no *Cidade Dorme*, **Quando** o timeout da UI dispara, **Então** a requisição subjacente é abortada para evitar entrada fantasma em atraso e posterior auto-duplicação de apelido.

---

### História de Usuário 2 — Componentes padronizados do Design System (`FeedbackBanner`, `ErrorStateCard`) e `ExpressiveTextField` acessível (Prioridade: P1 · Fase 1)

Como participante ou líder de Pequeno Grupo (incluindo pessoas com baixa visão, daltonismo ou usuários de leitor de tela como TalkBack/VoiceOver), quando ocorrer qualquer aviso ou falha no aplicativo, quero visualizar um componente padronizado de erro/alerta com ícone explícito, borda, cor semântica, anúncio imediato por leitor de tela, animação suave respeitando redução de movimento e botões de recuperação fáceis de tocar (`>= 48 dp`).

**Por que esta prioridade:** Elimina mais de uma dezena de banners artesanais divergentes em `src/view/` e garante conformidade estrutural com WCAG 1.4.1, 1.4.3, 1.4.11 e `RNF06–RNF09`.

**Como testar independentemente:** Renderizar `FeedbackBanner`, `ErrorStateCard` e `ExpressiveTextField` nos testes de componentes (`tests/components/`) nos modos claro e escuro, com `useReduceMotion` ativo e inativo, verificando roles, live regions, ícones (`alert-circle` vs `wifi-off`), contraste via tokens de `theme.ts` e dimensões mínimas de toque.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `FeedbackBanner` é renderizado com `tone="error"` ou `kind="connection"`, **Quando** aparece na tela, **Então** combina fundo `banner.error.bg`, borda `border.thin` com `banner.error.border`, ícone explícito (`wifi-off` para conexão ou `alert-circle` para validação/erro geral), `accessibilityRole="alert"`, `accessibilityLiveRegion="assertive"`, e animação leve de entrada que dura `0 ms` quando `useReduceMotion` está ativado.
2. **Dado** que `FeedbackBanner` recebe ações opcionais (`onRetry`, `onDismiss`, `onOffline`), **Quando** exibido, **Então** os botões *"Tentar novamente"*, *"Fechar"* ou *"Continuar offline"* possuem área de toque mínima de `48 dp × 48 dp` (sem números ou cores literais fora de `theme.ts`).
3. **Dado** que uma tela ou seção sofre erro bloqueante de carregamento, **Quando** exibe `ErrorStateCard`, **Então** mostra título acolhedor (sem jargões técnicos), descrição acionável, ícone de destaque (`wifi-off` ou `alert-circle`), botão primário de recuperação (*"Tentar novamente"*, com ícone `refresh`) e ação secundária opcional (*"Voltar aos Jogos"* ou *"Continuar offline"*).
4. **Dado** que `ExpressiveTextField` recebe `errorText`, **Quando** o erro aparece, **Então** a linha auxiliar anuncia com `accessibilityLiveRegion="assertive"` e `accessibilityRole="alert"`, o campo associa o erro ao leitor de tela e respeita `maxFontSizeMultiplier`.

---

### História de Usuário 3 — Eliminação de erros silenciosos, fantasmas e telas bloqueantes sem saída no Multiplayer (`UC07`, `UC08`, `UC12`) e Núcleo Global (`UC01`, `UC02`, `UC06`, Boas-vindas, Tema/Som) (Prioridade: P1 · Fase 1)

Como usuário navegando pelas telas principais (*Boas-vindas*, *Início*, *Equipes*, *Placar*) ou jogando uma sala multiplayer (*Cidade Dorme*, *Adedonha Bíblica*, *Desenho Relâmpago*), quando uma ação falhar — como salvar tema/som, carregar/zerar placar, cadastrar/remover equipe, finalizar turno ou enviar palpite —, quero receber feedback claro no local correto sem perder a navegação do app nem ficar preso em telas sem saída.

**Por que esta prioridade:** Hoje existem erros produzidos pelas ViewModels que nunca aparecem na UI (Tema/Som, `teams.tsx` retry/clear), erros exibidos como informação azul (`handleSubmitGuess` no Desenho), blocos `catch` sem `else` que engolem exceções e telas de erro que escondem `AppHeader` e `ShortNavigationBar`.

**Como testar independentemente:** Simular falhas nos DataSources/Services via mocks nos testes de hooks (`tests/hooks/`) e testes de tela (`tests/mocks/`), garantindo que nenhuma exceção seja silenciada e toda tela mantenha saída/recuperação.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário altera o tema ou o som no cabeçalho global (`_layout.tsx`) e o `AsyncStorage` falha ao salvar, **Quando** a ViewModel captura o erro, **Então** o aplicativo exibe `FeedbackBanner` global com mensagem clara e opção de fechar/tentar novamente em vez de ignorar o erro em silêncio.
2. **Dado** que o usuário está em *Equipes* (`teams.tsx`) e falha o carregamento, a remoção de uma equipe ou o início da rodada com menos de 2 equipes, **Quando** o erro ocorre, **Então** erros de validação do nome ficam no `ExpressiveTextField` e erros gerais/de carga aparecem em `FeedbackBanner` com botão `"Tentar novamente"` e `"Fechar"` (sem falso estado vazio nem erro preso em campo desabilitado).
3. **Dado** que ocorre falha ao carregar ou zerar o placar em *Boas-vindas* (`welcome.tsx`), *Placar* (`scoreboard.tsx`) ou ao filtrar jogos em *Início* (`index.tsx`), **Quando** o erro é exibido, **Então** *Início* e *Placar* mantêm `AppHeader` e `ShortNavigationBar` montados, falha em `getScoreboard()` no *Início* não bloqueia o catálogo de minigames, e falha ao zerar o placar exibe `FeedbackBanner` mantendo o ranking/pódio visível.
4. **Dado** que ocorre erro durante uma partida de *Adedonha*, *Cidade Dorme* ou *Desenho Relâmpago* (ex.: `finalizeOnZero`, `handleUndoElement`, `handleClearCanvas`, `handleFinishTurn`, `handleSubmitGuess`), **Quando** qualquer erro (de domínio ou inesperado) acontece, **Então** nenhum `catch` engole o erro silenciosamente, o erro de palpite no Desenho usa tom `'error'` (nunca azul `'info'`), os banners usam `FeedbackBanner` e nenhuma tela de loading/erro bloqueante fica sem botão de voltar/cancelar.
5. **Dado** que o usuário navega para uma rota inexistente no Expo Router ou ocorre erro inesperado de renderização, **Quando** o fallback do `_layout.tsx` / `+not-found` é acionado, **Então** o usuário vê `ErrorStateCard` acolhedor com botão para retornar ao Início.

---

### História de Usuário 4 — Padronização de erros, recuperação e avisos offline/sensor nos 6 jogos em 1 celular (`UC03`, `UC04`, `UC05`, `UC09`, `UC10`, `UC11`) (Prioridade: P2 · Fase 2)

Como participante ou líder conduzindo um jogo em 1 celular (*Mímica*, *Quiz*, *Forca*, *Quem Sou Eu?*, *Complete o Versículo*, *Termômetro de Pedidos*), quando houver falha de leitura local, ausência de palavras/cartas, falha de conexão em passagens bíblicas ou falha no sensor de inclinação, quero entender o motivo no local onde estou interagindo, com opções reais de recuperação (tentar novamente, continuar offline, alternar para botões ou voltar aos jogos).

**Por que esta prioridade:** Isola em uma segunda entrega revisável (PR 2) a migração completa das 6 arenas de 1 celular, fechando 15+ blocos `catch` sem `else`, eliminando banners sem ícone e corrigindo falsos estados de `"Equipes Insuficientes"`.

**Como testar independentemente:** Executar suítes unitárias, de hooks e de mocks das 6 telas simulando falhas de `AsyncStorage`, rede offline na API de versículos (`HelloAoVerseDataSource`), erro de acelerômetro (`ExpoSensorsTiltSensorService`) e pacotes sem itens na dificuldade selecionada.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que falha a leitura do `AsyncStorage` em *Quiz*, *Forca*, *Quem Sou Eu?* ou *Complete o Versículo*, **Quando** a tela abre com `teams = []`, **Então** exibe `ErrorStateCard` com `"Tentar novamente"` (`icon="refresh"`) e `"Voltar aos Jogos"`, nunca o falso estado vazio `"Equipes Insuficientes"`, e com `useHardwareBackGuard` desativado durante o estado de erro para não prender o usuário no Android.
2. **Dado** que o usuário escolhe uma combinação de pacotes/dificuldade inválida ou sem itens em *Mímica*, *Quiz*, *Forca*, *Quem Sou Eu?* ou *Termômetro*, **Quando** o aviso aparece, **Então** é renderizado via `FeedbackBanner` (com ícone explícito, `accessibilityLiveRegion="assertive"`, botão de fechar e ação corretiva quando aplicável) próximo ao controle que disparou o aviso.
3. **Dado** que o usuário está no *Termômetro de Pedidos* (`UC11`) em qualquer etapa (`setup`, `turn`, `summary`, `prayer`, `closed`), **Quando** qualquer handler assíncrono falha (incluindo saída da sessão), **Então** nenhum erro é engolido por `catch` sem `else` e o feedback fica visível na etapa ativa (sem disparo de erro fantasma ao minimizar o app com tempo em `00:00`).
4. **Dado** que o aparelho está sem internet ou ocorre timeout ao buscar passagens em *Complete o Versículo* (`UC10`), **Quando** o sistema recorre às passagens locais (`MemoryVerseDataSource`), **Então** exibe aviso discreto de modo offline informando a tradução disponível (`Bíblia Livre`) em vez de exibir silenciosamente uma versão diferente da escolhida.
5. **Dado** que o sensor de inclinação falha em runtime no *Quem Sou Eu?* (`UC09`), **Quando** a inscrição no acelerômetro falha ou não está disponível, **Então** a tela exibe `FeedbackBanner` claro e oferece botão acessível para alternar imediatamente para o **Modo Botões**.

---

### Casos de Borda (Edge Cases)

- **Apelido duplicado com caracteres/termos especiais:** Um jogador tenta entrar usando `"API"`, `"Ana"` vs `"Ána"` ou `"  Lucas  "`; a verificação normaliza espaços e diacríticos e nunca mascara `duplicate_nickname` como erro genérico de conflito ou jargão técnico.
- **Erros de `AsyncStorage` / armazenamento corrompido:** `DataSourceError` de armazenamento local recebe `code: 'STORAGE'` e preserva `cause`, evitando que falhas locais exibam ícone `wifi-off` de conexão; preferências corrompidas ou ilegíveis em `AsyncStorageMatchSettingsDataSource` degradam com segurança para padrões quando aplicável.
- **Protótipo de `DomainError`:** `DomainError` e subclasses mantêm `Object.setPrototypeOf(this, new.target.prototype)` para garantir que `err instanceof DomainError` funcione em qualquer alvo de transpilação.
- **Redução de movimento (`RNF09`):** Quando `AccessibilityInfo.isReduceMotionEnabled()` está ativo, a animação de entrada de `FeedbackBanner` e `ErrorStateCard` ocorre instantaneamente (`0 ms`).
- **Erro durante partida com cronômetro ativo (Mímica/Quiz/Forca/Quem Sou Eu?):** Falhas ao salvar configurações ou pontuação não devem destruir o turno em andamento nem deixar o cronômetro rodando invisivelmente por trás de uma tela bloqueante.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (Domínio de Erros):** Atualizar `src/model/errors.ts` com `Object.setPrototypeOf`, adicionar os códigos `'DUPLICATE_NICKNAME'`, `'WRONG_GAME'` e `'PLAYER_KICKED'` em `DomainErrorCode`, ajustar o código padrão de `DataSourceError` para `'UNKNOWN'` quando não especificado (exigindo `'CONNECTION'` apenas em erros reais de rede) e criar `src/model/entities/errorFeedback.ts` (`ErrorVisualKind` e `ErrorFieldTarget`) para consumo seguro pela View.
- **`RF-02` (Backend Cloudflare — escopo mínimo de erros):** Atualizar `cloudflare/realtime-signaling/src/` (`index.ts`, `multiplayerRoomDO.ts`, `adedonhaEngine.ts`, `cidadeDormeEngine.ts`, `desenhoEngine.ts`, `roomTypes.ts`) para emitir `code: 'duplicate_nickname'` no apelido duplicado com orientação acionável, informar o nome legível do jogo quando `code: 'wrong_game'`, notificar/rejeitar jogador expulso com `code: 'player_kicked'` (encerrando socket `4403` e HTTP `403`, sem `401` genérico nem downgrade silencioso para convidado), limpar mensagens técnicas do Worker e proteger o `fetch` raiz com `try/catch` retornando JSON com CORS.
- **`RF-03` (Apelido Duplicado e Expulsão Ponta a Ponta — `#198`):** Corrigir `CloudflareMultiplayerRoomService` (mapeando `duplicate_nickname`, `wrong_game` e `player_kicked` + limpeza de sessão), `MemoryMultiplayerRoomService` (proibir *hijack* silencioso em Adedonha e Cidade Dorme), ViewModels multiplayer (incluindo abort/coordenação de timeout no Cidade Dorme e detecção de jogador expulso) e `MultiplayerEntrySection` (erro inline em `Seu Apelido`/`Código PIN da Sala`, preservação do PIN, visibilidade do erro com teclado aberto e limpeza ao editar/trocar aba).
- **`RF-04` (Componentes do Design System):** Criar `FeedbackBanner` e `ErrorStateCard` em `src/view/components/`, evoluir `ExpressiveTextField` (`accessibilityLiveRegion="assertive"` em erro, associação ao input e `maxFontSizeMultiplier`), e documentar ambos em `design-system/04-componentes/`, `design-system/README.md` (`v1.6.0`) e `design-system/CHANGELOG.md`.
- **`RF-05` (Mensagens Acionáveis e `catch` Completos):** Revisar todas as mensagens de erro em `src/infra/`, `src/usecase/` e `src/viewmodel/` para formato natural *"o que aconteceu + o que fazer"* sem jargões técnicos, e adicionar tratamento `else` em todos os blocos `catch (err: unknown)` que verificam `err instanceof DomainError`.
- **`RF-06` (Eliminação de Erros Fantasmas e Preservação de Navegação — Fase 1):** Exibir erros de Tema/Som no `_layout.tsx`, criar rota `+not-found.tsx`, separar erro de campo e erro global em `teams.tsx`, preservar `AppHeader` e `ShortNavigationBar` em `index.tsx` e `scoreboard.tsx`, corrigir erro de reset de placar em `welcome.tsx` e `scoreboard.tsx`, e migrar os 3 jogos multiplayer (`adedonha.tsx`, `cidade-dorme.tsx`, `desenho.tsx`).
- **`RF-07` (Padronização das Arenas de 1 Celular — Fase 2):** Migrar `mimica.tsx`, `quiz.tsx`, `forca.tsx`, `quem-sou-eu.tsx`, `versiculo.tsx` e `termometro.tsx` para `FeedbackBanner` e `ErrorStateCard`, corrigir falsos `"Equipes Insuficientes"`, proteger `useHardwareBackGuard` em erro e implementar avisos de modo offline (`UC10`) e fallback para Modo Botões (`UC09`).

### Entidades de Domínio Envolvidas (`src/model/`)
- **`ErrorVisualKind` e `ErrorFieldTarget`** (`src/model/entities/errorFeedback.ts`): tipos puros em TypeScript representando a classificação visual do erro (`'generic' | 'connection' | 'validation' | 'conflict' | 'auth' | 'storage'`) e o alvo de campo (`'nickname' | 'pin' | 'teamName' | 'general'`), sem dependências externas.
- **`DomainError` e subclasses** (`src/model/errors.ts`): `ValidationError`, `AuthError`, `DataSourceError`, `ConflictError` com `DomainErrorCode` e `cause?: unknown`.

### Fora do Escopo desta Spec (Serão tratados em Issues separadas)
- Bugs paralelos de regra de negócio levantados na varredura e explicitamente mantidos fora da `#187`:
  - `ConfirmModal` confirmando no `onRequestClose` quando `dismissable={false}`;
  - `EncounterPodium` agregando nós com `accessible` no container;
  - Contradição de limite de colunas `2..6` vs `1..15` na Adedonha e badge `"Enviado"` em `stop_countdown`;
  - `handleCopyPin` falso em Adedonha e Cidade Dorme;
  - Falha de TTS quebrando 5 transições de fase e trava permanente da noite no Cidade Dorme;
  - Eventos `room_closed` / WebSocket `4404`, quedas/reconexões de WebSocket e recuperação de token em `buildWsUrl` no Cloudflare: Issue dedicada `#207` (aberta para não inflar o PR 1 da `#187`);
  - Typo `'MATARIX'` (Forca), loop `-5 pts` na última carta (Mímica), `questionsPerTeam: 0` (Quiz), duplo clique em `nextTurn` (UC09/UC10), pausa da contagem pré-jogo em background e `useFocusEffect` ao voltar de `/teams`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Independência de Cor — WCAG 1.4.1):** 100% dos estados de erro e alerta combinam `banner.error.*` (ou `banner.warning.*`) + borda `border.thin` + ícone explícito (`alert-circle` ou `wifi-off`) + texto claro em português natural.
- **`CS-02` (Leitor de Tela & Ergonomia — WCAG 2.1 AA / `RNF07–RNF09`):** Anúncio imediato com `accessibilityRole="alert"` e `accessibilityLiveRegion="assertive"`, botões de ação/fechar com área `>= 48 dp × 48 dp`, `allowFontScaling` + `maxFontSizeMultiplier={1.5}` e animação de entrada de `0 ms` com `useReduceMotion`.
- **`CS-03` (Aceitação `#198`):** Entrada com apelido duplicado exibe erro específico com orientação clara em `Seu Apelido`, mantém o código PIN preenchido, sem demora artificial e coberta por testes de regressão automatizados.
- **`CS-04` (Testes Automatizados):** Novos testes em `tests/components/`, `tests/unit/`, `tests/hooks/` e `tests/mocks/` cobrindo todos os estados, ações de recuperação, acessibilidade e ausência de jargões técnicos.
- **`CS-05` (Portão Arquitetural):** `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) aprovado com **0 violações** ao final de cada fase.
