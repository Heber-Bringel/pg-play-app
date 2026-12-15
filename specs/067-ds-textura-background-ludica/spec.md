# 📋 Especificação de Funcionalidade (`spec.md`): Textura Lúdica e Sutil no Background das Telas

- **Branch da Feature:** `feat/067-ds-textura-background-ludica`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `RNF04`, `RNF06`, `RNF08`, `RNF10` e Princípio 1 de `design-system/01-principios.md` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `design-system/02-tokens.md`
- **Issue vinculada:** `#186`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Textura lúdica e sutil em todas as telas do app (Prioridade: P1)

Como participante de um Pequeno Grupo usando o **PG PLAY**, quero que todas as telas do aplicativo exibam uma textura de fundo lúdica e sutil em estilo *line-art* repetitivo (referência papel de parede do WhatsApp, **Opção 2** validada no Figma), com ícones temáticos dos minigames do app e sem opção de desativar, reforçando a identidade divertida de jogos em grupo sem distrair da leitura principal.

**Por que esta prioridade:** Entrega identidade visual consistente do **PG Play Expressive** (Princípio 1) em 100% da jornada do usuário, sem lacunas entre telas de hub, configuração e arenas.

**Como testar independentemente:** Renderizar o componente `PlayfulBackground` e as telas principais (incluindo `FadeThroughView` nos estados `ready` e `!ready`, além dos retornos de erro e da tela `Cidade Dorme`) e confirmar a presença da camada de fundo atrás do conteúdo em todas as 13 telas.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário acessa qualquer uma das 13 telas do **PG PLAY** (`welcome`, `index`, `teams`, `scoreboard`, `mimica`, `quiz`, `forca`, `cidade-dorme`, `adedonha`, `quem-sou-eu`, `versiculo`, `termometro`, `desenho`), **Quando** a tela é exibida (inclusive durante carregamento, estado vazio ou erro), **Então** a textura `PlayfulBackground` aparece sutilmente atrás do conteúdo principal.
2. **Dado** o requisito de uniformidade visual definido pelo usuário, **Quando** qualquer tela renderiza o wrapper compartilhado (`FadeThroughView`) ou o fundo raiz, **Então** a textura é aplicada incondicionalmente, sem propriedade ou opção de desativar.

---

### História de Usuário 2 — Adaptação automática a Tema Claro, Tema Escuro e transição Dia/Noite (Prioridade: P2)

Como jogador utilizando o app em salas claras ou à noite (ou durante a alternância automática Dia/Noite do *Cidade Dorme*), quero que as formas de fundo se adaptem automaticamente ao tema ativo via tokens de `src/view/theme.ts`, preservando integralmente o contraste WCAG 2.1 AA de textos e contornos.

**Por que esta prioridade:** Garante leitura rápida à distância (`RNF04`) e conformidade WCAG 2.1 AA (`RNF06`) em ambos os temas sem cores literais.

