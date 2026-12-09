# 📋 Especificação de Funcionalidade (`spec.md`): Sincronização Autoritativa do Timer de Turno no Desenho Relâmpago

- **Branch da Feature:** `fix/195-desenho-sincronia-timer`
- **Criado em:** 2026-12-08
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC12` (`RF10`, `RF43`, `RF44`, `RNF02`, `RNF06`, `RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `docs/jogos/desenho-relampago.md`
- **Issue vinculada:** `#195` (`Heber-Bringel/pg-play-app#195`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Relógio único autoritativo do servidor com compensação de *clock skew* entre jogadores (Prioridade: P1)

Como **participante de uma sala multiplayer de Desenho Relâmpago** (`UC12`), quero que o cronômetro de cada turno derive exclusivamente do relógio do servidor (`phaseEndsAt` + `serverNow`) e exiba o mesmo valor em todos os celulares da roda (com tolerância máxima de `~1 s`), respeitando a regra configurada (ex.: `90 s`), para que a disputa de tempo entre desenhista e adivinhadores seja justa e previsível.

**Por que esta prioridade:** No teste multiplayer com 5 jogadores (sala `NB7J38`, regra `90 s`), `DesenhoUseCases.startMatch` e `advanceTurn` calculavam `phaseEndsAt` no relógio local do Moderador antes do envio HTTP, e os clientes subtraiam `Date.now()` puro sem compensar desvio de relógio (*clock skew*). Resultado: clientes viram `01:33` (`93 s`), `01:31` (`91 s`), `01:30` (`90 s`), `01:28` (`88 s`) e `01:23` (`83 s`) no mesmo turno.

**Como testar independentemente:** Simular 5 clientes com desvios de relógio local de `-3 s`, `-1 s`, `0 s`, `+2 s` e `+6 s` e latência de rede de `5 s` na chamada `startMatch`/`advanceTurn`; verificar que o servidor gera `phaseEndsAt = serverNow + 90_000 ms` no momento real de início do turno e que todos os 5 clientes exibem `90 s` (`01:30`, diferença `<= 1 s`), nunca acima da duração configurada (`turnDurationSeconds`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a sala está configurada com `turnDurationSeconds = 90` e a requisição de iniciar/avançar turno do Moderador leva `5 segundos` na rede até chegar ao servidor, **Quando** o servidor processa `startDesenhoTurn`, **Então** `phaseEndsAt` é calculado no relógio autoritativo do servidor no instante do processamento (`nowServer + 90_000 ms`), nascendo com os `90 segundos` integrais em vez de `85 segundos`.
2. **Dado** que 5 aparelhos conectados à mesma sala possuem relógios do sistema operacional desviados entre `-3 s` e `+6 s` em relação ao servidor, **Quando** recebem o snapshot do turno contendo `phaseEndsAt` e `serverNow`, **Então** cada `useDesenhoViewModel` estima `clockOffsetMs = Date.parse(serverNow) - Date.now()`, limita o teto em `turnDurationSeconds` (`90 s`) e todos os 5 jogadores visualizam `01:30` (com diferença máxima de `<= 1 s`).
3. **Dado** que o cronômetro atinge `10 segundos` restantes em todos os aparelhos sincronizados, **Quando** `secondsRemaining <= 10`, **Então** o `ExpressiveTimer` entra simultaneamente no Modo Crítico (`RF10`) para toda a sala.

---

### História de Usuário 2 — Recálculo contínuo sem deriva local nem congelamento por modais/segundo plano (Prioridade: P1)

Como **jogador durante um turno em andamento**, quero que meu cronômetro continue refletindo o tempo real restante da sala mesmo se eu abrir e fechar o modal de confirmação de saída (`ConfirmModal`) ou se o aparelho sofrer atraso de *thread* / retorno do segundo plano, sem ficar atrasado em relação aos outros participantes.

**Por que esta prioridade:** Atualmente `useDesenhoViewModel` faz `setSecondsRemaining(prev => prev - 1)` e interrompe o `setInterval` enquanto `confirmingExit === true`: abrir o modal *"Sair"* por `5 s` e cancelar deixa o jogador com um cronômetro `5 s` atrasado até o fim do turno.

**Como testar independentemente:** Iniciar um turno na `useDesenhoViewModel`, abrir o modal de saída (`handleRequestExit`) por `5 s` de tempo simulado e cancelar (`handleCancelExit`); confirmar que `secondsRemaining` reflete imediatamente os `85 s` reais restantes de `phaseEndsAt`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o turno está em `phase === 'drawing'` com `phaseEndsAt` definido, **Quando** o jogador abre o `ConfirmModal` de saída por `5 segundos` e toca em *"Continuar Jogando"*, **Então** `secondsRemaining` permanece sincronizado com `phaseEndsAt` (`85 s`), sem congelar nem acumular deriva local.
2. **Dado** que um turno com `phaseEndsAt` está ativo, **Quando** cada tick do cronômetro executa, **Então** `secondsRemaining` é recalculado diretamente a partir de `(phaseEndsAt - (Date.now() + clockOffsetMs))` (mantendo fallback de decremento unitário apenas quando `phaseEndsAt` for `null` em cenários isolados de teste/mock).

---

### Casos de Borda (Edge Cases)

- **Assimetria de latência de entrega (`RTT`):** Se um pacote chegar alguns milissegundos adiantado na estimativa de `clockOffsetMs`, o clamp `Math.min(room.config.turnDurationSeconds, rawSeconds)` impede que qualquer cliente exiba `91 s` (`01:31`) em um turno configurado para `90 s`.
- **Snapshot sem `serverNow` (retrocompatibilidade):** Caso `room.serverNow` seja `undefined` ou `null` (ex.: fixtures legadas de testes), `clockOffsetMs` assume `0` graciosamente sem quebrar `computeSecondsFromEndsAt`.
- **Modo Prática Local (`MemoryMultiplayerRoomService`):** O serviço em memória também gera `phaseEndsAt` internamente a partir de `room.config.turnDurationSeconds` e preenche `serverNow` na projeção, garantindo comportamento idêntico offline e online.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (Prazo Autoritativo no Servidor)**: `desenhoEngine.ts` (Cloudflare Durable Object) e `MemoryMultiplayerRoomService` devem calcular `phaseEndsAt = new Date(Date.now() + room.config.turnDurationSeconds * 1000).toISOString()` ao iniciar cada turno, removendo a dependência do relógio local do cliente Moderador em `DesenhoUseCases.startMatch` e `advanceTurn`.
- **`RF-02` (Timestamp `serverNow` nos Snapshots)**: As projeções `projectDesenhoForViewer` (`Cloudflare`) e `projectDesenhoRoomForViewer` (`Memory`) devem incluir `serverNow: new Date().toISOString()` em cada leitura HTTP e broadcast WebSocket.
- **`RF-03` (Compensação de Clock Skew e Recálculo Contínuo)**: `useDesenhoViewModel` deve calcular `clockOffsetMs` a partir de `room.serverNow`, limitar o valor inicial/atual a `room.config.turnDurationSeconds`, recalcular `secondsRemaining` continuamente pelo deadline real e não pausar o relógio da sala quando `confirmingExit === true`.

### Entidades e Contratos de Domínio Envolvidos (`src/model/`)
- **`DesenhoRoom`** (`src/model/entities/multiplayerSession.ts`): campo opcional `serverNow?: string | null`.
- **`StartDesenhoTurnInput`** (`src/model/services/iDesenhoRoomService.ts`): tornar `phaseEndsAt?: string` opcional (ignorado/sobrescrito pelo relógio autoritativo do servidor).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Precisão Multi-Cliente)**: Divergência máxima `<= 1 s` entre quaisquer clientes conectados ao mesmo turno, independentemente de *clock skew* local ou latência na requisição do Moderador.
- **`CS-02` (IHC / Modo Crítico Sincronizado)**: O `ExpressiveTimer` (`@/view/components/expressiveTimer`) transiciona para estado crítico (`<= 10 s`, cor + forma `16 dp` + ícone `alert`) de forma consistente em todos os aparelhos, respeitando `useReduceMotion` (`RNF06`, `RNF09`).
- **`CS-03` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) executa com **0 violações**.
