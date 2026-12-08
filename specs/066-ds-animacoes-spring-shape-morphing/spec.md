# 📋 Especificação de Funcionalidade (`spec.md`): Animações Material 3 Expressive (`spring physics` e `shape morphing`)

- **Branch da Feature:** `feat/066-ds-animacoes-spring-shape-morphing`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `RNF06`, `RNF07`, `RNF08`, `RNF09`, `RNF10` e Princípio 2 de `design-system/01-principios.md` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `design-system/04-componentes/botao.md`
- **Issue vinculada:** `#184`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Física de mola e *shape morphing* no `ExpressiveButton` (Prioridade: P1)

Como jogador ou líder do Pequeno Grupo interagindo com os botões de ação do **PG PLAY**, quero sentir uma resposta elástica e tátil ao pressionar (`scale` com física de mola e mudança progressiva de forma `radius.full` → `radius.md`) para ter confirmação imediata e expressiva de que o toque foi registrado, mesmo na correria de uma rodada cronometrada.

**Por que esta prioridade:** O Princípio 2 do **PG Play Expressive** define *Motion Physics* (`motion.spring.spatial`) e *Shape Morphing* como identidade tátil central do `ExpressiveButton`, atualmente implementada apenas por troca instantânea via `useState(pressed)`.

**Como testar independentemente:** Renderizar `ExpressiveButton`, disparar `onPressIn` e `onPressOut` e verificar a execução de `Animated.spring` (`damping: 14`, `stiffness: 280`, escala `1 → 0.96`), a transição de `borderRadius` via `Animated.timing` (`motion.duration.short` = `150 ms`) e a preservação de cores e foco.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** um `ExpressiveButton` habilitado em repouso (`scale = 1`, `borderRadius = button.radius`), **Quando** o usuário pressiona o botão (`onPressIn`), **Então** o componente anima a escala para `0.96` com `Animated.spring` (`motion.spring.spatial`: `damping: 14, stiffness: 280`) e transiciona suavemente o `borderRadius` para `button.radiusPressed` (`radius.md` = `16 dp`) em `motion.duration.short` (`150 ms`), sem salto visual entre `9999 dp` e o teto efetivo da pílula (`motion.morphCeiling` = `32 dp`).
2. **Dado** um `ExpressiveButton` no estado pressionado, **Quando** o usuário solta o botão (`onPressOut`), **Então** a escala retorna elasticamente para `1` com `Animated.spring` (`motion.spring.spatial`) e o `borderRadius` retorna suavemente para `button.radius` (`radius.full`).
3. **Dado** um `ExpressiveButton` em qualquer variante (`primary`, `primaryJumbo`, `successJumbo`, `tonalJumbo`, `secondary`, `tonal`, `outlined`, `text`, `icon`) ou tamanho (`default`, `compact`), **Quando** ocorre interação por toque/clique ou teclado, **Então** o componente preserva as cores semânticas de cada variante e o anel duplo de foco exclusivo para teclado (`useKeyboardFocus`).

---

### História de Usuário 2 — Alinhamento elástico consistente nos demais controles interativos (Prioridade: P2)

Como participante das dinâmicas do PG, quero que os demais controles interativos principais (`ExpressiveChip`, `GameCard`, `QuizOption` e `LetterKey`) respondam ao toque com a mesma física de mola e *shape morphing* do `ExpressiveButton`, mantendo coerência visual e tátil em todo o aplicativo.

**Por que esta prioridade:** Garante consistência do sistema de design **PG Play Expressive** em filtros, cards de jogos, alternativas do Quiz e teclas do teclado da Forca, evitando que apenas os botões tenham resposta elástica.

