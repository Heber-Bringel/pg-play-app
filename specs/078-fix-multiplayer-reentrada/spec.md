# Especificação 078 — Reentrada em sala multiplayer com partida em andamento, mensagem honesta e memória de apelido/PIN

> **Issue vinculada:** [#191](https://github.com/Heber-Bringel/pg-play-app/issues/191) · **Casos de Uso:** `UC07` (Cidade Dorme), `UC08` (Adedonha Bíblica) e `UC12` (Desenho Relâmpago) · **Requisitos:** `RF19–RF23`, `RNF03`, `RNF04`, `RNF11` · **Design System:** Padrão 4 (`design-system/05-padroes.md`)

---

## 1. Contexto e Problema

Durante teste multiplayer com 5 jogadores (07/12/2026, **Desenho Relâmpago**, PIN `NB7J38`), o participante Davi saiu no *"Fim do Turno"* e tentou reentrar com o mesmo apelido e PIN por duas vezes. Em ambas as tentativas recebeu o aviso vermelho:
> *"Esta sala já iniciou a partida. Aguarde a próxima rodada na Sala de Espera."*

Como a tela de entrada não oferece acesso à Sala de Espera enquanto a partida ocorre, o jogador ficava preso do lado de fora, sem botão de recuperação e precisando redigitar o apelido a cada tentativa.

Na auditoria do código atual (pós-migração para Cloudflare), foram identificados quatro pontos em aberto:
1. **Divergência entre Modo Offline (`MemoryMultiplayerRoomService`) e Online (`Cloudflare Worker`):**
   - `MemoryMultiplayerRoomService` ainda bloqueia qualquer entrada fora de `lobby` com mensagens contraditórias (`"Esta sala já iniciou a partida. Aguarde a próxima rodada na Sala de Espera."` no Desenho e `"A partida já começou. Novos jogadores só podem entrar na Sala de Espera."` na Adedonha e no Cidade Dorme), além de manter o jogador na lista ao sair fora de `lobby` em Adedonha e Cidade Dorme (causando `DUPLICATE_NICKNAME` na reentrada).
   - Os engines Cloudflare (`desenhoEngine.ts`, `adedonhaEngine.ts` e `cidadeDormeEngine.ts`) não validam `finished`, não reinserem quem reentra no `drawerOrder` do Desenho, não preservam o placar de quem saiu e reentrou, e aceitam entrada tardia no Cidade Dorme como jogador vivo sem papel (quebrando quórum e condição de vitória).
2. **Desenho Relâmpago sem retorno à fila de desenhistas:** quem entra ou reentra durante `drawing` ou `turn_summary` entra em `room.players`, mas `DesenhoUseCases.advanceTurn` filtra apenas o `drawerOrder` antigo.
3. **Adedonha Bíblica com auto-envio vazio na entrada tardia:** entrar diretamente em `stop_countdown` ou `tally` dispara o `useEffect` de envio automático em `useAdedonhaViewModel.ts` com respostas vazias.
4. **Falta de ação de recuperação e memória local:** `MultiplayerEntrySection` não exibe botão `"Tentar novamente"` no `FeedbackBanner`, `useCidadeDormeLobbyViewModel.ts` não delega erros de `runProgressiveRequest` para `applyError`, e o aparelho não lembra o último apelido nem o último PIN digitado.

---

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### US-01 (`P1`) — Reentrada e entrada durante partida no Desenho Relâmpago com preservação de placar e fila de desenhistas
**Como** participante do Desenho Relâmpago que saiu por queda, erro ou engano,
**quero** reentrar na sala durante `drawing` ou `turn_summary` preservando meus pontos e voltando à fila de desenhistas,
**para** continuar jogando com o grupo sem perder meu progresso.

- **Cenário 1.1 (Reentrada entre turnos ou durante desenho):**
  - **Dado** que Davi saiu de uma sala de Desenho Relâmpago em `turn_summary` (ou `drawing`) com `score = 30`, `drawingScore = 10`, `firstGuessCount = 1` e `hasGuessedCurrentTurn = true`,
  - **Quando** Davi entra novamente usando o mesmo PIN e o mesmo apelido (comparação normalizada),
  - **Então** a entrada é aceita, seu placar (`score`, `drawingScore`, `firstGuessCount`) é restaurado, `hasGuessedCurrentTurn` é preservado apenas se ainda for o mesmo turno (evitando pontuar duas vezes na mesma palavra), e seu `id` é incluído em `drawerOrder`.
- **Cenário 1.2 (Inclusão automática nos próximos turnos):**
  - **Dado** que um jogador entrou ou reentrou durante `drawing` ou `turn_summary`,
  - **Quando** o Moderador avança para o próximo turno (`advanceTurn`),
  - **Então** o jogador passa a compor `drawerOrder` normalmente e `currentDrawerIndex` permanece consistente mesmo quando jogadores anteriores saíram.
- **Cenário 1.3 (Sala já encerrada):**
  - **Dado** que a sala está na fase `finished`,
  - **Quando** alguém tenta entrar com o PIN,
  - **Então** a entrada é bloqueada com `ROOM_FINISHED` e mensagem honesta informando que a partida terminou.

### US-02 (`P1`) — Reentrada e entrada durante partida na Adedonha Bíblica com preservação de placar e sem envio vazio
**Como** participante da Adedonha Bíblica,
**quero** poder reentrar em qualquer fase ativa da partida preservando meus pontos e sem enviar respostas em branco por acidente,
**para** retomar o jogo imediatamente após qualquer desconexão.

- **Cenário 2.1 (Saída fora do lobby e preservação de pontuação):**
  - **Dado** que Carla saiu da sala durante `filling` ou `round_summary` após acumular pontos em rodadas anteriores,
  - **Quando** Carla sai da sala (online ou offline), ela é removida de `room.players` (liberando o apelido) e seu snapshot (`previousPlayerId`, `score`, `stopCount`, `uniqueAnswersCount`) é salvo pelo apelido normalizado.
- **Cenário 2.2 (Reentrada com restauração de submissões):**
  - **Dado** que Carla reentra com o mesmo apelido em `lobby`, `roulette`, `filling`, `stop_countdown`, `tally` ou `round_summary`,
  - **Quando** a entrada é concluída,
  - **Então** suas estatísticas são restauradas e o `playerId` (bem como `doubtPlayerIds`) nas `submissions` existentes é migrado para o novo `id`, mantendo a pontuação acumulada no recálculo de placar.
- **Cenário 2.3 (Entrada tardia em `stop_countdown` ou `tally`):**
  - **Dado** que um jogador entra pela primeira vez quando a rodada já está em `stop_countdown` ou `tally` (sem ter participado do `filling`),
  - **Quando** `useAdedonhaViewModel` recebe o estado da sala,
  - **Então** não dispara auto-envio de respostas vazias nem exibe erro de prazo encerrado.
- **Cenário 2.4 (Sala encerrada):**
  - **Dado** que a sala está em `finished`,
  - **Quando** alguém tenta entrar,
  - **Então** recebe `ROOM_FINISHED` com mensagem honesta.

### US-03 (`P1`) — Entrada como Espectador durante partida no Cidade Dorme
**Como** participante que entrou ou voltou após o início de uma partida de Cidade Dorme,
**quero** entrar na sala como Espectador até a próxima partida,
**para** acompanhar a dinâmica sem quebrar os papéis secretos nem travar votações.

- **Cenário 3.1 (Entrada em partida em andamento):**
  - **Dado** que a sala de Cidade Dorme está em fase diferente de `lobby` e `finished`,
  - **Quando** um jogador entra com o PIN,
  - **Então** ele entra com `isAlive: false`, `role: null`, `isReady: true`, `hasVoted: false` e `isSpectator: true`, sem afetar `evaluateWinner`, o quórum de `role_reveal`, o quórum de `day_voting` nem o contador `eliminatedCount`.
- **Cenário 3.2 (Interface clara para Espectador):**
  - **Dado** que `currentPlayer.isSpectator === true`,
  - **Quando** o jogador visualiza `role_reveal`, fases noturnas ou fases diurnas,
  - **Então** vê aviso de **Modo Espectador (aguardando a próxima partida)** em vez de Carta Secreta falsa ou mensagem `"Você foi eliminado"`.
- **Cenário 3.3 (Retorno à partida seguinte e paridade offline):**
  - **Dado** que o Moderador inicia uma nova partida (`startMatch`),
  - **Quando** os papéis são distribuídos,
  - **Então** todos os espectadores passam a jogar normalmente (`isAlive: true`, `isSpectator: false`, papel atribuído). E no modo offline (`Memory`), sair durante a partida remove o jogador de `room.players` em paridade com o Worker.

### US-04 (`P1`) — Mensagem honesta e ação "Tentar novamente" na tela de entrada
**Como** jogador que recebeu um erro ao tentar entrar na sala,
**quero** ver uma orientação clara do que posso fazer e um botão **"Tentar novamente"** logo abaixo do aviso,
**para** não ficar preso sem ação de recuperação (Padrão 4 do Design System).

- **Cenário 4.1 (Fim das mensagens contraditórias):**
  - **Dado** que uma sala não aceita entrada porque está em `finished` (`ROOM_FINISHED`),
  - **Quando** o erro é exibido,
  - **Então** a mensagem informa `"Esta partida já terminou. Aguarde o Moderador abrir uma nova rodada e tente novamente."` — sem instruir o usuário a "aguardar na Sala de Espera".
- **Cenário 4.2 (Botão de recuperação e destaque de campo no Cidade Dorme):**
  - **Dado** que ocorre um erro recuperável (`conflict`, `connection` ou `generic`) na `MultiplayerEntrySection`,
  - **Quando** o `FeedbackBanner` é exibido,
  - **Então** renderiza o botão `"Tentar novamente"` (`primaryActionLabel` / `onPrimaryAction`) que reexecuta a última ação (`Criar Sala`, `Entrar com PIN` ou `Demo`), e `useCidadeDormeLobbyViewModel` passa a usar `applyError` para destacar corretamente os campos `nickname`/`pin`.

### US-05 (`P2`) — Lembrar último apelido e último PIN por jogo no aparelho
**Como** jogador que usa o aplicativo com frequência ou precisa reentrar rapidamente em uma sala,
**quero** que o aparelho lembre meu último apelido e o último PIN usado no jogo,
**para** reentrar com apenas um toque sem redigitar tudo.

- **Cenário 5.1 (Persistência e pré-preenchimento não invasivo):**
  - **Dado** que o jogador criou ou entrou com sucesso em uma sala com apelido `"Davi"` e PIN `"NB7J38"` no Desenho Relâmpago,
  - **Quando** sai da sala ou abre novamente a pré-sala,
  - **Então** o campo `"Seu Apelido"` já vem preenchido com `"Davi"` (compartilhado entre os 3 jogos multiplayer) e `"Código PIN da Sala"` vem preenchido com `"NB7J38"` (por jogo), sem sobrescrever caso o usuário já tenha começado a digitar antes da leitura assíncrona terminar.

---

## 3. Requisitos Não Funcionais e de Performance
- **Paridade Online/Offline:** `cloudflare/realtime-signaling/src/` e `src/infra/services/memoryMultiplayerRoomService.ts` devem aplicar exatamente as mesmas regras de entrada, saída, espectador, preservação de placar e erro `ROOM_FINISHED`.
- **Carregamento não bloqueante:** a leitura do apelido e PIN salvos em `AsyncStorage` ocorre em segundo plano ao montar a tela, sem travar a renderização inicial nem criar timers extras.
- **Sigilo (`RNF11`):** nenhuma projeção de sala vaza `departedPlayers` internos, papéis secretos ou palavras secretas para espectadores/convidados.
