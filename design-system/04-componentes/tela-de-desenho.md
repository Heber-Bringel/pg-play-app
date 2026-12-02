# Tela de Desenho (`DrawingCanvas`)

Origem no sistema base: Adaptado dos subsistemas de *Shape Morphing*, barras de ferramentas contextuais e controles de toque amplos do Material 3 Expressive (2025), alinhado às **Issues `#83`, `#123`, `#124` e `#125`** (`UC12` — **Desenho Relâmpago Multiplayer**) e aos tokens em [`02-tokens.md`](../02-tokens.md). Situação: **Atualizado** (`v1.6.0`).

---

## 1. Quando usar

- Na fase ativa de desenho do minigame **Desenho Relâmpago (Sala Multiplayer)** (`UC12`, `RF41`):
  - **Modo Desenhista (`readOnly={false}`):** permite criar traços livres e formas geométricas (*Linha*, *Retângulo*, *Círculo*, *Triângulo* — contorno ou preenchido) em uma folha expandida que ocupa a área do tema após os `5s` iniciais.
  - **Modo Adivinhador (`readOnly={true}`):** exibe em tempo real os traços e formas sincronizados da sala sem a barra de ferramentas de edição e sem opacidade de bloqueio.

## 2. Quando não usar

- Nunca utilizar para coleta de assinatura formal, escrita de texto/números (proibido pela regra de honra `RF42`) ou edição de imagens externas.
- Não usar como área decorativa estática fora de uma arena de desenho interativa.

---

## 3. Anatomia e Arquitetura Visual

O componente `DrawingCanvas` (`src/view/components/drawingCanvas.tsx`) é puramente apresentacional (recebe `elements`, `selectedTool`, `selectedFillMode`, `selectedColor`, `selectedWidth`, `expanded`, `readOnly`, `disabled`, `reduceMotion`, `themeOverlay` opcional e callbacks via `props`) e divide-se em três regiões:

1. **Folha de Papel Responsiva `3:4` (`Svg` + `PanResponder`):**
   - Renderiza os elementos concluídos e o elemento em andamento usando `<Svg viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid meet">`, `<Path>`, `<Line>`, `<Rect>`, `<Ellipse>` e `<Polygon>` de `react-native-svg` combinados ao `PanResponder` nativo do `react-native` (compatível com Expo Go no Android, iOS e Web).
   - Mantém fundo de papel claro fixo (`canvas.paperBg` → `color.canvas-paper` / `#FDF8FF`) tanto no tema Claro quanto no Escuro para que as cores de caneta preservem contraste WCAG AA.
   - Contorno de `border.thin` (`2 dp`) em `canvas.border` (`color.outline`) e cantos arredondados `canvas.radius` (`radius.lg` = `20 dp`).
   - Dimensão inicial responsiva via `useWindowDimensions()`: `maxHeight = min(availableWidth * 4 / 3, 0.7 * windowHeight)` e `alturaInicial = clamp(0.5 * windowHeight, minHeightEfetivo, maxHeight)`, com largura proporcional `3:4` (`altura * 3 / 4`) centralizada horizontalmente. Quando `expanded={true}` (após o tema inicial de `5s` desaparecer), o limite inicial sobe proporcionalmente (`0.6 * windowHeight` limitado a `maxHeight`) sem depender de altura fixa.
   - Todas as coordenadas capturadas no `PanResponder` são convertidas de pixels físicos para o espaço lógico `900 × 1200` (`canvas.logicalWidth × canvas.logicalHeight`) via `scale = min(w / 900, h / 1200)` e offset centralizado, garantindo alinhamento perfeito entre aparelhos com resoluções distintas.
   - Suporta **pré-visualização em tempo real** ao arrastar qualquer forma geométrica (`line`, `rectangle`, `circle`, `triangle`), respeitando o modo `stroke` (contorno) ou `fill` (preenchido com borda).
   - Quando não há nenhum elemento (`elements.length === 0` e sem gesto ativo), exibe marca-d'água centralizada em `color.canvas-ink` / `font.body` com ícone `gesture-swipe` orientando: *"Arraste o dedo para desenhar · Sem letras nem números"* (ou *"Aguardando o desenhista começar..."* no modo `readOnly`).
   - Emite `onDrawingStart` e `onDrawingEnd` para bloquear a rolagem vertical da tela durante o gesto (`onPanResponderTerminationRequest: () => false`).

