# 📋 Especificação de Funcionalidade (`spec.md`): Duração Adequada, Feedback Explícito de Ação e Aviso de Timeout nos Turnos Noturnos do Cidade Dorme

- **Branch da Feature:** `fix/193-cidade-dorme-turnos-noturnos`
- **Criado em:** 2026-12-08
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC07` (`RF10`, `RF18`, `RF19`, `RNF06`, `RNF07`, `RNF08`, `RNF11`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `docs/jogos/cidade-dorme.md`, `specs/015-fix-cidade-dorme-sigilo-rnf11/`, `specs/022-fix-cidade-dorme-sigilo-tela-noite/`
- **Issue vinculada:** `#193` (`Heber-Bringel/pg-play-app#193`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Tempo suficiente para ouvir o Narrador, abrir o turno e confirmar a ação sem violar o sigilo `RNF11` (Prioridade: P1)

Como **jogador com papel ativo na noite** (*Assassino*, *Anjo* ou *Detetive*) no *Cidade Dorme* (`UC07`), quero dispor de uma janela de tempo noturno compatível com a locução do Narrador (`30 s`, `45 s` ou `60 s`, unificada entre modo Online e Prática Local) e uma orientação clara no card fechado, para conseguir ouvir meu chamado de olhos fechados, tocar em *"Consultar Meu Turno"*, selecionar um jogador da roda e confirmar minha ação sem perder a jogada no último segundo — mantendo 100% da camuflagem visual presencial (`RNF11`).

**Por que esta prioridade:** No teste multiplayer com 5 jogadores (sala `RVQF3E`), `nightTurnSeconds` era `15 s` / `20 s`, mas o prazo começava a correr junto com as falas de `6 s` a `10 s` do Narrador. Quando o jogador abria os olhos ao ouvir seu papel, restavam apenas `8 s` a `12 s` para abrir o painel, ler a lista e confirmar: tanto a Assassina quanto o Detetive perderam suas ações por timeout com o alvo já escolhido. Além disso, abrir o painel automaticamente apenas para o papel ativo é proibido pelo `RNF11` (Spec `022` / Issue `#66`), pois entregaria o papel pelo brilho/layout diferente na roda escura.

**Como testar independentemente:** Criar sala de *Cidade Dorme* (em memória e no motor Cloudflare), validar as opções unificadas de tempo noturno (`30 s`, `45 s`, `60 s`), confirmar que antes do toque em *"Consultar Meu Turno"* a árvore renderizada (`toJSON()`) de quem age e de quem dorme permanece idêntica (`RNF11`), e executar a sequência completa de consulta + seleção + confirmação dentro do timer.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador cria uma sala de *Cidade Dorme* (em `MemoryMultiplayerRoomService` ou `cidadeDormeEngine.ts` na Cloudflare), **Quando** consulta as regras de *"Tempo por Turno da Noite"*, **Então** as opções disponíveis são `30s`, `45s` e `60s` (com o mesmo valor padrão unificado de `30s` em todos os ambientes, garantindo `> 20 s` líquidos após a fala do Narrador).
2. **Dado** que um turno noturno (`night_assassin`, `night_angel` ou `night_detective`) acabou de iniciar, **Quando** nenhum jogador tocou ainda na tela (`isNightCardRevealed === false`), **Então** todos os aparelhos vivos renderizam exatamente a mesma tela neutra camuflada (`RNF11`), com instrução clara (*"Mantenha os olhos fechados. Toque em Consultar Meu Turno apenas quando o Narrador chamar o seu papel."*) evitando consultas desnecessárias de quem não é o papel da vez.
3. **Dado** que o jogador do papel ativo abre os olhos após a fala do Narrador e toca em *"Consultar Meu Turno"*, **Quando** seleciona um alvo em `SelectableOptionItem` e toca no botão Jumbo de confirmação, **Então** há tempo hábil confortável dentro do cronômetro para concluir toda a ação.

---

### História de Usuário 2 — Confirmação explícita e visível ao registrar cada ação noturna (Prioridade: P1)

