# Especificação: Votação do Cidade Dorme com Confirmação Parcial, Timer e Aviso de Debate Encerrado

- **Feature**: `071-cidade-dorme-votacao-quorum-timer`
- **Branch**: `fix/192-cidade-dorme-votacao-quorum-timer`
- **Status**: `Implementado`
- **Casos de Uso / Requisitos**: `UC07` (Cidade Dorme — Dia, Votação e Apuração)
- **Issue vinculada**: `#192`

---

## 1. Visão Geral (O QUE e POR QUÊ)

Durante a fase de votação (`day_voting`) do **Cidade Dorme**, o botão **"Apurar Votos (N/M)"** podia ser acionado com votação parcial sem nenhum aviso, sem quórum ou confirmação. Além disso, a tela de votação não possuía cronômetro nem indicava quais jogadores vivos ainda precisavam votar, e os demais jogadores não recebiam aviso quando o Moderador encerrava o debate antes do tempo terminar.

Esta especificação corrige os três pontos preservando o **sigilo dos votos**:
1. **Confirmação explícita em apuração parcial**: se ainda faltam jogadores vivos votarem, o Moderador precisa confirmar em um `ConfirmModal` (*"Apurar com N/M votos?"*) listando quem ainda não votou;
2. **Timer e status de quem falta votar na `day_voting`**: cronômetro regressivo sincronizado com `phaseEndsAt` (`45 s`) e lista de jogadores pendentes sem revelar em quem ninguém votou;
3. **Aviso de debate encerrado antecipadamente**: `narratorCaption` diferenciada e exibida na tela de votação quando o Moderador encerra o debate antes do cronômetro zerar.

---

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### US1 (P1) — Confirmação explícita ao apurar votação parcial
**Como** Moderador do Cidade Dorme, **quero** ser avisado e confirmar antes de apurar votos quando ainda faltarem jogadores vivos votarem, **para** evitar encerrar a votação acidentalmente enquanto outros ainda estão escolhendo.

- **Cenário 1.1 (Todos os vivos já votaram)**:
  - **Dado** que todos os `M` jogadores vivos já registraram voto (`totalVotesCast === alivePlayers.length`),
  - **Quando** o Moderador toca em **"Apurar Votos (M/M)"**,
  - **Então** a apuração é executada imediatamente, sem modal de confirmação.
- **Cenário 1.2 (Votação parcial — faltam votos)**:
  - **Dado** que apenas `N` de `M` jogadores vivos votaram (`N < M`),
  - **Quando** o Moderador toca em **"Apurar Votos (N/M)"**,
  - **Então** deve abrir um `ConfirmModal` com título `"Apurar com N/M votos?"`, informando quantos e quais jogadores vivos ainda não votaram, e oferecendo **"Continuar votação"** (cancela) e **"Apurar agora"** (confirma e chama `onTallyVotes`).

### US2 (P1) — Timer e indicação de quem falta votar (com sigilo)
**Como** participante vivo na roda, **quero** ver quanto tempo resta para votar e quem ainda não votou, **para** saber se a votação está em andamento e aguardar os colegas sem saber em quem cada um votou.

- **Cenário 2.1 (Cronômetro na votação)**:
  - **Dado** que o Moderador iniciou a votação (`startVotingPhase`),
  - **Quando** a sala entra em `day_voting`,
  - **Então** o `phaseEndsAt` é definido com `CIDADE_DORME_VOTING_SECONDS` (`45 s`) e a tela exibe `<ExpressiveTimer />` em contagem regressiva sincronizada.
- **Cenário 2.2 (Indicação de pendentes sem quebrar sigilo)**:
  - **Dado** que `day_voting` está ativa com `M` jogadores vivos,
  - **Quando** `N` jogadores já votaram e `M - N` ainda não votaram (`!p.hasVoted && !votesByPlayerId[p.id]`),
  - **Então** um card de acompanhamento mostra `"Votos: N/M"` e exibe os nomes dos pendentes em `ExpressiveTag` (ou *"Todos os jogadores votaram!"* em tom `success` quando `0` faltarem), sem jamais expor a escolha de voto de ninguém.

### US3 (P1) — Aviso quando o debate é encerrado antecipadamente
**Como** jogador da sala, **quero** ver um aviso claro quando o Moderador encerrar o debate antes do tempo, **para** entender imediatamente que a votação já abriu.

- **Cenário 3.1 (Encerramento antecipado vs tempo esgotado)**:
  - **Dado** que o debate (`day_debate`) ainda tinha mais de `1 s` restante em `phaseEndsAt`,
  - **Quando** o Moderador aciona `startVotingPhase`,
  - **Então** `narratorCaption` registra *"O Moderador encerrou o debate antecipadamente. Votem pelo celular em quem vocês acreditam ser o Assassino."* e a tela `day_voting` exibe um banner informativo com esse aviso para todos os jogadores.

---

## 3. Requisitos Não Funcionais e Critérios de Aceite

- **RNF1**: Zero cores literais fora de `src/view/theme.ts`; usar `ConfirmModal`, `ExpressiveTimer`, `ExpressiveTag` e tokens `banner.info.*` / `card.*` via `useTheme()`.
- **RNF2**: Manter isolamento estrito das 7 camadas MVVM e garantir que `npm run check` e `npm test` passem com zero violações.
- **RNF3**: Quem falta votar, a necessidade de confirmação e o encerramento antecipado são decididos no Use Case/ViewModel; a View só recebe esses valores por props.

### US4 (P2) — Tempo da votação esgotado
- **Cenário 4.1**: **Dado** que o cronômetro da `day_voting` chegou a `00:00` e ainda faltam votos, **Quando** um jogador que não é o Moderador olha a tela, **Então** vê *"O tempo de votação acabou. Aguardando o Moderador apurar os votos."*; a votação continua aberta até o Moderador apurar.