2. **Alça Inferior de Redimensionamento Acessível (`PanResponder` + `adjustable`):**
   - Posicionada imediatamente abaixo da folha (disponível para Desenhista e Adivinhador em modo `readOnly`; inativa apenas quando `disabled={true}`).
   - Alvo de toque mínimo `canvas.resizeHandle.minHeight` (`48 dp`), barra indicadora (`barWidth`, `barHeight`, `barRadius`) + ícone `drag-horizontal` para independência de cor.
   - Permite arrastar verticalmente para ajustar a altura entre `[minHeightEfetivo, maxHeight]` preservando a proporção `3:4`, emitindo `onResizeStart` e `onResizeEnd` para travar o `ScrollView` da tela pai sem interferir nos traços.
   - Suporta leitor de tela com `accessibilityRole="adjustable"`, `accessibilityValue`, `accessibilityLabel` e `accessibilityActions` (`increment` e `decrement` com passo `canvas.resizeHandle.step` = `space.lg * 2`).

2. **Overlay Temporário do Tema (Opcional, dentro da região do Canvas — `RF42`):**
   - Durante os `5 segundos` iniciais do turno (ou por `3 segundos` ao tocar em *"Espiar palavra"*), a palavra secreta aparece em destaque sobre a parte superior da área do canvas (`card.bg`, `card.border`, `font.display`, `banner.warning.*`).
   - Ao expirar o temporizador (`5s` / `3s`), o overlay desaparece automaticamente e o canvas ocupa 100% da área disponível sem saltos de navegação nem perda dos traços já desenhados.

3. **Barra de Ferramentas Expressiva (exibida apenas quando `readOnly={false}`):**
   - **Seletor de Ferramenta / Forma (`freehand`, `eraser`, `line`, `rectangle`, `circle`, `triangle`):** 6 botões com ícones `draw`, `eraser`, `vector-line`, `rectangle-outline`, `circle-outline` e `triangle-outline`, alvo `canvas.tool.size` (`48 dp × 48 dp`), *shape morphing* (`radius.full` → `radius.md`) e `accessibilityState={{ selected }}`. A borracha renderiza traços suavizados na cor da lousa (`canvas.paperBg`).
   - **Alternador de Preenchimento (`stroke` | `fill`):** 2 botões (*Contorno* `shape-outline` e *Preenchido* `shape`, `48 dp × 48 dp`), ativo para `rectangle`, `circle` e `triangle` (e automaticamente desabilitado quando a ferramenta ativa é `freehand`, `eraser` ou `line`).
   - **Seletor de 10 Cores de Caneta (`ink`, `white`, `coral`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `brown`):** amostras `48 dp × 48 dp` com borda visível (`canvas.tool.border.default`), ícone `check` em `canvas.pen.onPen` (ou `canvas.pen.onPenLight` sobre `white` e `yellow`) e espaçamento `space.sm` (`8 dp`).
   - **Seletor de 4 Espessuras (`thin` = `4 dp`, `medium` = `8 dp`, `thick` = `12 dp`, `xthick` = `16 dp`):** controles `48 dp × 48 dp` com indicador circular proporcional de diâmetro crescente estilo *Gartic*.
   - **Ações Rápidas (`Desfazer`, `Refazer` e `Limpar`):** `ExpressiveButton` (`tonal` / `outlined`) com ícones `undo-variant`, `redo-variant` e `trash-can-outline`; `Desfazer`/`Limpar` desabilitam quando `elements.length === 0` e `Refazer` desabilita quando `canRedo === false`.
   - **Suavização de traços livres e borracha:** o `<Path>` utiliza curvas de Bézier quadráticas passando pelos pontos médios, e o gesto livre decima pontos redundantes antes de sincronizar.

---

