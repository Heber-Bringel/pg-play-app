# Especificação 076 — Correção da perda de respostas na apuração da Adedonha Bíblica, presença em tempo real e performance

> **Issue vinculada:** [#194](https://github.com/Heber-Bringel/pg-play-app/issues/194) · **Caso de Uso:** `UC08` (Adedonha Bíblica em Sala Multiplayer) · **Requisitos:** `RF21–RF23`, `RNF04`, `RNF06`

---

## 1. Contexto e Problema

Durante teste multiplayer real com 5 jogadores (07/12/2026, PIN `NN9CZX`), foram observadas perdas silenciosas de respostas na apuração da Adedonha Bíblica:
1. Na **Rodada 1**, apenas as respostas do Moderador apareceram na apuração porque o encerramento por tempo (`finishRoundByTimeOut`) pulava direto de `filling` para `tally`, sem abrir janela de coleta para os demais celulares.
2. Na **Rodada 2**, uma jogadora viu `"PAREM! Davi gritou ADEDONHA!"`, viu a contagem de 5s e o selo estático `"Enviado"`, mas suas respostas não apareceram em nenhuma coluna da apuração e ela terminou com 0 pontos. Isso ocorria porque:
   - o selo `"Enviado"` era renderizado de forma fixa, sem confirmação real do servidor;
   - os clientes só enviavam `submitAnswers` ao zerar o cronômetro de 5s;
   - `startTallyPhase` no servidor aceitava e sobrescrevia `room.submissions` com o snapshot parcial vindo do cliente do Moderador, descartando envios concorrentes;
   - não havia tolerância para envios atrasados por soluços de rede na virada para `tally`;
   - não havia indicador de presença (`Online` / `Offline`) por jogador no Lobby nem na Apuração, nem exibição explícita de quem não teve envio registrado.

---

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### US-01 — Envio imediato e confirmação real na parada da rodada
**Como** jogador da Adedonha Bíblica,
**quero** que minhas respostas sejam enviadas assim que a rodada parar e que a tela só mostre `"Enviado"` após confirmação real do servidor,
**para** ter confiança de que minha jogada entrou na apuração ou poder reenviar se falhar.

- **Cenário 1.1 (Envio imediato):**
  - **Dado** que a sala entrou na fase `stop_countdown` (por grito `ADEDONHA` ou tempo esgotado),
  - **Quando** o aparelho recebe a transição de fase,
  - **Então** o envio é disparado imediatamente (sem aguardar os 5s zerarem), exibindo `Enviando...` até a confirmação do servidor (`Enviado`).
- **Cenário 1.2 (Falha de rede e reenvio):**
  - **Dado** que o envio automático falhou mesmo após a tentativa rápida de recuperação,
  - **Quando** a resposta de erro chega ao aparelho,
  - **Então** a tag muda para `Não enviado`, um banner explicativo com ação `Reenviar agora` é exibido e a sala nunca exibe `"Enviado"` falsamente.

### US-02 — Classificação autoritativa no servidor e janela de tolerância de 3s
**Como** participante em rede móvel instável,
**quero** que o servidor preserve todas as respostas recebidas e ainda aceite envios atrasados por até 3 segundos no início da apuração,
**para** não perder pontos por latência entre o grito e a abertura da apuração.

- **Cenário 2.1 (Corrida no `startTally`):**
  - **Dado** que 5 jogadores enviam respostas simultaneamente ao grito,
  - **Quando** o Moderador aciona `startTally` com um snapshot parcial/vazio,
  - **Então** o servidor classifica autoritativamente todas as submissões já persistidas na rodada atual sem sobrescrever nem perder nenhum jogador.
- **Cenário 2.2 (Janela de graça de 3s no início de `tally`):**
  - **Dado** que a apuração acabou de iniciar (`tallyStartedAt` há `<= 3000 ms`, `currentTallyColumnIndex === 0` e `tallyLocked === false`),
  - **Quando** um jogador envia respostas atrasadas,
  - **Então** o servidor aceita, reclassifica todas as respostas da rodada atual (atualizando única/repetida) e recalcula o placar dos jogadores.
- **Cenário 2.3 (Fora da tolerância):**
  - **Dado** que já se passaram mais de 3s desde o início de `tally` OU o Moderador já julgou/avançou coluna (`tallyLocked === true`),
  - **Quando** um envio tardio chega ao servidor,
  - **Então** o servidor recusa com conflito (`409`) e mensagem clara informando que o prazo da rodada encerrou.

### US-03 — Fim por tempo com coleta justa da sala
**Como** Moderador ou convidado,
**quero** que o esgotamento do tempo da rodada abra a janela de coleta (`stop_countdown`) antes da apuração,
**para** que todos os aparelhos enviem suas respostas preenchidas até aquele segundo.

- **Cenário 3.1 (Timeout pelo Moderador/relógio):**
  - **Dado** que o cronômetro de `filling` zerou ou o Moderador clicou em `"Encerrar Tempo da Rodada"`,
  - **Quando** o encerramento é disparado,
  - **Então** a sala entra em `stop_countdown` com `stopTriggeredBy: null` (exibindo `"Tempo esgotado!"`) sem incrementar `stopCount` de nenhum jogador.

### US-04 — Presença Online/Offline e visibilidade de quem não enviou
**Como** participante no Lobby ou na Apuração,
**quero** ver quem está `Online` ou `Offline` e ver claramente quando um jogador não teve envio registrado na coluna,
**para** distinguir desconexão de omissão e manter a apuração transparente.

- **Cenário 4.1 (Indicador de presença no Lobby e na Apuração):**
  - **Dado** que os jogadores estão conectados via WebSocket ao Durable Object,
  - **Quando** um jogador conecta ou desconecta,
  - **Então** `isConnected` é projetado em tempo real (sem escrita no SQLite) e exibido via `ExpressiveTag` (`Online` com ícone `wifi` / `Offline` com ícone `wifi-off`) tanto no Lobby quanto na Apuração.
- **Cenário 4.2 (Card explícito para jogador sem envio):**
  - **Dado** que a sala está em `tally` e algum jogador da sala não possui submissão na rodada atual,
  - **Quando** a coluna atual é renderizada,
  - **Então** um card é exibido para esse jogador com `(Sem envio registrado)`, badge `Online`/`Offline`, tag `Sem envio (0 pts)` e sem botão de dúvida ou veredito.

---

## 3. Requisitos Não Funcionais e Performance

- **Menos round-trips no pico:** eliminar `GET` redundante antes de `submitAnswers` e antes de `startTally` (redução de ~50% nas requisições HTTP simultâneas ao grito).
- **Classificação O(N) em memória:** agrupamento por `Map` no servidor sem trafegar histórico completo de submissões do cliente.
- **Presença sem I/O em disco:** `isConnected` derivado de `ctx.getWebSockets()` no Durable Object, disparando broadcast apenas quando o estado de conexão de um jogador realmente muda.
- **UI responsiva:** envio travado por `ref` (no máximo 1 disparo automático por rodada) e listas/estados derivados memoizados com `useMemo` na ViewModel.