Como **Assassino, Anjo ou Detetive**, quero ver uma confirmação explícita e acessível (card/banner de sucesso com ícone, texto claro do alvo escolhido e botão *"Ocultar Agora"* com auto-ocultação de segurança após alguns segundos) imediatamente após registrar minha ação noturna, para ter certeza de que meu clique funcionou antes de voltar a fechar os olhos.

**Por que esta prioridade:** Hoje `handleConfirmAssassinTarget` e `handleConfirmAngelProtection` chamam `setIsNightCardRevealed(false)` em `0 ms` no mesmo ciclo do clique, escondendo instantaneamente o `submittedBanner` e devolvendo o jogador ao card genérico *"A cidade dorme..."* sem qualquer confirmação visual (na sala `RVQF3E`, a jogadora do Anjo não sabia se a proteção havia sido registrada).

**Como testar independentemente:** Executar `handleConfirmAssassinTarget` e `handleConfirmAngelProtection` na `useCidadeDormeViewModel` e renderizar `CidadeDormeNightSection`; verificar que o feedback explícito com `ExpressiveTag` (`icon="check-circle"`), nome do jogador escolhido e botão *"Ocultar Agora"* permanece visível por `3 s` antes de auto-ocultar para preservar o sigilo na mesa.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a Assassina selecionou `"Davi"` e tocou em *"Confirmar Alvo"*, **Quando** o servidor confirma a ação, **Então** a tela exibe imediatamente o estado de confirmação explícita (*"Ação Registrada — Alvo confirmado: Davi"*) com ícone `check-circle`, `accessibilityLiveRegion="assertive"` e botão *"Ocultar Agora"*, ocultando o card automaticamente após `3 s` para restaurar a camuflagem noturna (`RNF11`).
2. **Dado** que o Anjo selecionou `"Ana"` e tocou em *"Confirmar Proteção"*, **Quando** o servidor confirma a ação, **Então** a tela exibe imediatamente o estado de confirmação explícita (*"Proteção Registrada — Você protegeu Ana esta noite"*) com ícone `check-circle` e botão *"Ocultar Agora"*, auto-ocultando após `3 s` (alinhado ao comportamento de auto-ocultação de `4 s` já existente no veredito do Detetive).
3. **Dado** que o jogador já confirmou sua ação noturna e o card auto-ocultou, **Quando** ele toca novamente em *"Consultar Meu Turno"* ainda dentro do mesmo turno, **Então** vê claramente o estado bloqueado de ação já registrada naquele turno (sem exibir novamente a grade de alvos como pendente).

---

### História de Usuário 3 — Aviso claro no Amanhecer quando uma ação noturna se perde por timeout (Prioridade: P2)

Como **participante da partida de Cidade Dorme**, quando o tempo noturno esgotar sem que uma ação tenha sido confirmada, quero entender no Amanhecer o que ocorreu — vendo no Boletim do Amanhecer que *"Nenhuma vítima foi escolhida a tempo"* quando não houve ataque, e recebendo um aviso individual discreto no meu próprio aparelho caso o meu turno especial (*Assassino*, *Anjo* ou *Detetive*) tenha expirado antes da confirmação.

**Por que esta prioridade:** Na sala `RVQF3E`, tanto a Assassina quanto o Detetive tiveram o painel fechado silenciosamente em `00:00` e, ao amanhecer, viram apenas *"Ninguém foi eliminado durante a noite"*, sem saber se houve salvamento do Anjo, falha técnica ou perda do prazo.

