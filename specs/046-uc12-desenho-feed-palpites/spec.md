# 📋 Especificação de Funcionalidade (`spec.md`): UC12 — Feed Dedicado de Palpites na Parte Inferior

- **Branch da Feature:** `feat/046-uc12-desenho-feed-palpites`
- **Criado em:** 2026-12-02
- **Status:** Rascunho — aguardando aprovação
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Caso(s) de Uso / Requisito(s):** `UC12` (`RF43`, `RNF01`, `RNF06`, `RNF07`, `RNF09`, `RNF11`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/desenho-relampago.md`
- **Issue vinculada:** `#125`
- **Milestone:** `v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`
- **Dependências / Ordem Recomendada:** Etapa `046` da série `UC12` (`044 → 045 → 046 → 047`). Prepara a variante visual `quase` no componente `DesenhoGuessFeed` para ser consumida pela `specs/047-uc12-desenho-palpite-proximo/`.

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Feed de palpites dedicado com rolagem própria e auto-scroll (Prioridade: P1)

Como **Adivinhador ou Desenhista na Sala**, quero acompanhar todos os palpites do turno em um feed compacto com altura limitada, rolagem interna independente e rolagem automática para o último palpite, para ler as tentativas do grupo sem poluir o quadro nem empurrar os controles para fora da tela.

**Por que esta prioridade:** Atualmente `src/view/desenho.tsx` exibe apenas `room.guesses.slice(-6)` dentro de um `sectionCard` no final do `ScrollView` geral, causando acúmulo visual na parte inferior, ocultando palpites anteriores e dificultando a leitura quando o teclado virtual abre.

**Como testar independentemente:** Renderizar o `DesenhoGuessFeed` com estado vazio, com 1 palpite e com 15+ palpites, verificar altura controlada (`guessFeed.maxHeight`), rolagem automática `scrollToEnd` respeitando `reduceMotion` e visibilidade tanto para o Adivinhador (acima do campo de envio) quanto para o Desenhista (abaixo do quadro, sem campo de envio).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o turno acabou de iniciar (`room.guesses.length === 0`), **Quando** o `DesenhoGuessFeed` é exibido, **Então** mostra o estado vazio claro *"Nenhum palpite ainda. Seja o primeiro!"* sem ocupar espaço excessivo na tela.
2. **Dado** que vários jogadores enviam palpites durante o turno, **Quando** novos itens chegam em `room.guesses`, **Então** o feed exibe todos os palpites do turno (sem cortar em `slice(-6)`) dentro de uma `FlatList` com altura máxima controlada (`guessFeed.maxHeight`) e rola automaticamente até o final (`scrollToEnd({ animated: !reduceMotion })`) (`RF43`, `RNF09`).
3. **Dado** que um palpite pertence ao jogador local (`guess.playerId === currentPlayerId`), **Quando** renderizado no feed, **Então** aparece alinhado à direita com destaque visual próprio; palpites dos demais colegas aparecem alinhados à esquerda exibindo o apelido do autor (`RF43`).
4. **Dado** que o usuário é **Adivinhador**, **Quando** toca no campo de palpite e abre o teclado virtual em tela pequena, **Então** o `DesenhoGuessFeed` fica posicionado logo acima do formulário de palpite dentro de `KeyboardAvoidingView` (e `keyboardShouldPersistTaps="handled"`), mantendo o campo e o botão enviar acessíveis (`RF43`).
5. **Dado** que o usuário é **Desenhista**, **Quando** está desenhando na fase `drawing`, **Então** visualiza o `DesenhoGuessFeed` compacto abaixo do `DrawingCanvas`, sem o formulário de envio de palpite (`RF43`).

---

### História de Usuário 2 — Diferenciação acessível entre palpite comum, acerto e proximidade sem spoiler (Prioridade: P1)

Como **Participante da Sala**, quero distinguir instantaneamente no feed um palpite comum, uma confirmação de acerto e um aviso de proximidade sem depender apenas de cor e sem vazar a palavra secreta, para manter o jogo justo e acessível.

**Por que esta prioridade:** Atende diretamente `RNF06` (redundância visual cor + ícone + texto) e `RNF11` (sigilo da resposta correta).

**Como testar independentemente:** Renderizar `DesenhoGuessFeed` com itens nas variantes `comum`, `acerto` (`isCorrect: true`) e `quase` (preparada via prop/estado), verificando ícones, textos e ausência da palavra secreta quando `isCorrect === true`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um palpite no feed tem `isCorrect === true`, **Quando** o `DesenhoGuessFeed` renderiza a bolha, **Então** aplica a variante `acerto` (cor semântica `success`, ícone `check-circle` e texto com *"acertou!"* + pontos, nunca exibindo a palavra secreta — `RNF06`, `RNF11`).
2. **Dado** que o componente suporta a variante `quase`, **Quando** um item de proximidade for exibido (a ser ativado pela `specs/047-uc12-desenho-palpite-proximo/`), **Então** aplica a variante `quase` (cor semântica `warning`, ícone e texto indicativo sem revelar o palpite próximo).
3. **Dado** que um novo palpite é renderizado no final da lista, **Quando** é o último item visível, **Então** possui `accessibilityLiveRegion="polite"` para anunciar atualizações em leitores de tela (`RNF06`).

---

### Casos de Borda (Edge Cases)

- **Lista vazia (`guesses.length === 0`):** não dispara `scrollToEnd` nem quebra `FlatList`; exibe o texto *"Nenhum palpite ainda. Seja o primeiro!"*.
- **Palpite muito longo (até `maxLength={40}`):** quebra de linha dentro da bolha respeitando `maxWidth` para não estourar horizontalmente o container.
- **Uso com `reduceMotion === true`:** `scrollToEnd` executa com `animated: false` (salto imediato sem animação).
- **Conflito de rolagem entre `FlatList` interna e `ScrollView` da tela:** `nestedScrollEnabled={true}` na `FlatList` permite rolar o feed no Android dentro do `ScrollView` principal.
- **Compatibilidade antes da Spec `047`:** enquanto `DesenhoGuess` ainda não possuir `isClose` em `src/model/`, o componente `DesenhoGuessFeed` aceita um campo opcional (ex.: `isClose?: boolean` no item/prop) de modo que a Issue `#125` funcione de forma independente da `#126`.

---

## 2. Decisões de Design & Escopo

### Decisões Registradas
1. **Componente dedicado (`src/view/components/desenhoGuessFeed.tsx`):** encapsula a `FlatList`, estado vazio, bolhas alinhadas (direita para autor local, esquerda para colegas), variantes (`comum`, `acerto`, `quase`), `accessibilityLiveRegion="polite"` no último item e auto-scroll controlado por `reduceMotion`.
2. **Sem truncamento em `slice(-6)`:** remove `room.guesses.slice(-6)` de `src/view/desenho.tsx` para mostrar todo o histórico do turno atual dentro de uma janela de altura controlada por `guessFeed.maxHeight`.
3. **Posicionamento integrado com teclado:** feed posicionado logo acima do formulário de envio de palpites (para adivinhadores) dentro de `KeyboardAvoidingView` + `keyboardShouldPersistTaps="handled"`; para o desenhista, exibido de forma compacta abaixo do `DrawingCanvas`.
4. **Preparação da variante `quase`:** `DesenhoGuessFeed` já define a estilização e renderização da variante `quase` (cor warning + ícone + texto), que passará a ser preenchida em runtime quando a Issue `#126` (`specs/047-uc12-desenho-palpite-proximo/`) adicionar `isClose` ao domínio.

### Fora do Escopo desta Spec
- Cálculo de proximidade / distância de edição (*"É quase isso!"*) e alteração de RPC Supabase (cobertos na `specs/047-uc12-desenho-palpite-proximo/`).
- Chat livre fora do turno de desenho (`lobby`, `turn_summary`, `finished`).

### Perguntas Abertas / Pendências antes de Implementar
- **Tokens do Design System (Regra de Ouro 10):** formalizar em `design-system/02-tokens.md` e `design-system/04-componentes/tela-de-desenho.md` os novos tokens `component.guessFeed.*` (`maxHeight`, `bg`, `border`, `radius`, `padding`, `gap`, `bubble.*` para variantes `comum`, `own`, `acerto`, `quase`) antes de editar `src/view/theme.ts`.

---

## 3. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (`RF43`)**: O feed de palpites deve ser exibido em componente próprio (`DesenhoGuessFeed`) usando `FlatList` com `guessFeed.maxHeight`, rolagem interna (`nestedScrollEnabled`) e auto-scroll para o último item.
- **`RF-02` (`RF43`, `RNF06`, `RNF11`)**: As bolhas devem diferenciar autor (próprio à direita vs outros à esquerda) e status (`comum`, `acerto`, `quase`) usando cor + ícone + texto, nunca revelando a palavra correta em acertos.
- **`RF-03` (`RF43`, `RNF09`)**: A tela `src/view/desenho.tsx` deve integrar o feed logo acima do campo de palpite com `KeyboardAvoidingView` e respeitar `reduceMotion` na animação de rolagem.
- **`RF-04` (`RNF01`)**: Zero valores literais de cor fora de `src/view/theme.ts`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`DesenhoGuess`** (`src/model/entities/multiplayerSession.ts`): utilizada via `import type` em `src/view/components/desenhoGuessFeed.tsx` (sem alteração estrutural nesta spec).

---

## 4. Critérios de Sucesso, Acessibilidade e Aceite *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Diferenciação por cor + ícone + texto (`RNF06`), `accessibilityLiveRegion="polite"` no último palpite, `allowFontScaling` nos textos e respeito a `reduceMotion` (`RNF09`).
- **`CS-02` (Arquitetura MVVM)**: `npm run check` executa com **0 violações**.

### Critérios de Aceite da Issue `#125`
1. [ ] Feed de palpites ocupa área controlada com rolagem própria e rolagem automática para o último palpite, sem empurrar nem acumular visualmente a tela.
2. [ ] Diferenciação clara entre palpite comum e acerto (cor + ícone + texto, `RNF06`), preservando sigilo da resposta (`RNF11`).
3. [ ] Funciona adequadamente com o teclado aberto em telas pequenas e com `useReduceMotion`.
4. [ ] Interface 100% com tokens de `src/view/theme.ts` e `npm run check` passando com 0 violações.