## 4. Tokens Aplicados (`component.canvas`)

| Token | Aponta para | Valor Resolvido | Uso |
| :--- | :--- | :--- | :--- |
| `canvas.paperBg` | `color.canvas-paper` | `#FDF8FF` (Claro/Escuro) | Fundo fixo de papel da folha de desenho |
| `canvas.border` | `color.outline` | `#79747E` / `#938F99` | Contorno da folha (`border.thin` = `2 dp`, ≥ 4,35:1) |
| `canvas.radius` | `radius.lg` | `20 dp` | Cantos arredondados da área de desenho |
| `canvas.minHeight` | `space.3xl * 5` | `320 dp` | Piso mínimo padrão da folha no cálculo responsivo `3:4` |
| `canvas.logicalWidth` | `900` | `900` | Largura do espaço lógico do `<Svg viewBox="0 0 900 1200">` |
| `canvas.logicalHeight` | `1200` | `1200` | Altura do espaço lógico do `<Svg viewBox="0 0 900 1200">` |
| `canvas.resizeHandle.minHeight` | `space.2xl` | `48 dp` | Altura mínima de toque da alça inferior de redimensionamento |
| `canvas.resizeHandle.barWidth` | `space.2xl` | `48 dp` | Largura da barra indicadora da alça |
| `canvas.resizeHandle.barHeight` | `space.xs` | `4 dp` | Espessura da barra indicadora da alça |
| `canvas.resizeHandle.barRadius` | `radius.full` | `9999 dp` | Raio da barra indicadora da alça |
| `canvas.resizeHandle.barColor` | `color.outline` | `#79747E` / `#938F99` | Cor da barra indicadora em repouso |
| `canvas.resizeHandle.barActiveColor` | `color.action` | `#5B21B6` / `#D8B4FE` | Cor da barra indicadora durante arraste |
| `canvas.resizeHandle.bg` | `color.surface-variant` | `#F3EDF7` / `#2B2930` | Fundo da alça em repouso |
| `canvas.resizeHandle.bgActive` | `color.action-container` | `#EDE9FE` / `#3B0764` | Fundo da alça durante arraste |
| `canvas.resizeHandle.border` | `color.outline` | `#79747E` / `#938F99` | Borda da alça em repouso |
| `canvas.resizeHandle.borderActive` | `color.action` | `#5B21B6` / `#D8B4FE` | Borda da alça durante arraste |
| `canvas.resizeHandle.step` | `space.lg * 2` | `48 dp` | Passo das ações acessíveis `increment` / `decrement` |
| `canvas.pen.ink` | `color.canvas-ink` | `#1D1B20` (16,42:1) | Caneta/forma Grafite (padrão inicial) |
| `canvas.pen.white` | `color.canvas-white` | `#FFFFFF` | Caneta/forma Branca (seletor com borda `outline`) |
| `canvas.pen.purple` | `color.canvas-purple` | `#5B21B6` (8,84:1) | Caneta/forma Roxo Expressivo |
| `canvas.pen.coral` | `color.canvas-coral` | `#C2410C` (4,90:1) | Caneta/forma Coral / Vermelho |
| `canvas.pen.orange` | `color.canvas-orange` | `#EA580C` | Caneta/forma Laranja |
| `canvas.pen.yellow` | `color.canvas-yellow` | `#FACC15` | Caneta/forma Amarela (seletor com borda `outline`) |
| `canvas.pen.green` | `color.canvas-green` | `#15803D` (4,88:1) | Caneta/forma Verde Folha |
| `canvas.pen.blue` | `color.canvas-blue` | `#1D4ED8` | Caneta/forma Azul |
| `canvas.pen.pink` | `color.canvas-pink` | `#DB2777` | Caneta/forma Rosa |
| `canvas.pen.brown` | `color.canvas-brown` | `#92400E` | Caneta/forma Marrom |
| `canvas.pen.onPen` | `color.canvas-paper` | `#FDF8FF` | Ícone `check` contrastante sobre cores escuras/saturadas |
| `canvas.pen.onPenLight` | `color.canvas-ink` | `#1D1B20` | Ícone `check` contrastante sobre `white` e `yellow` |
| `canvas.stroke.thin` | `space.xs` | `4 dp` | Traço/contorno fino para detalhes |
| `canvas.stroke.medium` | `space.sm` | `8 dp` | Traço/contorno médio |
| `canvas.stroke.thick` | `space.xs * 3` | `12 dp` | Traço/contorno grosso |
| `canvas.stroke.xthick` | `space.md` | `16 dp` | Traço/contorno extra-grosso para preenchimento rápido |
| `canvas.tool.size` | `space.2xl` | `48 dp` | Largura e altura mínimas dos seletores (ferramenta, forma, preenchimento, cor e espessura) |
| `canvas.tool.radius` | `radius.full` | `9999 dp` | Forma circular em repouso |
| `canvas.tool.radiusSelected` | `radius.md` | `16 dp` | *Shape Morphing* quando a ferramenta/forma/cor/espessura está ativa |
| `canvas.tool.border.default` | `color.outline` | `#79747E` / `#938F99` | Borda da ferramenta em repouso |
| `canvas.tool.border.selected` | `color.action` | `#5B21B6` / `#D8B4FE` | Borda de destaque da ferramenta selecionada |
| `canvas.tool.border.focus` | `color.focus` | `#1D1B20` / `#E6E0E9` | Anel externo de foco via teclado (`:focus-visible`) |

