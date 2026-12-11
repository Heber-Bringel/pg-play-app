# 📋 Especificação de Funcionalidade (`spec.md`): Animações, Transições e Sons da Adedonha

- **Branch da Feature:** `feat/223-adedonha-animacoes-transicoes-sons`
- **Criado em:** 2026-12-10
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC08` (`RF21–RF23`, `RNF06–RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#223`
- **Protótipo (Figma):** [22 · Issue #223 · Adedonha · Celebração, Grito e Transições](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=273-2)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Pódio final e resumo de rodada com celebração e pontos animados (Prioridade: P1)

Como jogador de **Adedonha Bíblica (`UC08`)**, quero que o resumo de rodada e o pódio final celebrem a disputa com revelação escalonada, contagem animada de pontos, variação de posição, critério de desempate visível e mensagem própria para o vencedor e para o último colocado, tornando o encerramento memorável para o Pequeno Grupo.

**Por que esta prioridade:** O pódio e a pontuação são a recompensa emocional da partida; hoje aparecem de uma vez como texto estático.

**Como testar independentemente:** Renderizar `AdedonhaSummarySection` em `round_summary` e `finished` com `reduceMotion={false}` e `reduceMotion={true}`, verificando revelação `3º → 2º → 1º`, count-up até `player.score`, delta da rodada (`+20 nesta rodada`), variação de posição (`↑`/`↓`), nota de desempate e mensagem motivacional para o último colocado.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a partida atingiu a fase `finished`, **Quando** o pódio abre com `reduceMotion={false}`, **Então** exibe confete determinístico nas cores do tema (`AdedonhaPodiumCelebration`), revela as linhas em ordem escalonada (`3º → 2º → 1º`), anima a pontuação de `0` até `player.score`, destaca o campeão com selo/título e exibe mensagem curta motivacional para o último colocado.
2. **Dado** que a rodada terminou (`round_summary` ou `finished`), **Quando** o ranking é exibido, **Então** cada jogador mostra o delta de pontos obtidos na rodada (`+X nesta rodada`) e a variação de posição em relação à rodada anterior (`↑` / `↓`), além de nota explicando o critério de desempate (`Respostas únicas → Gritos ADEDONHA!`) quando houver empate de pontuação.
3. **Dado** que a preferência `"Reduzir movimento"` (`reduceMotion`) está ativa, **Quando** o pódio ou o resumo abre, **Então** todas as linhas e pontuações finais aparecem já no lugar sem movimento ou contagem animada.

---

### História de Usuário 2 — Overlay de impacto `STOP! ADEDONHA!` com bloqueio imediato e contagem regressiva (Prioridade: P1)

Como jogador durante o preenchimento, quero sentir claramente o impacto do comando `STOP / ADEDONHA!`: assim que acionado, uma camada escura cobre a tela e bloqueia imediatamente os campos de digitação, uma placa octogonal vermelha `STOP! ADEDONHA!` entra no centro com mola, leve rotação, linhas de impacto e confetes, exibindo quem parou a rodada (`"{NOME} PAROU A RODADA!"`) e o contador regressivo curto na parte inferior (`"Contando as respostas... Encerramento em 00:0X"`) com pulso, feedback sonoro/háptico nos últimos 3 s e micro-indicador visual de som.

**Por que esta prioridade:** O momento do grito e dos 5 segundos finais é o clímax de cada rodada e precisa de bloqueio imediato e feedback multissensorial (`Princípio 3` e `RNF06`).

**Como testar independentemente:** Renderizar `AdedonhaFillingSection` / `AdedonhaStopOverlay` na fase `stop_countdown` com `reduceMotion={false}` e `reduceMotion={true}`, verificando campos bloqueados por baixo do overlay escuro, placa octogonal `STOP! ADEDONHA!`, linhas de impacto/confetes (ocultos em `reduceMotion`), identificação do autor (`"MOD PAROU A RODADA!"`), contador `"Contando as respostas..."` / `"Encerramento em 00:03"`, barra decrescente de 5 s, pulso a cada segundo, chamadas a `notifyAdedonhaStop` / `notifyAdedonhaStopTick` e micro-indicador visual de som.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um jogador aciona `STOP / ADEDONHA!`, **Quando** a sala entra na fase `stop_countdown`, **Então** uma camada escura (`color.scrim`) cobre a tela e desativa imediatamente os campos de digitação (`ExpressiveTextField` com `disabled={true}`), impedindo alterações após o encerramento.
2. **Dado** que o overlay é exibido com `reduceMotion={false}`, **Quando** a placa octogonal vermelha `STOP! ADEDONHA!` entra no centro, **Então** anima com mola rápida e leve inclinação acompanhada de linhas radiais de impacto e confetes nas cores do tema (ou entra já assentada e sem partículas quando `reduceMotion={true}`), destacando logo abaixo quem parou a rodada (`"MOD PAROU A RODADA!"`) e diferenciando quem gritou de quem perdeu a corrida.
3. **Dado** a contagem regressiva na parte inferior do overlay, **Quando** cada segundo passa (`00:05` → `00:01`), **Então** exibe `"Contando as respostas..."` e `"Encerramento em 00:0X"`, pulsa o contador, reduz a barra de 5 s, mostra o status de envio (`Enviando...` / `Enviado` / `Não enviado`) e dispara tique sonoro + vibração leve nos últimos 3 segundos (`notifyAdedonhaStopTick`).

---

### História de Usuário 3 — Transições de fase, apuração escalonada e rodapé fixo (Prioridade: P1)

Como Moderador e participante, quero transições suaves entre fases (`fade + slide`), entrada escalonada das linhas da apuração (`~120 ms` por linha com veredito revelado após a linha) e o botão principal de confirmação fixo no rodapé, sem precisar rolar a tela inteira a cada coluna.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `room.phase` muda na tela [adedonha.tsx](file:///C:/Users/Douglas/Documents/IFPI%20-%20ADS/PDM/pg-play-app/src/view/adedonha.tsx), **Quando** a nova fase monta, **Então** entra com transição curta de `fade + slide` (instantânea quando `reduceMotion` está ativo).
2. **Dado** que a sala está na fase `tally`, **Quando** a coluna atual é exibida, **Então** as linhas de resposta entram escalonadas (`~120 ms`), o selo de veredito aparece após a linha e o botão `"Confirmar e Próxima Coluna"` / `"Concluir Apuração da Rodada"` / `"Confirmar e Ir para o Placar Final"` permanece fixo no rodapé visível acima da dobra para o Moderador.

---

### História de Usuário 4 — Roleta auditada e Lobby vivo (Prioridade: P2)

Como participante aguardando o início da partida no lobby ou o sorteio da letra na roleta, quero ver a entrada animada de novos jogadores com toast discreto `"X entrou na sala"` e estado `"Entrando..."` antes de falso `"Offline"`, enquanto a roleta mantém o rolo horizontal com som e destaque sem exibir letras ambíguas (`#196`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um novo jogador entra na lista `room.players` no lobby, **Quando** o estado atualiza, **Então** a linha entra com animação suave (`slide + destaque`), aparece o toast discreto `"X entrou na sala"` e jogadores recém-chegados sem confirmação de presença exibem `"Entrando..."` antes de marcar `"Offline"`.
2. **Dado** o sorteio da letra na Roleta Expressiva (`AdedonhaLetterReel` + `AdedonhaLetterCelebration`), **Quando** o rolo gira e trava na letra sorteada, **Então** preserva integralmente a sincronia da `#196` e os sons/animações da `#209`.

---

### Casos de Borda (Edge Cases)

- **`reduceMotion` ativo:** todas as animações (confete, escalonamento, flash/shake, count-up, transição de fase e entrada no lobby) aparecem imediatamente no estado final sem movimento.
- **Áudio desligado ou indisponível (ex.: navegador sem captura/autoplay):** `GameFeedbackUseCases` degrada silenciosamente e a interface continua exibindo o micro-indicador visual de som nos momentos principais sem lançar erros.
- **Empates no placar:** quando dois ou mais jogadores têm a mesma pontuação, o ranking desempata por respostas únicas e gritos `ADEDONHA!`, exibindo a nota explícita do critério de desempate.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Calcular em `AdedonhaUseCases.getRoundStandings(room)` o ranking com delta de pontuação da rodada, variação de posição e indicação de empate.
- **`RF-02`**: Adicionar `notifyAdedonhaStop`, `notifyAdedonhaStopTick` e `notifyAdedonhaVictory` em `IGameFeedbackUseCases` / `GameFeedbackUseCases` reutilizando os ativos de som e `IHapticService`.
- **`RF-03`**: Atualizar `AdedonhaLobbySection`, `AdedonhaFillingSection`, `AdedonhaStopOverlay`, `AdedonhaTallySection`, `AdedonhaSummarySection`, `AdedonhaPodiumCelebration` e `src/view/adedonha.tsx` usando apenas tokens de `@/view/theme` e respeitando `reduceMotion`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`AdedonhaPlayerRoundSummary`** em `src/model/entities/multiplayerSession.ts`: tipo literal puro contendo `playerId`, `roundPointsDelta`, `rankDelta` e `isTied`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os novos banners, toasts, botões fixos e selos mantêm alvos mínimos de `48 dp × 48 dp` (`64 dp` Jumbo), contraste WCAG 2.1 AA, independência de cor (cor + ícone + texto) e suporte completo a `reduceMotion` (`RNF09`).
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações**.
