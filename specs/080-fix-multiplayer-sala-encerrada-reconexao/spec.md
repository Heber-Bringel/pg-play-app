# 📋 Especificação de Funcionalidade (`spec.md`): Feedback de Sala Encerrada e Reconexão de WebSocket

- **Branch da Feature:** `fix/207-multiplayer-sala-encerrada-reconexao`
- **Criado em:** 2026-12-09
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC07, UC08, UC12 (RF18–RF23, RF41–RF44, RNF05–RNF11)` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#207`
- **Protótipo (Figma):** [21 · Issue #207 · Feedback de Sala Encerrada e Reconexão](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=270-2)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Aviso claro de sala encerrada com retorno à entrada (Prioridade: P1)

Como jogador conectado a uma sala multiplayer de **Adedonha Bíblica (`UC08`)**, **Cidade Dorme (`UC07`)** ou **Desenho Relâmpago (`UC12`)**, quero receber um aviso explícito caso a sala seja encerrada pelo servidor ou deixe de existir, com um botão direto para voltar à tela de entrada, em vez de ficar preso em uma sala morta sem atualização.

**Por que esta prioridade:** Sem notificação de encerramento, o jogador continua interagindo em uma tela travada sem saber que a sala acabou.

**Como testar independentemente:** Simular na assinatura do serviço (`room_closed`, código WebSocket `4404` ou HTTP `404` na reconciliação) e verificar a exibição do banner de sala encerrada e o retorno à `MultiplayerEntrySection` ao tocar em `"Voltar para a entrada"`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador está em uma sala multiplayer ativa, **Quando** o servidor envia `{ type: 'room_closed', reason }`, fecha o WebSocket com código `4404` ou a reconciliação HTTP retorna `404` (`NOT_FOUND`), **Então** o `CloudflareMultiplayerRoomService` limpa a sessão local da sala, interrompe novas tentativas de reconexão, notifica `{ status: 'closed', reason }` e a tela exibe o banner de sala encerrada com o botão `"Voltar para a entrada"`.
2. **Dado** que a sala foi encerrada, **Quando** o banner aparece, **Então** as seções e ações da partida (roleta, preenchimento, votação, quadro de desenho, dock de palpite) deixam de ser exibidas, restando o cabeçalho e o banner, como no protótipo `03 · Sala encerrada`.
3. **Dado** que o banner de sala encerrada está visível, **Quando** o jogador toca em `"Voltar para a entrada"`, **Então** a ViewModel limpa o estado da sala atual (`room = null`) e retorna à `MultiplayerEntrySection`.

---

### História de Usuário 2 — Feedback de queda e reconexão do WebSocket (Prioridade: P1)

Como participante de uma partida online, quero visualizar quando a conexão em tempo real caiu e está tentando reconectar (ou quando ficou sem conexão após múltiplas falhas), para entender o motivo de eventuais atrasos e poder tentar reconectar manualmente.

**Por que esta prioridade:** Quedas momentâneas de rede fazem o WebSocket reconectar em silêncio; sem feedback visual, o jogador acha que o jogo travou.

**Como testar independentemente:** Simular `onclose` (código diferente de `4404`/`4403`) e `onerror` no WebSocket mockado, avançar timers de reconexão e validar os estados `reconnecting`, `disconnected` (após `>= 3` tentativas falhas) e `connected` ao reabrir (`onopen`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o WebSocket conectado fecha inesperadamente (`onclose` fora de `4404`/`4403` e não provocado por `unsubscribe()`) ou dispara erro (`onerror`), **Quando** o serviço agenda a reconexão automática, **Então** emite `{ status: 'reconnecting', attempt }` e a tela exibe um aviso compacto `"Reconectando à sala..."`.
2. **Dado** que `>= 3` tentativas consecutivas de reconexão falharam, **Quando** a próxima tentativa é agendada, **Então** o serviço emite `{ status: 'disconnected', attempt }` e a tela exibe o banner `"Sem conexão com a sala"` com o botão `"Tentar novamente"`.
3. **Dado** que o socket estava em `reconnecting` ou `disconnected`, **Quando** o WebSocket reabre com sucesso (`onopen`), **Então** o serviço emite `{ status: 'connected' }` e o aviso de conexão desaparece automaticamente da tela.
4. **Dado** que a tela mostra `"Sem conexão com a sala"`, **Quando** o jogador toca em `"Tentar novamente"`, **Então** o serviço descarta o socket morto e a espera do backoff, reconcilia a sala por HTTP e reabre o WebSocket na hora, emitindo `reconnecting` e depois `connected`; se o socket já estiver aberto, nada novo é aberto.
5. **Dado** que a tela mostra `"Sem conexão com a sala"`, **Quando** a sala é recarregada por HTTP (por exemplo, pelo `"Tentar novamente"` de um erro), **Então** o aviso continua visível até o WebSocket confirmar `connected`, porque a recarga não prova que o tempo real voltou.

---

### História de Usuário 3 — Restauração do token do `AsyncStorage` ao abrir WebSocket após reinício do app (Prioridade: P1)

Como jogador que reabre o aplicativo após fechá-lo com uma sessão salva, quero que a abertura do WebSocket recupere automaticamente meu `playerToken` salvo no `AsyncStorage`, para que minha identidade (`RNF11`) continue autenticada na sala em tempo real.

**Por que esta prioridade:** Hoje `buildWsUrl` lê apenas o cache em memória (`sessionsByRoom`), fazendo o socket abrir sem `?token=` após reinício do app.

**Como testar independentemente:** Criar uma instância do `CloudflareMultiplayerRoomService` com `sessionStore` populado e `sessionsByRoom` vazio, chamar `subscribeToRoom` / `subscribeToCidadeDormeRoom` / `subscribeToDesenhoRoom` e verificar a URL passada para `webSocketFactory`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o cache em memória está vazio, mas existe sessão salva no `AsyncStorage` (`sessionStore`) para a sala, **Quando** a assinatura WebSocket é iniciada, **Então** `buildWsUrl` aguarda `getSession(targetRoomId)` e abre o socket com `?token=<token_persistido>`.
2. **Dado** que a sessão já está em cache ou `sessionStore` é `null`, **Quando** a assinatura WebSocket é iniciada, **Então** o socket é aberto mantendo o fast path síncrono sem atraso desnecessário.

---

### História de Usuário 4 — Feedback imediato de jogador removido via WebSocket (`player_kicked`) (Prioridade: P2)

Como participante expulso pelo Moderador enquanto está na sala, quero ser notificado imediatamente pelo canal WebSocket, para sair da sala com mensagem clara em vez de esperar pela próxima requisição HTTP.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o WebSocket recebe `{ type: 'player_kicked', reason }` ou fecha com código `4403`, **Quando** o serviço processa o evento, **Então** limpa a sessão local, encerra a assinatura sem reconectar, emite `{ status: 'kicked', reason }` e a ViewModel retorna à tela de entrada exibindo `"Você foi removido da sala pelo Moderador."`.

---

### Casos de Borda (Edge Cases)

- **Cancelamento durante leitura assíncrona do `AsyncStorage`:** se o componente desmontar e chamar `unsubscribe()` antes de `getSession(targetRoomId)` resolver, nenhum WebSocket órfão pode ser aberto nem eventos podem ser emitidos após `stop()`.
- **Emissão única de evento terminal:** se chegarem em sequência `{ type: 'room_closed' }` e `onclose({ code: 4404 })` (ou `player_kicked` + `4403`), o evento terminal (`closed` / `kicked`) é emitido uma única vez.
- **Tema escuro no Cidade Dorme:** durante a fase noturna (`isNightPhase === true`), o banner de conexão respeita `themeMode="dark"`.
- **Modo offline / `MemoryMultiplayerRoomService`:** continua operando normalmente sem erro quando `onConnectionChange` é omitido ou fornecido.
- **Motivo curto do servidor:** o Worker envia `"Sala encerrada."`, que repetiria o título do banner; nesse caso (e com motivo vazio, de uma palavra só ou técnico) a mensagem é a padrão com a orientação de voltar à entrada. Um motivo com informação extra (`"Sala encerrada por inatividade."`) é mantido e recebe a orientação no final.
- **Sanitização de mensagens:** `reason` vindo do servidor passa por sanitização para nunca expor jargão técnico (`Durable Object`, `Cloudflare`, `WebSocket`, `HTTP`, etc.).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Estender os contratos de assinatura em `src/model/services/` e `src/usecase/` com callback opcional `onConnectionChange?: (event: RoomConnectionEvent) => void`.
- **`RF-02`**: No `CloudflareMultiplayerRoomService`, emitir `connected`, `reconnecting`, `disconnected`, `closed` e `kicked` nos fluxos WebSocket e reconciliação HTTP (`404` / `NOT_FOUND`), limpando a sessão local em `closed` e `kicked` e aguardando `getSession` ao montar a URL do WebSocket.
- **`RF-04`**: Expor `reconnectRoom(roomId)` em `IMultiplayerRoomService` e `reconnectToRoom(roomId)` nos UseCases dos 3 jogos, usados pela ação `handleReconnect` das ViewModels no botão `"Tentar novamente"`.
- **`RF-05`**: As ViewModels expõem `isRoomClosed`, e as telas deixam de exibir as ações da partida quando a sala foi encerrada.
- **`RF-03`**: Nas ViewModels e telas de Adedonha, Cidade Dorme e Desenho Relâmpago, exibir o componente `RoomConnectionBanner` (composto por tokens e componentes de `@/view/theme` / `@/view/components/`) com ações `"Tentar novamente"` (`disconnected`) e `"Voltar para a entrada"` (`closed`).

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`RoomConnectionStatus`** e **`RoomConnectionEvent`** em `src/model/entities/multiplayerSession.ts`: tipos literais puros representando o estado da conexão WebSocket da sala (`'connected' | 'reconnecting' | 'disconnected' | 'closed' | 'kicked'`), tentativa de reconexão e motivo amigável opcional.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os avisos de conexão e botões respeitam contraste WCAG 2.1 AA, alvos mínimos de `48 dp × 48 dp`, `accessibilityRole="alert"`, `accessibilityLiveRegion`, independência de cor (cor + ícone + texto) e `reduceMotion`.
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações**.
