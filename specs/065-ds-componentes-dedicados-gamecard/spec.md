# 📋 Especificação de Funcionalidade (`spec.md`): ds-componentes-dedicados-gamecard

- **Branch da Feature:** `feat/065-ds-componentes-dedicados-gamecard`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC01`, `UC02`, `UC03`, `UC04`, `UC05`, `UC06`, `UC09`, `UC10`, `UC11`, `UC12`, `RNF04`, `RNF06`, `RNF07`, `RNF08` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#140`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Placar compacto e legível para 3 a 6 equipes (Prioridade: P1)

Como participante ou líder de Pequeno Grupo acompanhando o **Placar Geral (`scoreboard.tsx`)**, quero visualizar todas as equipes participantes em linhas/cards compactos (`RankingTeamRow`) com posição, nome, pontuação e destaque claro do líder, para que 3 a 6 equipes caibam de forma legível sem rolagem excessiva nem descrição redundante (`"Equipe participante"`).

**Por que esta prioridade:** O uso reciclado de `GameCard` no placar ocupa altura excessiva por equipe e repete texto sem valor informativo, prejudicando a leitura rápida à distância (`RNF04`).

**Como testar independentemente:** Renderizar `RankingTeamRow` (padrão e líder, claro e escuro) e `ScoreboardScreen` com 2 e com 6 equipes via mock de ViewModel, verificando ausência de `GameCard`, presença de `RankingTeamRow`, destaque do líder e ausência do texto `"Equipe participante"`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que há de 2 a 6 equipes no placar, **Quando** a tela `ScoreboardScreen` é renderizada, **Então** cada equipe é exibida via `RankingTeamRow` com posição (`1º`, `2º`...), nome, pontuação (`pts`) e destaque visual de líder (`card.bgHighlight`, `card.borderLeader`, ícone `crown` e tag `Líder`).
2. **Dado** que não há equipes cadastradas no placar (`teams.length === 0`), **Quando** o estado vazio é exibido, **Então** a tela usa `EmptyStateCard` e o botão de ação exibe `"Escolher Jogo"` (em vez de `"Escolher Outro Jogo"`).

---

### História de Usuário 2 — Estados vazios, equipes insuficientes e avisos semânticos dedicados (Prioridade: P1)

Como usuário navegando pelas telas do **PG PLAY**, quero que estados vazios (como placar vazio, filtro sem resultados e lista de equipes vazia), avisos de equipes insuficientes e mensagens de erro/status sejam exibidos com componentes dedicados (`EmptyStateCard` e `StatusBannerCard`), em vez de reciclar `GameCard`.

**Por que esta prioridade:** `GameCard` é um card de seleção de minigame. Reutilizá-lo para erros, estados vazios e avisos mistura papéis semânticos de interface e dificulta a leitura rápida de severidade (`info`, `warning`, `error`, `success`).

**Como testar independentemente:** Renderizar `EmptyStateCard` e `StatusBannerCard` em todas as variantes (`neutral`, `info`, `success`, `warning`, `error`) e verificar os estados de erro/vazio nas telas `scoreboard.tsx`, `index.tsx`, `teams.tsx`, `welcome.tsx`, `quiz.tsx`, `mimica.tsx`, `forca.tsx`, `termometro.tsx`, `versiculo.tsx`, `quem-sou-eu.tsx` e `desenho.tsx`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que uma tela entra em estado vazio ou de equipes insuficientes (`< 2` equipes), **Quando** o aviso é renderizado, **Então** utiliza `EmptyStateCard` com ícone semântico, título, descrição concisa e badge/ação opcional acessível.
2. **Dado** que ocorre um erro de carregamento ou uma transição de status (ex.: fim de partida ou instrução de turno), **Quando** o cartão informativo é exibido, **Então** utiliza `StatusBannerCard` com tom semântico adequado (`error`, `warning`, `success`, `info`, `neutral`) e tokens de `component.banner.*` / `component.card.*`.

---

### História de Usuário 3 — Card de enunciado limpo no Quiz Relâmpago (Prioridade: P1)

