# Especificação: Feedback Progressivo de Espera e Timeout

- **Feature**: `068-ux-feedback-espera-timeout`
- **Branch**: `feat/185-ux-feedback-espera-timeout`
- **Status**: `Implementado`
- **Casos de Uso / Requisitos**: `UC07` (Cidade Dorme), `UC08` (Adedonha Bíblica), `UC10` (Complete o Versículo), `UC12` (Desenho Relâmpago)
- **Issue vinculada**: `#185`
- **Protótipo (Figma)**: [17 · Issue #185 · Feedback de Espera e Timeout](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=207-54) — cards tonais M3 Expressive sem borda e cantos `28 dp` (`ServerWaitBanner`: *"Conexão lenta..."* com `ExpressiveLinearProgress`, *"Não deu certo"* para erro e pílula compacta *"Enviando sua jogada..."* para a arena), além de `MultiplayerEntry / Card` e fluxo com os 5 estados

---

## 1. Visão Geral (O QUE e POR QUÊ)

Quando o aplicativo realiza chamadas de rede para o backend multiplayer (Cloudflare Worker / Durable Objects) ou para a API externa de versículos (HelloAO), respostas lentas ou ausentes não devem deixar o usuário sem retorno ou travado em um *spinner* infinito. Da mesma forma, respostas rápidas (`< 300 ms`) não devem causar *flicker* visual na interface.

Esta especificação define o comportamento de **feedback progressivo de espera e timeout explícito**:
1. **Sem *flash* visual** em respostas rápidas;
2. **Indicador de carregamento** após `300 ms`;
3. **Aviso progressivo de lentidão** após `4 s` com indicador giratório e barra de progresso indeterminada;
4. **Timeout explícito** (`12 s` no multiplayer Cloudflare; `5 s` na API HelloAO) com erro de domínio tipado (`TimeoutError`) e mensagem amigável (para tentar de novo, o usuário toca novamente no próprio botão da ação; ou *fallback* offline no Versículo).

---

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### US1 (P1) — Feedback progressivo de carregamento e lentidão
**Como** participante ou organizador do PG, **quero** ver um aviso claro quando o servidor estiver demorando mais que o normal e poder cancelar a espera, **para** não achar que o aplicativo travou.

- **Cenário 1.1 (Resposta rápida `< 300 ms`)**:
  - **Dado** que o usuário dispara uma ação de rede (ex.: criar/entrar em sala ou buscar versículo),
  - **Quando** o servidor responde em menos de `300 ms`,
  - **Então** o indicador visual de espera (`loading`) não deve piscar na tela.
- **Cenário 1.2 (Carregamento normal `300 ms` a `< 4 s`)**:
  - **Dado** que a requisição ultrapassou `300 ms` e ainda está em andamento,
  - **Quando** ainda não atingiu `4 s`,
  - **Então** o estado de carregamento padrão fica visível sem exibir o banner de lentidão.
- **Cenário 1.3 (Servidor lento `>= 4 s`)**:
  - **Dado** que a requisição continua pendente após `4 s`,
  - **Quando** o limiar de `4 s` é atingido,
  - **Então** deve ser exibido um card tonal sem borda (`radius.xl`) com indicador giratório, título *"Conexão lenta..."*, texto *"O servidor está demorando mais que o normal para responder."* e barra de progresso indeterminada (`ExpressiveLinearProgress`).

### US2 (P1) — Timeout explícito e recuperação amigável
**Como** usuário em rede instável ou offline, **quero** receber uma mensagem clara quando o tempo limite esgotar e ter um botão para tentar novamente, **para** recuperar minha ação sem precisar reiniciar o app.

- **Cenário 2.1 (Timeout no multiplayer Cloudflare — `12 s`)**:
  - **Dado** que uma requisição ao `CloudflareMultiplayerRoomService` excede `12 s` (`AbortController`),
  - **Quando** o abort ocorre,
  - **Então** a infraestrutura deve lançar `TimeoutError` (subclasse de `DataSourceError` com código `'TIMEOUT'`), e a ViewModel deve converter em mensagem amigável exibida em card tonal de erro (*"Não deu certo"*) logo abaixo do botão da ação, permitindo tentar novamente pelo próprio botão.
- **Cenário 2.2 (Timeout na API de versículos HelloAO — `5 s`)**:
  - **Dado** que `HelloAoVerseDataSource` excede `5 s` ao buscar um capítulo,
  - **Quando** ocorre `AbortError` e existe `fallbackDataSource`, o *fallback* offline é usado normalmente; se não houver *fallback* disponível ou ocorrer falha direta de timeout sem *fallback*, `TimeoutError` é lançado e exibido no card tonal de erro (*"Não deu certo"*).

### US3 (P2) — Cancelamento seguro sem condição de corrida
**Como** usuário, **quero** cancelar uma requisição demorada e garantir que respostas atrasadas da tentativa cancelada sejam descartadas, **para** evitar que dados antigos sobrescrevam o estado atual da tela.

- **Cenário 3.1 (Cancelamento pelo usuário)**:
  - **Dado** que o banner *"O servidor está demorando mais que o normal..."* está visível,
  - **Quando** o usuário toca em **"Cancelar"**,
  - **Então** o estado de espera é encerrado imediatamente, o banner de lentidão é ocultado e qualquer resposta tardia daquela requisição (identificada por `requestSeq`) é ignorada.

---

### US4 (P1) — Cancelar não deixa efeitos no servidor
**Como** jogador, **quero** que cancelar a criação ou a entrada numa sala não me deixe "fantasma" no lobby, **para** conseguir tentar de novo com o mesmo apelido.

- **Cenário 4.1 (Resposta depois do cancelamento)**:
  - **Dado** que o usuário cancelou a espera ao criar ou entrar numa sala,
  - **Quando** o servidor conclui a operação mesmo assim,
  - **Então** o app sai da sala automaticamente (`onLateSuccess` → `leaveRoom`), sem alterar a tela atual.
- **Cenário 4.2 (Timeout de 10 s no Cidade Dorme)**:
  - **Dado** que a entrada no Cidade Dorme estourou o limite de `10 s`,
  - **Quando** a requisição original conclui depois,
  - **Então** o app também sai da sala automaticamente.

### US5 (P2) — Jogadas lentas durante a partida
- **Cenário 5.1**: **Dado** uma jogada em andamento (roleta, voto, palpite etc.), **Quando** ela passa de `4 s` sem resposta, **Então** a arena mostra uma pílula compacta (`variant="compact"`) com indicador giratório e *"Enviando sua jogada..."* (sem barra de progresso e sem botão Cancelar, pois a jogada termina sozinha pelo timeout de `12 s`).

---

## 3. Requisitos Não Funcionais e Critérios de Aceite

- **RNF1**: Nenhuma cor literal fora de `src/view/theme.ts`; o `ServerWaitBanner` usa containers tonais sem borda (`banner.warning.*` e `banner.error.*`) com cantos `radius.xl` (`28 dp`) e `ExpressiveLinearProgress` (`color.secondary`), sem botões internos (o usuário tenta novamente no próprio botão da ação).
- **RNF1.1 (Movimento)**: O banner entra de baixo para cima com mola M3 Expressive (`+space.sm → 0` e escala `motion.scale.pressed → rest` com `motion.spring.spatial`; opacidade `0 → 1` com `motion.spring.effects`) e aparece sem animação quando "Reduzir movimento" estiver ativo.
- **RNF1.2 (Carregamento)**: Botões em espera exibem o `ExpressiveLoadingIndicator` no lugar do ícone, com mola `motion.spring.spatial`, `accessibilityState.busy` e forma parada com "Reduzir movimento".
- **RNF1.3 (Posição)**: O aviso de lentidão/erro aparece **logo abaixo do botão tocado** (Criar/Entrar sala, partida de exemplo, Iniciar Partida do Versículo, ações de cada fase das arenas e painel de palpite do Desenho), nunca isolado no topo da tela.
- **RNF2**: Respeitar estritamente as 7 camadas do MVVM (`model` puro, `infra` isolada no `di`, lógica de temporização na `viewmodel`, `view` apenas renderizando).
- **RNF3**: `npm run check` e suíte `npm test` devem passar com zero violações.