---

## 5. Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| :--- | :--- | :--- | :--- |
| **Vazio (Inicial)** | `canvas.paperBg`, `canvas.border`, instrução central sutil | Aguarda primeiro toque na folha; `Desfazer` e `Limpar` desabilitados | Folha com `accessibilityLabel` informando modo em branco |
| **Desenhando (Pincel ou Forma)** | Pré-visualização em tempo real (`Path`, `Line`, `Rect`, `Ellipse` ou `Polygon`) respeitando `fillMode` (`stroke`/`fill`) | Captura gesto no `PanResponder` e emite `onElementComplete` ao soltar o dedo | `Desfazer` e `Limpar` habilitam após o 1º elemento |
| **Expandido (`expanded`)** | Altura responsiva ampliada (`0.6 * windowHeight` dentro de `[minHeightEfetivo, maxHeight]`, proporção `3:4`) sem bloco fixo de tema acima | Ativado automaticamente quando o tema de `5s` desaparece | Anúncio discreto via `accessibilityLiveRegion="polite"` |
| **Redimensionando (`isResizing`)** | Alça em `canvas.resizeHandle.bgActive`, borda `borderActive` e barra `barActiveColor` | Arraste vertical via `PanResponder` ou `accessibilityActions` (`increment`/`decrement`) mantendo proporção `3:4` | `accessibilityRole="adjustable"`, `accessibilityValue={{ min, max, now }}` |
| **Somente Leitura (`readOnly`)** | Folha limpa em 100% de opacidade sem barra de ferramentas | Usado pelos adivinhadores da sala multiplayer para acompanhar o desenho ao vivo | `accessibilityLabel` descreve a quantidade de elementos desenhados |
| **Ferramenta Selecionada** | *Shape Morphing* (`radius.full` → `radius.md`), borda `canvas.tool.border.selected` + fundo `color.actionContainer` (ou `check` em `canvas.pen.onPen` nas cores) | Altera apenas novos elementos (preserva elementos anteriores) | `accessibilityRole="button"`, `accessibilityState={{ selected: true }}` |
| **Foco (`:focus-visible`)** | Anel duplo externo (`border.focus` em `canvas.tool.border.focus` com offset `color.focus-offset`) | Visível apenas na navegação por teclado/switch (`useKeyboardFocus`) | Preserva contraste e visibilidade |
| **Bloqueado (`disabled`)** | Folha ignora gestos (`opacity: 0.7`); ferramentas em `color.disabled-bg` e `color.disabled-text` | Ativado ao encerrar o turno (`00:00`) ou durante modal de saída | `accessibilityState={{ disabled: true }}` |

---

