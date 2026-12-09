# Especificação 077 — Tempo mínimo do grito ADEDONHA, feedback de derrota na corrida e aviso de coluna incompleta

> **Issue vinculada:** [#189](https://github.com/Heber-Bringel/pg-play-app/issues/189) · **Caso de Uso:** `UC08` (Adedonha Bíblica em Sala Multiplayer) · **Requisitos:** `RF21–RF23`, `RNF04`, `RNF06`

---

## 1. Contexto e Problema

Durante teste multiplayer com 5 jogadores (07/12/2026, PIN `NN9CZX`), foram identificados três problemas no encerramento de rodada da **Adedonha Bíblica**:
1. **Sem tempo mínimo para gritar:** qualquer jogador podia gritar `ADEDONHA!` poucos segundos após a letra sair, encerrando a rodada prematuramente.
2. **Corrida de cliques sem feedback de derrota:** quando 2+ jogadores clicavam quase ao mesmo tempo, apenas o primeiro vencedor recebia crédito, mas os demais não recebiam retorno claro de que perderam a corrida.
3. **Coluna em andamento sem aviso claro:** quando a rodada travava enquanto o jogador ainda digitava uma coluna, ela entrava em branco/incompleta sem um alerta explícito na tela de resumo da parada.

---

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### US-01 — Tempo mínimo de 15s antes de aceitar o grito `ADEDONHA!`
**Como** participante da Adedonha Bíblica,
**quero** que o botão `ADEDONHA!` só libere após **15 segundos** da revelação da letra (com trava no servidor),
**para** evitar encerramentos instantâneos antes que o grupo tenha tempo mínimo de jogo.

- **Cenário 1.1 (Botão bloqueado durante os primeiros 15s):**
  - **Dado** que a rodada entrou em `filling` com `stopAvailableAt` marcado 15s após a revelação da letra,
  - **Quando** o jogador está nos primeiros 15 segundos da rodada,
  - **Então** o botão jumbo permanece desabilitado exibindo `"ADEDONHA! (libera em Xs)"` e o servidor rejeita qualquer `triggerStop` (`reason: 'stop'`) antes desse prazo com erro `409`.
- **Cenário 1.2 (Liberação após 15s):**
  - **Dado** que `stopLockSecondsRemaining` chegou a `0` e todas as colunas têm resposta válida,
  - **Quando** o jogador toca no botão,
  - **Então** o grito é aceito normalmente.

### US-02 — Trava atômica e feedback explícito de derrota na corrida de cliques
**Como** jogador que apertou `ADEDONHA!` milissegundos depois de outro colega,
**quero** saber exatamente quem gritou primeiro e ter certeza de que minhas respostas foram enviadas,
**para** não ficar sem resposta ou achar que meu clique foi ignorado silenciosamente.

- **Cenário 2.1 (2+ gritos simultâneos):**
  - **Dado** que Davi, Carla e Bruno acionam `ADEDONHA!` quase ao mesmo tempo após os 15s,
  - **Quando** Davi chega primeiro ao servidor,
  - **Então** apenas Davi recebe `stopTriggeredBy: 'Davi'` e `stopCount + 1`, enquanto Carla e Bruno têm suas respostas salvas, recebem `lostStopRaceWinner: 'Davi'` e veem o banner `"Davi gritou primeiro!"` com `"Suas respostas foram enviadas para a apuração."`.

### US-03 — Aviso de coluna não concluída a tempo ao encerrar a rodada
**Como** jogador que ainda estava digitando quando alguém gritou ou o tempo acabou,
**quero** ver um aviso claro indicando quais colunas não foram concluídas a tempo,
**para** entender imediatamente por que elas entrarão sem pontos na apuração.

- **Cenário 3.1 (Colunas vazias, curtas ou com inicial inválida no `stop_countdown`):**
  - **Dado** que a rodada entrou em `stop_countdown` e ao menos uma coluna tem menos de 2 letras ou inicial inválida,
  - **Quando** a tela de resumo da parada é renderizada,
  - **Então** um `FeedbackBanner` (`kind="validation"`) lista as colunas não concluídas e cada linha afetada exibe uma `ExpressiveTag` (`Em branco` ou `Incompleta`).

---

## 3. Requisitos de Performance
- O `stopLockSecondsRemaining` é calculado dentro do **mesmo `setInterval` de 1s** já existente em `filling` (zero timers extras).
- `incompleteColumnsOnStop` e `canTriggerAdedonha` são memoizados com `useMemo` em `useAdedonhaViewModel.ts`.
