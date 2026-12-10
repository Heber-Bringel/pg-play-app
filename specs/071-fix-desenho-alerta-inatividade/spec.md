# 📋 Especificação de Funcionalidade (`spec.md`): Alerta de Início de Turno e Detecção de Inatividade do Desenhista no Desenho Relâmpago

- **Branch da Feature:** `fix/190-desenho-alerta-inatividade`
- **Criado em:** 2026-12-08
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC12` (`RF09`, `RF10`, `RF41`, `RF42`, `RNF06`, `RNF07`, `RNF08`, `RNF09`, `RNF11`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `docs/jogos/desenho-relampago.md`, `design-system/01-principios.md` (Princípio 3)
- **Issue vinculada:** `#190` (`Heber-Bringel/pg-play-app#190`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Alerta multissensorial de "Sua vez de desenhar!" ao iniciar o turno (Prioridade: P1)

Como **Desenhista da vez** no *Desenho Relâmpago* (`UC12`), quero receber um alerta imediato (destaque visual persistente até o primeiro traço, som quando habilitado e vibração háptica respeitando *Reduzir movimento*) assim que meu turno começar, para perceber prontamente que é minha vez de desenhar e não desperdiçar metade do cronômetro.

**Por que esta prioridade:** No teste real com 5 jogadores (sala `NB7J38`), o turno do desenhista iniciou em silêncio e o card da palavra sumiu após `5 s`, levando desenhistas distraídos na conversa presencial a só perceberem sua vez após `18 s` a `51 s` de turno corrido.

**Como testar independentemente:** Iniciar um turno de *Desenho Relâmpago* com 2+ jogadores (em memória e via Cloudflare), verificar que apenas o cliente do Desenhista dispara `notifyDrawerTurnStart({ reduceMotion })`, exibe destaque visual com `card.bgHighlight` / `card.borderHighlight` e mantém lembrete ativo acima do quadro até o primeiro traço ser registrado.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um novo turno (`phase === 'drawing'`) começa na sala e o jogador local é o `currentDrawerId`, **Quando** a tela da arena carrega o turno, **Então** o sistema dispara uma única vez o alerta multissensorial (`notifyDrawerTurnStart`: áudio `playGameStart` se `soundEnabled === true` + vibração `triggerHit` se `reduceMotion === false`) e destaca o card/cabeçalho *"Sua vez de desenhar!"* com `card.bgHighlight`, `card.borderHighlight`, `ExpressiveTag` (`icon="bell-ring"`, `tone="highlight"`) e `accessibilityLiveRegion="assertive"`.
2. **Dado** que o jogador local é um **Adivinhador** (`playerId !== currentDrawerId`), **Quando** o turno começa, **Então** ele **não** recebe o alerta sonoro/háptico de desenhista nem qualquer informação da palavra secreta (`RNF11`).
3. **Dado** que os `5 segundos` iniciais de exibição automática da palavra (`RF42`) terminam e o Desenhista ainda não fez nenhum traço (`!hasDrawerStarted`), **Quando** o card inicial da palavra recolhe para expandir o `DrawingCanvas`, **Então** permanece visível um banner compacto de lembrete (*"Sua vez de desenhar! Faça o primeiro traço no quadro ou toque em Espiar palavra."*) que desaparece imediatamente assim que o primeiro elemento é desenhado.

---

### História de Usuário 2 — Aviso aos adivinhadores e "cutucada" após 15s de inatividade (Prioridade: P1)

Como **Adivinhador** aguardando o desenho na sala, quero ser avisado quando o desenhista passar `15 segundos` sem fazer nenhum traço e poder acionar um botão *"Cutucar desenhista"*, para chamar a atenção dele na roda sem ficar olhando para uma tela muda.

**Por que esta prioridade:** Durante o teste multiplayer, os adivinhadores ficaram `60–70 s` diante do texto estático *"Aguardando o desenhista começar..."* sem saber se o jogo travou ou se o colega apenas não viu o turno, chutando palavras às cegas.