## 6. Acessibilidade (`WCAG 2.1 AA` / `RNF05`–`RNF09`)

- **Alvos de toque (`RNF07`):** Todos os seletores (pincel, borracha, 4 formas, contorno/preenchido, 10 cores, 4 espessuras, *Desfazer*, *Refazer* e *Limpar*) possuem no mínimo `48 dp × 48 dp` (`canvas.tool.size`) e espaçamento mínimo de `8 dp` (`space.sm`).
- **Independência de cor (`RNF06` / WCAG 1.4.1):** Seleções combinam **mudança de forma** (`9999 dp` → `16 dp`), **borda ativa** (`canvas.tool.border.selected`), **ícone** (`check` em `onPen` ou `onPenLight` nas cores; ícones distintos por ferramenta, forma e preenchimento; bolinhas de tamanho crescente nas espessuras) e **rótulo textual** (`"Pincel livre"`, `"Borracha"`, `"Forma Linha"`, `"Forma Retângulo"`, `"Forma Círculo"`, `"Forma Triângulo"`, `"Estilo Contorno"`, `"Estilo Preenchido"`, `"Cor Grafite"`, etc.).
- **Contraste não textual (`RNF05` / WCAG 1.4.11):** Cores claras no seletor (`white`, `yellow`) usam borda obrigatória (`canvas.tool.border.default`) e ícone de confirmação `canvas.pen.onPenLight` (`#1D1B20`). Todas as demais cores usam `canvas.pen.onPen` (`#FDF8FF`).
- **Redução de movimento (`RNF09`):** Quando `reduceMotion === true`, transições de forma e desaparecimento do overlay de tema ocorrem sem animação elástica.

---

## 7. Feed Dedicado de Palpites (`DesenhoGuessFeed` — Issue `#125`, `v1.6.0`)

O componente apresentacional `DesenhoGuessFeed` (`src/view/components/desenhoGuessFeed.tsx`) substitui a listagem truncada na parte inferior da tela de desenho durante a fase `drawing`:

- **Container com altura controlada:** usa `FlatList` com `maxHeight: guessFeed.maxHeight` (`192 dp`), `nestedScrollEnabled={true}`, fundo `guessFeed.bg`, contorno `guessFeed.border`, raio `guessFeed.radius` (`20 dp`) e `padding: guessFeed.padding` (`8 dp`).
- **Auto-scroll acessível:** ao chegar um novo palpite, chama `scrollToEnd({ animated: !reduceMotion })`, respeitando `RNF09` (`reduceMotion === true` salta imediatamente sem animação).
- **Estado vazio:** quando `guesses.length === 0`, exibe *"Nenhum palpite ainda. Seja o primeiro!"* sem ocupar espaço excessivo.
- **Alinhamento por autoria:** palpites do jogador local (`guess.playerId === currentPlayerId`) alinham-se à direita com destaque `guessFeed.bubble.own*`; palpites dos colegas alinham-se à esquerda com o apelido do autor (`guessFeed.bubble.common*`).
- **Variantes acessíveis (cor + ícone + texto, `RNF06` e `RNF11`):**
  - **`comum`:** exibe o texto do palpite (quebrando linha dentro de `maxWidth: '85%'`).
  - **`acerto` (`isCorrect === true`):** aplica `guessFeed.bubble.success*`, ícone `check-circle` e texto `"{apelido} acertou! (+{pts} pts)"`, nunca exibindo a palavra secreta (`RNF11`).
  - **`quase` (`isClose === true`, preparado para Issue `#126`):** aplica `guessFeed.bubble.warning*`, ícone `fire` e texto indicativo de proximidade sem revelar o palpite próximo.
- **Leitor de tela:** o último item visível recebe `accessibilityLiveRegion="polite"`, e todos os textos mantêm `allowFontScaling`.
- **Integração com teclado:** na `DesenhoScreen`, para adivinhadores o feed fica logo acima do formulário de palpite dentro de `KeyboardAvoidingView` (com `keyboardShouldPersistTaps="handled"`); para o desenhista, aparece compacto abaixo do `DrawingCanvas` sem campo de envio.
