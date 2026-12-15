# 📋 Especificação de Funcionalidade (`spec.md`): Correções de TopBar, Timer Noturno e Papéis Eliminados no Cidade Dorme

- **Branch da Feature:** `fix/051-uc07-topbar-timer-papeis-mortos`
- **Criado em:** 2026-12-03
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC07` (`RF18`, `RF19`, `RF20`, `RNF07`, `RNF08`, `RNF10`, `RNF11`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/cidade-dorme.md`
- **Issue vinculada:** `#145` (relacionada a `#134` e `#138`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — TopBar compacta e legível na partida de Cidade Dorme (Prioridade: P1)

Como jogador ou moderador de uma partida de **Cidade Dorme** em tela estreita (~360–390 dp), quero visualizar o botão `← Sair`, o título da fase com os indicadores de etapa (`Noite 1 · Assassino`, `Noite 1 · Detetive`, etc.) e o controle `👥 X vivos` / `Votos X/Y` na mesma barra superior sem quebra de linha nem sobreposição, com botões compactos que preservem o alvo mínimo acessível de toque (`48 dp`).

**Por que esta prioridade:** Nos testes reais em dispositivos móveis/Web, o título `Noite 1 · Assassino` encosta no botão `Sair` e o chip `5 vivos` quebra em duas linhas, prejudicando a legibilidade e o alinhamento central da TopBar.

**Como testar independentemente:** Renderizar `CidadeDormeScreen` em todas as fases (`night_assassin`, `night_angel`, `night_detective`, `day_debate`, `day_voting`, `vote_result`) em largura reduzida e validar a presença da variante compacta (`size="compact"`), `numberOfLines={1}` e área de toque mínima (`48 dp` via altura + `hitSlop`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador está em uma fase noturna (`Noite 1 · Assassino` ou `Noite 1 · Detetive`) em uma tela estreita, **Quando** a TopBar é renderizada, **Então** o botão `← Sair` e o chip `👥 5 vivos` utilizam a variante `compact` do Design System sem quebra de linha (`numberOfLines={1}`) e o título central com os 4 dots permanece centralizado sem colidir com as laterais.
2. **Dado** que a partida avança para a fase `day_voting`, **Quando** o chip exibe `Votos X/Y`, **Então** o rótulo permanece em linha única e respeita `allowFontScaling` até `typography.maxScale`.
3. **Dado** que o usuário toca nos controles compactos da TopBar, **Quando** a área interativa é medida, **Então** o alvo de toque efetivo continua garantindo pelo menos `48 dp` de altura por meio da combinação de altura visual compacta e `hitSlop`.

---

### História de Usuário 2 — Transição imediata do cronômetro noturno ao zerar (`00:00`) (Prioridade: P1)

Como participante ou anfitrião durante os turnos da Noite no **Cidade Dorme**, quero que, assim que o cronômetro chegar a `00:00`, a transição para o próximo turno ou para o Amanhecer aconteça imediatamente sem o relógio ficar preso exibindo `00:00` por vários segundos.

**Por que esta prioridade:** A demora pós-`00:00` quebra o ritmo da narração presencial, confunde o grupo sobre se a fase já mudou e expõe atraso de sincronização entre anfitrião e convidados.

**Como testar independentemente:** Executar a contagem até `phaseEndsAt` tanto com `MemoryMultiplayerRoomService` quanto com mocks de `SupabaseMultiplayerRoomService` e `useCidadeDormeViewModel`, verificando disparo imediato em `phaseEndsAt` e watchdog ágil para os demais participantes.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que uma fase cronometrada (`night_assassin`, `night_angel`, `night_detective`) possui `phaseEndsAt` definido, **Quando** o relógio do aparelho do Anfitrião atinge exatamente `phaseEndsAt`, **Então** a ViewModel dispara `autoAdvanceNightTurn` imediatamente (sem esperar o próximo ciclo lento de `1000 ms`) e a transição é executada em uma única operação atômica no serviço sem aguardar a conclusão do áudio do Narrador (`speakIfHost`).
2. **Dado** que um convidado está com o cronômetro zerado (`00:00`) e o evento Realtime atrasa ou há pequeno drift de relógio, **Quando** o watchdog entra em ação, **Então** a atualização da sala é verificada em intervalo curto (`600 ms`) até sincronizar a nova fase.
3. **Dado** que o aplicativo está operando offline com `MemoryMultiplayerRoomService`, **Quando** o tempo de um turno noturno termina, **Então** o avanço ocorre instantaneamente com atualização imediata de estado e legenda.

---

### História de Usuário 3 — Pular turnos noturnos de papéis já revelados como mortos (Prioridade: P1)

Como grupo jogando **Cidade Dorme**, quero que o jogo pule automaticamente o turno noturno de qualquer papel que já tenha sido revelado como morto em um turno anterior (e não o mencione na fala nem na legenda do Narrador), valendo para todos os papéis noturnos.

**Por que esta prioridade:** Chamar um papel já revelado morto (ex.: *"Anjo, acorde..."* quando toda a mesa já sabe que o Anjo morreu na noite ou votação anterior) quebra a imersão, desperdiça `15s–20s` por noite e confunde os jogadores.

**Como testar independentemente:** Simular partidas via `CidadeDormeUseCases` + `MemoryMultiplayerRoomService` e testar a lógica SQL da RPC com cenários de Anjo morto, Detetive morto, ambos mortos, morte na mesma noite vs. turno anterior, e `revealRoleOnDeath = false`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `revealRoleOnDeath` está ativado (`true`) e o jogador com papel `anjo` foi eliminado e revelado como morto em um Amanhecer ou Votação anterior, **Quando** a Noite seguinte avança após o turno do `assassino`, **Então** o turno `night_angel` é pulado diretamente para `night_detective` e a legenda/fala do Narrador diz apenas *"Assassino, volte a dormir e feche os olhos. Detetive, acorde e aponte um suspeito para investigar."* (sem mencionar o Anjo).
2. **Dado** que `revealRoleOnDeath` está ativado (`true`) e o jogador com papel `detetive` já foi revelado como morto (com `anjo` vivo), **Quando** o turno `night_angel` termina, **Então** a sala avança diretamente para o **Amanhecer** (`day_debate` ou `finished`) sem passar por `night_detective` e sem mencionar o Detetive.
3. **Dado** que `revealRoleOnDeath` está ativado (`true`) e tanto `anjo` quanto `detetive` já foram revelados como mortos, **Quando** o turno `night_assassin` termina, **Então** a sala avança diretamente para o **Amanhecer** (`day_debate` ou `finished`) sem passar por `night_angel` nem `night_detective`.
4. **Dado** que `revealRoleOnDeath` está desativado (`false` — modo difícil), **Quando** o Anjo ou o Detetive é eliminado, **Então** seus papéis não foram revelados à mesa; portanto todos os turnos noturnos continuam sendo chamados normalmente para preservar o sigilo e evitar dedução (mantendo os jogadores mortos bloqueados em Modo Espectador).
5. **Dado** que a partida está no **Supabase** com isolamento `RNF11`, **Quando** o turno noturno avança, **Então** a decisão de qual papel ainda possui jogador vivo é computada exclusivamente no servidor via RPC, sem expor os papéis dos outros jogadores aos clientes (nem mesmo ao Anfitrião).

---

### Casos de Borda (Edge Cases)

- **Anjo ou Detetive atacado na mesma noite (antes do Amanhecer):** Como a morte ainda não foi anunciada nem revelada naquela noite, a verificação ocorre normalmente entre o fim de um turno e o início do próximo — o ataque do Assassino só elimina no Amanhecer (`resolveCidadeDormeDawn`), então na mesma noite os demais papéis vivos ainda jogam normalmente e só passam a ser pulados a partir da Noite seguinte após a revelação no Amanhecer ou na Votação.
- **Múltiplos jogadores com o mesmo papel (se houver no futuro ou múltiplos Assassinos):** Um papel só é considerado eliminado quando **não há nenhum jogador vivo (`isAlive === true`)** com aquele papel.
- **Avanço idempotente:** Se dois disparos de `autoAdvanceNightTurn` ocorrerem quase simultaneamente para o mesmo `(expectedPhase, expectedRound)`, apenas o primeiro avança a fase; o segundo retorna a sala atual sem duplicar transições nem falas.
- **Resolução do Amanhecer a partir de qualquer fase noturna válida:** Quando `night_angel` ou `night_detective` é pulado e a noite termina após `night_assassin` ou `night_angel`, o servidor e o cliente em memória permitem resolver o Amanhecer diretamente a partir dessa última fase noturna ativa.
- **Modo offline (`MemoryMultiplayerRoomService`):** Todo o fluxo (TopBar compacta, timer exato e pulo de papéis revelados como mortos) funciona integralmente offline sem depender do Supabase.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: O Design System (`design-system/`, `src/view/theme.ts`, `ExpressiveButton`, `ExpressiveChip`) deve disponibilizar variante `size="compact"` para controles de barra superior mantendo área mínima de toque de `48 dp` e evitando quebra de texto (`numberOfLines={1}`).
- **`RF-02`**: A TopBar de `src/view/cidade-dorme.tsx` deve usar os controles compactos à esquerda (`← Sair`) e à direita (`X vivos` / `Votos X/Y`) com distribuição flex que garanta centralização e impedimento de sobreposição com o título da fase.
- **`RF-03`**: A transição ao zerar `phaseEndsAt` deve ser disparada com precisão temporal na `ViewModel` e executada via chamada única atômica no `IMultiplayerRoomService` (`advanceCidadeDormeNightTurn`), sem bloquear o retorno aguardando `INarratorAudioService.speak`.
- **`RF-04`**: O avanço de turno noturno (`MemoryMultiplayerRoomService` e RPC Supabase `cidade_dorme_advance_night_turn`) deve pular todo papel noturno sem jogadores vivos quando `config.revealRoleOnDeath === true`, adaptando a `narratorCaption` para não mencionar papéis pulados.
- **`RF-05`**: Quando `config.revealRoleOnDeath === false`, nenhum turno noturno pode ser pulado com base em eliminação secreta, preservando `RNF11` e impedindo dedução por tempo/ausência de narração.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`CidadeDormeRoom`**: Estado da sala, `phase`, `phaseEndsAt`, `currentRound`, `config`, `narratorCaption`, `players` e `version`.
- **`CidadeDormePlayer`**: Jogador da sala com `id`, `nickname`, `isAlive`, `role`, `isReady` e `hasVoted`.
- **`CidadeDormeConfig`**: Configurações da sala, incluindo `nightTurnSeconds` e `revealRoleOnDeath`.
- **`CidadeDormePhase`**: Fases da partida (`night_assassin`, `night_angel`, `night_detective`, `day_debate`, `finished`, etc.).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Controles compactos da TopBar preservam alvo interativo mínimo de `48 dp` (altura visual + `hitSlop`), `accessibilityRole`, `accessibilityLabel` e `allowFontScaling`, sem quebra de linha em `5 vivos` nem colisão com `Noite X · <Papel>`.
- **`CS-02` (Latência / Ritmo)**: Ao atingir `00:00`, o turno noturno avança imediatamente sem travar a UI esperando `speakIfHost` e com watchdog reduzido (`600 ms`) para convidados.
- **`CS-03` (Regra de Jogo & `RNF11`)**: Papéis já revelados como mortos não são mais chamados nem mencionados pelo Narrador (para todos os papéis), com avaliação no servidor no Supabase mantendo sigilo total dos papéis vivos/mortos ocultos.
- **`CS-04` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações**.