**Como testar independentemente:** Renderizar `ExpressiveChip`, `GameCard`, `QuizOption` e `LetterKey`, acionar `onPressIn` / `onPressOut` nos estados interativos e verificar que cada controle aplica o feedback elástico e respeita seus estados semânticos próprios (`selected`, `correct`, `wrong`, `hit`, `miss`, `highlightLeader`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** um `ExpressiveChip` habilitado, **Quando** pressionado (`onPressIn`), **Então** aplica escala `0.96` via `motion.spring.spatial` e transiciona `chip.radius` → `chip.radiusPressed` em `motion.duration.short`, retornando ao repouso em `onPressOut` sem perder bordas ou cores de `selected`/`tone`.
2. **Dado** um `GameCard` interativo (`onPress` definido e `disabled = false`), **Quando** pressionado (`onPressIn`), **Então** aplica escala sutil (`motion.scale.pressedSubtle` = `0.98`) via `motion.spring.spatial`, transiciona `card.radius` → `card.radiusPressed` (`16 dp`) e atualiza `borderPressed` (quando não é líder em destaque).
3. **Dado** um `QuizOption` em estado interativo (`default` ou `selected`, não desabilitado), **Quando** pressionado, **Então** aplica escala `0.96` e *shape morphing* `quiz.option.radius` → `quiz.option.radiusPressed`; quando em estado de resultado (`correct` ou `wrong`), preserva estritamente os raios semânticos de feedback (`radius.md` e `radius.sm`) e ícones (`check-circle` / `close-circle`).
4. **Dado** um `LetterKey` no estado `available`, **Quando** pressionado, **Então** aplica escala `0.96` e *shape morphing* `key.radius` (`16 dp`) → `key.radiusPressed` (`8 dp`); quando em `hit` ou `miss`, permanece desabilitado preservando `radius.full` (`hit`) e `key.radius` + tachado (`miss`).

---

### História de Usuário 3 — Respeito estrito a Redução de Movimento (`RNF09`) e Acessibilidade WCAG 2.1 (Prioridade: P3)

Como pessoa usuária com sensibilidade a movimento ou leitor de tela/teclado (*TalkBack*, *VoiceOver*, *Switch Access*), quero que todas as animações sejam suprimidas instantaneamente (`0 ms`) quando *"Reduzir movimento"* estiver ativo no sistema e que os rótulos e alvos mínimos permaneçam intactos.

**Por que esta prioridade:** Requisito não funcional obrigatório (`RNF09`, `RNF07`, `RNF08`) e critério de aceite da Issue `#184`.

**Como testar independentemente:** Habilitar `useReduceMotion` (via mock de `AccessibilityInfo.isReduceMotionEnabled` ou prop `reduceMotion={true}`), pressionar os 5 componentes e confirmar que `Animated.spring` e `Animated.timing` não são chamados, com troca instantânea de estado e preservação de `accessibilityRole`, `accessibilityLabel`, `accessibilityState` e `minHeight`/`height`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que *"Reduzir movimento"* está ativo (`useReduceMotion() === true` ou prop `reduceMotion === true`), **Quando** qualquer um dos 5 componentes recebe `onPressIn` ou `onPressOut`, **Então** nenhuma animação `Animated.spring` ou `Animated.timing` é iniciada e todas as mudanças visuais acontecem em `0 ms`.
2. **Dado** qualquer um dos 5 componentes com animação ativa ou reduzida, **Quando** inspecionado por ferramentas de acessibilidade e pelo verificador `check-design-system.mjs`, **Então** todos mantêm alvos mínimos (`48 dp × 48 dp`, `56 dp` em `QuizOption`, `64 dp` em `ExpressiveButton` Jumbo), `accessibilityRole`, `accessibilityLabel` e `accessibilityState`.

---

### Casos de Borda (Edge Cases)

- **Componente desabilitado (`disabled={true}`):** `onPressIn`/`onPressOut` não disparam animação nem alteram escala/forma; se o componente for desabilitado enquanto pressionado, a animação retorna imediatamente para repouso (`scale = 1`, `shapeProgress = 0`).
- **`GameCard` somente leitura (sem `onPress`):** comporta-se como resumo estático (`accessibilityRole="summary"`), sem escala ou *shape morphing* ao tocar.
- **Alternância de tema Claro/Escuro em tempo real:** estilos animados continuam consumindo exclusivamente tokens de `useTheme(themeMode)` sem valores literais em cache desatualizado.
- **Desmontagem durante animação ativa:** animações em andamento são interrompidas com `.stop()` no cleanup do efeito para evitar vazamentos ou avisos em testes.
- **Interpolação de pílula (`radius.full = 9999 dp`):** como o raio visual real de botões e chips em repouso equivale à metade da altura (`24 dp`–`32 dp`), interpolar linearmente de `9999` a `16` causaria 99% do tempo travado em pílula e salto brusco no final; a interpolação usa `motion.morphCeiling` (`32 dp`) no ponto inicial de movimento (`0.01`) para tornar o *shape morphing* contínuo durante os `150 ms`.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais e Não Funcionais (`RF` / `RNF`)

- **`RF-01` (Física de mola no toque):** Os componentes `ExpressiveButton`, `ExpressiveChip`, `GameCard`, `QuizOption` e `LetterKey` devem animar a escala ao pressionar e soltar utilizando `Animated.spring` com os parâmetros de `semantic.motion.spring.spatial` (`damping: 14, stiffness: 280`).
- **`RF-02` (*Shape morphing* suave):** Os 5 componentes devem animar a transição de `borderRadius` entre repouso e estado pressionado durante `semantic.motion.duration.short` (`150 ms`), respeitando raios de estado semântico quando aplicável (`correct`, `wrong`, `hit`, `miss`).
- **`RF-03` (Hook reutilizável de movimento):** Centralizar a lógica de mola, *shape morphing*, reset por `disabled`, cleanup e `useReduceMotion` em um hook compartilhado em `src/view/components/` para evitar duplicação entre os 5 componentes.
- **`RNF-01` (Redução de movimento — `RNF09`):** Respeitar `useReduceMotion()` (e prop opcional `reduceMotion?: boolean`), executando trocas instantâneas (`0 ms`) e sem chamar `Animated.spring`/`Animated.timing` quando ativo.
- **`RNF-02` (Tokens únicos — `RNF10`):** Zero números mágicos ou cores literais fora de `src/view/theme.ts`; adicionar em `src/view/theme.ts` e documentar em `design-system/02-tokens.md` os tokens de escala de toque (`motion.scale.*`), teto de *morphing* (`motion.morphCeiling`) e raios pressionados (`card.radiusPressed`, `quiz.option.radiusPressed`, `key.radiusPressed`).
- **`RNF-03` (Acessibilidade — `RNF07`/`RNF08`):** Preservar alvos mínimos (`>= 48 dp`, `>= 56 dp` em `QuizOption`, `64 dp` Jumbo), foco exclusivo de teclado (`useKeyboardFocus`) e papéis/rótulos acessíveis.

### Entidades de Domínio Envolvidas (`src/model/entities/`)

- *Não aplicável (N/A)* — Escopo estritamente restrito à camada visual (`src/view/`), documentação (`design-system/`) e testes (`tests/`). Nenhuma entidade de domínio é criada ou alterada.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os 5 componentes mantêm alvos de toque `>= 48 dp` (`64 dp` Jumbo), estados visuais `default`, `pressed`, `focused` (`:focus-visible`) e `disabled` intactos e transição `0 ms` com `useReduceMotion` ativo.
- **`CS-02` (Qualidade do Design System)**: `node scripts/check-design-system.mjs` reporta **0 erros** e zero números mágicos/cores literais fora de `src/view/theme.ts`.
- **`CS-03` (Arquitetura MVVM e Suíte de Testes)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações** e todos os testes de tokens e componentes passando.