**Como testar independentemente:** Simular expiração do turno `night_assassin` sem envio de alvo (`attackedPlayerId === null`) e expiração de `night_angel` / `night_detective` sem confirmação; verificar o texto do Boletim do Amanhecer em `CidadeDormeDaySection` e o `FeedbackBanner` individual apenas no aparelho do papel cujo turno expirou.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o turno do Assassino encerrou por timeout sem alvo confirmado (`dawnReport.attackedPlayerId === null` e `savedByAngel === false`), **Quando** a fase muda para `day_discussion`, **Então** o Boletim do Amanhecer e a legenda do Narrador informam claramente *"Nenhuma vítima foi escolhida a tempo"* (diferenciando de quando houve ataque bloqueado pelo Anjo).
2. **Dado** que o jogador local é o papel ativo de um turno noturno (*Assassino*, *Anjo* ou *Detetive*) e não confirmou sua escolha antes de o timer zerar e avançar de fase, **Quando** a fase seguinte inicia, **Então** apenas o aparelho desse jogador exibe um `FeedbackBanner` (`tone="warning"`, dispensável) informando que o tempo esgotou antes da confirmação da sua ação, sem expor aos demais jogadores quem deixou de agir (`RNF11`).

---

### Casos de Borda (Edge Cases)

- **Paridade visual estrita antes do toque (`RNF11` / Issue `#66`):** O teste `'deve garantir paridade visual estrita à noite antes do toque'` (`tests/mocks/cidadeDormeScreen.mock.test.tsx`) deve continuar passando integralmente: com `isNightCardRevealed === false`, `actorTree.toJSON()` e `sleeperTree.toJSON()` são byte a byte idênticos.
- **Troca rápida de fase durante a janela de auto-ocultação (`3 s` / `4 s`):** Se o turno avançar no servidor assim que a ação é confirmada (ex.: quando o último turno da noite resolve o Amanhecer), o timer de auto-ocultação pendente é cancelado com segurança (`activeTimeoutsRef`) e `isNightCardRevealed` reseta na transição de fase sem vazamento de estado.
- **Validação de entrada no UseCase:** Qualquer tentativa de configurar `nightTurnSeconds` fora de `[30, 45, 60]` em `CidadeDormeUseCases.updateConfig` lança `ValidationError` amigável.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (Novas Durações Noturnas Unificadas)**: Atualizar `CidadeDormeNightTurnDuration` para `30 | 45 | 60` (padrão `30` unificado em `MemoryMultiplayerRoomService`, `cidadeDormeEngine.ts` e `useCidadeDormePhaseTimerViewModel`), atualizando validação em `CidadeDormeUseCases.updateConfig` e chips em `CidadeDormeLobbySection`.
- **`RF-02` (Feedback Explícito com Auto-Ocultação)**: Ao confirmar alvo do Assassino ou proteção do Anjo, manter o card revelado por `3 s` exibindo confirmação semântica (`ExpressiveTag` `tone="success"` + `check-circle` + resumo da escolha + botão *"Ocultar Agora"*), bloqueando reenvio caso reaberto no mesmo turno.
- **`RF-03` (Transparência de Timeout no Amanhecer e Individual)**: Atualizar `resolveCidadeDormeDawnLocked` (`Memory`) e `resolveDawnInternal` (`Cloudflare`) + `CidadeDormeDaySection` para anunciar *"Nenhuma vítima foi escolhida a tempo"* quando `attackedPlayerId === null`, e exibir `FeedbackBanner` individual (`missedNightActionNotice`) apenas ao jogador cujo turno noturno expirou sem confirmação.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`CidadeDormeNightTurnDuration`** (`src/model/entities/multiplayerSession.ts`): `30 | 45 | 60`.
- **`CidadeDormeConfig`** e **`CidadeDormeDawnReport`** (`src/model/entities/multiplayerSession.ts`): configuração de duração noturna e relatório estruturado do amanhecer.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Sigilo Anti-Trapaça `RNF11`)**: 100% de paridade visual na tela noturna fechada entre papéis ativos e adormecidos, e avisos de perda de ação individual restritos ao aparelho do próprio papel.
- **`CS-02` (IHC / Acessibilidade)**: Confirmações e avisos de timeout combinam cor + forma + ícone (`check-circle` / `clock-alert-outline`) + `accessibilityLiveRegion="assertive"`, com alvos `>= 48 dp` (`64 dp` nos botões Jumbo).
- **`CS-03` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) executa com **0 violações**.