**Como testar independentemente:** Avançar `15 s` em um turno sem adicionar elementos ao `DrawingCanvas`; validar que os adivinhadores passam a ver o `FeedbackBanner` de inatividade com o botão *"Cutucar desenhista"* e que, ao tocá-lo, o servidor incrementa `nudgeCount` e o aparelho do desenhista recebe alerta sonoro/tátil/visual (`notifyDrawerNudge`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o turno está em `phase === 'drawing'` há `15 segundos` ou mais e `hasDrawerStarted === false`, **Quando** o cronômetro atinge essa marca, **Então** os adivinhadores visualizam um `FeedbackBanner` (`tone="warning"`, `icon="clock-alert-outline"`) informando *"O desenhista ainda não começou"* e disponibilizando a ação *"Cutucar desenhista"*, enquanto o Desenhista recebe um lembrete automático (`notifyDrawerNudge`).
2. **Dado** que o banner de inatividade está visível para um Adivinhador, **Quando** ele toca em *"Cutucar desenhista"*, **Então** a ação `nudgeDesenhoDrawer` é registrada na sala (`nudgeCount` incrementado e `lastNudgedBy` preenchido com o apelido) e o aparelho do Desenhista emite alerta (`notifyDrawerNudge`) e exibe *"A sala está esperando seu primeiro traço!"*.
3. **Dado** que o Desenhista fez ao menos um traço (`addElement`) e depois usou *"Desfazer"* ou *"Limpar"* deixando `elements.length === 0`, **Quando** o tempo ultrapassa `15 segundos`, **Então** `hasDrawerStarted` permanece `true` e o sistema **não** exibe falso aviso de inatividade.

---

### História de Usuário 3 — Encerramento antecipado (pulo de turno) por inatividade prolongada (Prioridade: P2)

Como **participante da sala de Desenho Relâmpago**, quero que o turno seja encerrado antecipadamente caso o desenhista permaneça completamente inativo por `30 segundos` desde o início do turno, exibindo aviso claro a todos os jogadores, para que a rodada do Pequeno Grupo não fique travada por `90–120 segundos` quando alguém largou o celular.

**Por que esta prioridade:** Evita turnos mortos inteiros em salas com muitos jogadores, mantendo o ritmo dinâmico exigido em encontros presenciais.

**Como testar independentemente:** Iniciar um turno sem nenhum traço e avançar `30 s`; verificar que o turno transiciona para `turn_summary` com `lastTurnEndReason === 'drawer_inactive'`, sem pontuar ninguém, e que `DesenhoScreen` renderiza o `StatusBannerCard` informando o pulo por inatividade.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o turno está em `phase === 'drawing'` e `hasDrawerStarted === false`, **Quando** decorrem `30 segundos` sem nenhum traço registrado, **Então** o sistema encerra o turno antecipadamente com motivo `'drawer_inactive'`, transicionando a sala para `phase === 'turn_summary'` com `0 pts` distribuídos.
2. **Dado** que a sala entrou em `phase === 'turn_summary'` com `lastTurnEndReason === 'drawer_inactive'`, **Quando** os jogadores visualizam o resumo do turno, **Então** todos veem um `StatusBannerCard` (`tone="warning"`, `icon="timer-off-outline"`) explicando que o turno de `[Desenhista]` foi pulado por inatividade e revelando qual era a palavra sorteada, permitindo avançar normalmente ao próximo turno.

---

### Casos de Borda (Edge Cases)

- **`prefers-reduced-motion` ativo (`RNF09`):** Quando `useReduceMotion()` retorna `true`, animações de escala/pulsação e vibrações hápticas de alerta/cutucada são suprimidas, mantendo o destaque visual estático (`card.bgHighlight` + ícone + texto) e o som (se habilitado).
- **Preferência de som desligada:** Quando o usuário desabilitou sons do jogo (`soundPreferenceUseCases.isSoundEnabled() === false`), `notifyDrawerTurnStart` e `notifyDrawerNudge` não reproduzem áudio, acionando apenas feedback visual e háptico (se `!reduceMotion`).
- **Múltiplas cutucadas simultâneas:** O botão *"Cutucar desenhista"* aplica bloqueio temporário/cooldown local após o envio para evitar flood de requisições e múltiplos sons sobrepostos no aparelho do desenhista, e o servidor rejeita cutucadas caso `hasDrawerStarted` já seja `true` ou o próprio desenhista tente se cutucar.
- **Corrida entre 1º traço e pulo de 30s:** Se o desenhista enviar o primeiro traço antes de o servidor processar `finishDesenhoTurn(..., 'drawer_inactive')`, o servidor ignora o encerramento por inatividade de forma idempotente (`if (room.hasDrawerStarted || room.elements.length > 0) return state`), preservando o turno ativo.
- **Modo offline (`MemoryMultiplayerRoomService`):** Todas as regras de `hasDrawerStarted`, `nudgeDesenhoDrawer` e `lastTurnEndReason = 'drawer_inactive'` funcionam de maneira idêntica na implementação em memória e no Durable Object Cloudflare.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (Alerta Inicial do Desenhista)**: Ao iniciar cada turno (`currentTurnKey`), `useDesenhoViewModel` deve acionar `IGameFeedbackUseCases.notifyDrawerTurnStart({ reduceMotion })` apenas para o Desenhista da vez e manter sinalização visual ativa até o primeiro traço (`hasDrawerStarted === true`).
- **`RF-02` (Rastreamento de Início Real do Desenho)**: `MemoryMultiplayerRoomService` e `desenhoEngine.ts` (Cloudflare) devem manter `hasDrawerStarted: boolean` em `DesenhoRoom`, iniciando em `false` a cada `startDesenhoTurn` e passando irreversivelmente a `true` no primeiro `addDesenhoElement` do turno (mesmo que o desenhista use *Desfazer* ou *Limpar* depois).
- **`RF-03` (Aviso de 15s e Cutucada)**: Após `DESENHO_INACTIVITY_WARNING_SECONDS` (`15 s`) sem traço (`!hasDrawerStarted`), a UI dos adivinhadores deve exibir aviso de inatividade com ação *"Cutucar desenhista"* (`IDesenhoUseCases.nudgeDrawer`), notificando o desenhista via `notifyDrawerNudge`.
- **`RF-04` (Pulo Automático aos 30s de Inatividade)**: Após `DESENHO_INACTIVITY_SKIP_SECONDS` (`30 s`) sem nenhum traço (`!hasDrawerStarted`), o turno deve ser encerrado com `lastTurnEndReason: 'drawer_inactive'`, exibindo aviso claro a toda a sala em `turn_summary`.
- **`RF-05` (Design System Estrito)**: A tela `src/view/desenho.tsx` deve usar exclusivamente componentes de `@/view/components/` (`FeedbackBanner`, `StatusBannerCard`, `ExpressiveTag`, `ExpressiveButton`) e tokens de `@/view/theme` via `useTheme()`, sem violar `DS-BORDA-ESTADO` ou `DS-NUMERO-MAGICO`.

### Entidades e Contratos de Domínio Envolvidos (`src/model/`)
- **`DesenhoTurnEndReason`** (`src/model/entities/multiplayerSession.ts`): `'timeout' | 'all_guessed' | 'drawer_left' | 'drawer_inactive'`.
- **`DesenhoRoom`** (`src/model/entities/multiplayerSession.ts`): campos `hasDrawerStarted?: boolean`, `nudgeCount?: number`, `lastNudgedBy?: string | null` e `lastTurnEndReason?: DesenhoTurnEndReason | null`.
- **`IDesenhoRoomService`** (`src/model/services/iDesenhoRoomService.ts`): `nudgeDesenhoDrawer(roomId: string, playerId: string): Promise<DesenhoRoom>` e parâmetro opcional `reason?: DesenhoTurnEndReason` em `finishDesenhoTurn`.
- **`IGameFeedbackUseCases`** (`src/usecase/iGameFeedbackUseCases.ts`): `notifyDrawerTurnStart(options: TimerFeedbackOptions): Promise<void>` e `notifyDrawerNudge(options: TimerFeedbackOptions): Promise<void>`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade Multissensorial)**: Nenhum estado (vez de desenhar, inatividade aos 15s ou turno pulado aos 30s) depende apenas de cor ou apenas de som; todos combinam **cor semântica + forma/borda de componente + ícone + rótulo textual + `accessibilityLiveRegion`** e respeitam `useReduceMotion` (`RNF06`, `RNF08`, `RNF09`).
- **`CS-02` (Alvos de Toque)**: O botão de ação *"Cutucar desenhista"* respeita alvo mínimo `>= 48 dp × 48 dp` (`RNF07`).
- **`CS-03` (Paridade Offline/Online e Testes)**: Cobertura de regressão em `tests/unit/`, `tests/hooks/` e `tests/mocks/` validando alerta inicial, cutucada, proteção ao limpar tela e pulo por inatividade.
- **`CS-04` (Arquitetura MVVM & Design System)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) executa com **0 violações e 0 erros**.