**Como testar independentemente:** Renderizar `PlayfulBackground` com `themeMode="light"` e `themeMode="dark"` e verificar que as cores e opacidades são lidas exclusivamente de `component.backgroundPattern.*`, mantendo contraste composto `>= 4,5:1` para textos (`onSurface`, `onSurfaceMuted`) e `>= 3,0:1` para bordas (`outline`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o tema ativo é Claro ou Escuro (via `ThemeProvider` ou `themeMode`), **Quando** `PlayfulBackground` é renderizado, **Então** consome exclusivamente `activeTokens.component.backgroundPattern` sem valores literais de cor ou números mágicos fora de `src/view/theme.ts`.
2. **Dado** a composição das formas semitransparentes sobre `color.surface` em Claro e Escuro, **Quando** calculado o contraste resultante entre `onSurface`/`onSurfaceMuted`/`outline` e o fundo composto, **Então** todas as razões permanecem acima dos mínimos WCAG 2.1 AA (`>= 4,5:1` para texto e `>= 3,0:1` para componentes).

---

### História de Usuário 3 — Decorativo puro, acessível e sem interferir em toque, scroll ou safe area (Prioridade: P3)

Como pessoa usuária de leitor de tela (*TalkBack* / *VoiceOver*) ou interagindo com listas roláveis e botões próximos às bordas, quero que a textura de fundo seja totalmente ignorada pela acessibilidade e nunca intercepte toques, rolagem ou áreas seguras.

**Por que esta prioridade:** Requisito obrigatório de acessibilidade (`RNF08`) e ergonomia de grupo (`RNF07`).

**Como testar independentemente:** Inspecionar as props do `<Svg>` em `PlayfulBackground` e confirmar `pointerEvents="none"`, `accessible={false}`, `accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"` e posicionamento absoluto em tela inteira.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** um `PlayfulBackground` montado atrás de conteúdo interativo, **Quando** o usuário toca, rola um `ScrollView` ou navega com leitor de tela, **Então** o componente não recebe foco de acessibilidade, não é anunciado e não bloqueia eventos de toque.

---

### Casos de Borda (Edge Cases)

- **Containers internos com `backgroundColor: color.surface`:** se um `ScrollView`, `KeyboardAvoidingView` ou `View` dentro de `FadeThroughView` definir fundo sólido `color.surface`, ele cobriria a textura; esses fundos redundantes devem ser transparentes/removidos para manter a textura visível em todas as telas.
- **Telas com retorno antecipado de erro fora do `FadeThroughView`:** `index.tsx` e `scoreboard.tsx` possuem retorno antecipado quando `state.error` é verdadeiro e devem incluir `PlayfulBackground` diretamente para que nenhum estado de erro fique sem textura.
- **Transição animada Dia/Noite em `cidade-dorme.tsx`:** o `Animated.View` raiz da sala (`CidadeDormeRoomContent`) interpola `animatedSurfaceColor` e envolve o conteúdo acima do `FadeThroughView`; incluir `PlayfulBackground` como primeiro filho dentro desse `Animated.View` garante a textura acompanhando o tema claro/escuro durante toda a partida sem quebrar o índice dos `<View>` inspecionados nos testes existentes.
- **Flash visual de feedback em `quem-sou-eu.tsx`:** os estados temporários de acerto (`rootHitFlash`) e pulo (`rootPassFlash`) devem continuar funcionando normalmente sobre o fundo.
- **Telas com teclado aberto (`KeyboardAvoidingView`) e Safe Area:** como a textura usa `StyleSheet.absoluteFill`, o ajuste de teclado e o espaçamento seguro do conteúdo permanecem inalterados.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais e Não Funcionais (`RF` / `RNF`)

- **`RF-01` (Tokens do background lúdico):** Definir `component.backgroundPattern` (e export nomeado `backgroundPattern`) em `src/view/theme.ts`, com `strokeColor` (`semantic.color.onSurface`), `opacity` (`0.055` claro / `0.065` escuro), `strokeWidth` (`1.25`), `tileSize` (`200`) e `baseTileSize` (`260`).
- **`RF-02` (Componente `PlayfulBackground`):** Criar `src/view/components/playfulBackground.tsx` usando `react-native-svg` (`Svg`, `G`, `Path`, `Rect`, `Circle`), posicionamento absoluto (`position: 'absolute'`, `top/right/bottom/left: 0`), repetição em deslocamento de tijolo com 18 doodles temáticos do PG PLAY + micro-preenchedores (Opção 2 aprovada na página `16 · Issue #186` do Figma) e sem opção/prop de desativação.
- **`RF-03` (Cobertura em todas as 13 telas):** Integrar `PlayfulBackground` de forma padronizada no `FadeThroughView` (estados `ready` e `!ready`) e nos pontos raiz fora dele (`index.tsx` em erro, `scoreboard.tsx` em erro e `CidadeDormeRoomContent` em `cidade-dorme.tsx`), garantindo visibilidade sem fundos sólidos internos bloqueando a textura.
- **`RNF-01` (Decorativo e acessível — `RNF08`):** Garantir `pointerEvents="none"`, `accessible={false}`, `accessibilityElementsHidden` e `importantForAccessibility="no-hide-descendants"` no elemento raiz SVG.
- **`RNF-02` (Contraste WCAG 2.1 AA — `RNF04`/`RNF06`):** Garantir contraste composto `>= 4,5:1` para textos (`onSurface`, `onSurfaceMuted`) e `>= 3,0:1` para contornos (`outline`) sobre todas as camadas semitransparentes do fundo nos modos Claro e Escuro.
- **`RNF-03` (Zero valores literais fora de `theme.ts` — `RNF10`):** Nenhuma cor hexadecimal/rgb ou número mágico fora de `src/view/theme.ts`, mantendo **0 erros** no `check-design-system.mjs`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)

- *Não aplicável (N/A)* — Escopo restrito à camada visual (`src/view/`), documentação (`design-system/`) e testes (`tests/`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Cobertura total e sem desativação):** Todas as 13 telas em `src/view/` exibem `PlayfulBackground` em todos os estados, sem prop ou opção para desligar a textura.
- **`CS-02` (Contraste WCAG e Acessibilidade):** Contraste composto validado por teste unitário (`>= 4,5:1` textos e `>= 3,0:1` contornos em Claro e Escuro) e textura 100% ignorada por leitores de tela e eventos de toque.
- **`CS-03` (Conformidade com Design System e Arquitetura):** `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) passa com **0 violações**.