Como participante jogando o **Quiz Relâmpago (`quiz.tsx`)**, quero ler o enunciado da pergunta em um card dedicado (`QuizQuestionCard`) focado na pergunta e no indicador `Pergunta X/Y`, sem ícone `?` gigante nem instrução repetitiva (`"Toque na alternativa correta antes que o tempo acabar."`), para ganhar foco visual e espaço para as alternativas `A–D`.

**Por que esta prioridade:** Reduz ruído visual durante o cronômetro de 15–30s e melhora a legibilidade do enunciado em telas menores.

**Como testar independentemente:** Renderizar `QuizQuestionCard` e `QuizScreen` na fase `playing`, confirmando presença de `QuizQuestionCard`, tag `Pergunta 1/4`, ausência de `GameCard` e ausência do texto repetitivo.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Quiz está na fase `playing`, **Quando** a pergunta atual é exibida, **Então** `QuizQuestionCard` mostra a `ExpressiveTag` de progresso (`Pergunta X/Y`) e o texto da pergunta em tipografia `font.title`, sem ícone `?` decorativo nem subtítulo repetitivo.

---

### História de Usuário 4 — `GameCard` exclusivo para cards de minigames (Prioridade: P2)

Como mantenedor do Design System **PG Play Expressive**, quero que `GameCard` seja utilizado exclusivamente para representar minigames (no Hub `src/view/index.tsx` e na entrada de jogos multiplayer `src/view/components/multiplayerEntrySection.tsx`), garantindo separação clara de responsabilidade entre componentes.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** uma busca por `GameCard` em todo o diretório `src/view/`, **Quando** a refatoração é concluída, **Então** `GameCard` só é importado por `src/view/index.tsx` e `src/view/components/multiplayerEntrySection.tsx` (além de sua definição em `src/view/components/gameCard.tsx`).

---

### Casos de Borda (Edge Cases)

- Nomes de equipes longos no `RankingTeamRow` devem truncar com reticências (`numberOfLines={1}`) sem quebrar o alinhamento da pontuação à direita.
- Quando `EmptyStateCard` recebe uma `action` interativa (ex.: botão `"Limpar filtros"`), a ação deve ficar fora do container `accessible` para não ocultar o botão de leitores de tela nem de consultas de teste.
- `StatusBannerCard` no tom `error` ou `warning` deve usar `accessibilityRole="alert"`, enquanto tons informativos/neutros/sucesso usam `accessibilityRole="summary"`.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos de Design System (`DS`)
- **`DS-140-01`**: Criar `RankingTeamRow` em `src/view/components/rankingTeamRow.tsx` com tokens `semantic.*` e `component.card.*`.
- **`DS-140-02`**: Criar `EmptyStateCard` em `src/view/components/emptyStateCard.tsx` com variantes `neutral`, `action` e `warning`.
- **`DS-140-03`**: Criar `StatusBannerCard` em `src/view/components/statusBannerCard.tsx` com tons `neutral`, `info`, `success`, `warning` e `error` usando `component.banner.*` / `component.card.*` (sem `borderColor` semântico direto).
- **`DS-140-04`**: Criar `QuizQuestionCard` em `src/view/components/quizQuestionCard.tsx` focado em `progressLabel` e `question`.
- **`DS-140-05`**: Substituir todos os usos reciclados de `GameCard` em `src/view/*.tsx` e `src/view/components/*.tsx`, mantendo `GameCard` apenas para cards de minigames e atualizando `design-system/04-componentes/card-de-jogo.md`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- Nenhuma entidade alterada (escopo exclusivo da camada `src/view/`, `design-system/04-componentes/card-de-jogo.md` e `tests/`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01`**: `GameCard` usado exclusivamente para cards de minigames.
- **`CS-02`**: Placar comporta 3 a 6 equipes de forma legível e compacta; CTA do placar vazio corrigido para `"Escolher Jogo"`.
- **`CS-03`**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest --passWithNoTests`) aprovado com **0 violações**.
