# Fundo Lúdico (`PlayfulBackground`)

Origem no sistema base: Material 3 Expressive + padrão vetorial *line-art* repetitivo inspirado no papel de parede do WhatsApp, adaptado aos jogos presenciais do **PG PLAY**. Situação: **Adaptado** (`#186`, **Opção 2** aprovada na página `16 · Issue #186` do [Figma](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=182-1978)).

## Quando usar

- Aplicado **globalmente e de forma automática em todas as telas do aplicativo** (via `FadeThroughView`, retornos antecipados de erro e container Dia/Noite do *Cidade Dorme*).
- **Sem opção de desativar:** faz parte permanente da identidade visual de superfície (`color.surface`) do **PG Play Expressive**.

## Quando não usar

- Dentro de cards (`GameCard`, `QuizQuestionCard`), modais (`ConfirmModal`, `SafeModalContainer`) ou barras de navegação (`ShortNavigationBar`), que permanecem sobre superfícies limpas (`surfaceContainer` / `surfaceVariant`).

## Anatomia e Composição (Opção 2 — Doodles Denso)

1. **Superfície base:** `semantic.color.surface` (`#FDF8FF` no claro e `#141218` no escuro), acompanhando automaticamente o `ThemeProvider` (inclusive na transição Dia/Noite do *Cidade Dorme*).
2. **Tile repetitivo com deslocamento em tijolo (*brick offset*):** módulo de `200×200 dp` (`backgroundPattern.tileSize`, escalado de `baseTileSize = 260`) deslocado horizontalmente em `-50%` nas linhas ímpares para eliminar aparência de grade rígida em qualquer tela (celular, tablet e Web).
3. **18 doodles line-art do PG PLAY + micro-preenchedores:**
   - **Minigames e dinâmicas:** grade de palavras cruzadas (Forca/Adedonha), cronômetro, raio, lâmpada de ideia, ponto de interrogação `?`, máscara de teatro (Mímica), lápis (Desenho), lua crescente e lupa (Cidade Dorme), livro aberto (Complete o Versículo), coração (Termômetro), troféu e coroa (Placar), balão de fala sorridente (PG).
   - **Jogos clássicos em grupo:** dado D6, cartas, ampulheta e gamepad.
   - **Micro-preenchedores:** estrelinhas de 4 pontas, `+`, `×`, losangos e pontinhos distribuídos nos espaços livres.

## Tokens Utilizados

| Token (`component.backgroundPattern`) | Claro | Escuro | Finalidade |
| :--- | :--- | :--- | :--- |
| `strokeColor` | `color.on-surface` (`#1D1B20`) | `color.on-surface` (`#E6E0E9`) | Cor única de traço *line-art* e pontinhos |
| `opacity` | `0.055` (`5,5%`) | `0.065` (`6,5%`) | Opacidade sutil preservando leitura à distância (`RNF04`) |
| `strokeWidth` | `1.25 dp` | `1.25 dp` | Espessura delicada e uniforme dos contornos |
| `tileSize` | `200 dp` | `200 dp` | Tamanho do bloco repetido em *brick offset* |
| `baseTileSize` | `260 dp` | `260 dp` | Espaço lógico base onde os 18 doodles são desenhados |
| `patternSize` | `400 dp` | `400 dp` | Módulo *seamless* `2×2` repetido como textura única (`<Image resizeMode="repeat">` no nativo e CSS `backgroundImage` na Web) |

## Performance e Acessibilidade (WCAG 2.1 AA)

- **1 único nó de renderização:** no iOS/Android (Expo Go) utiliza `<Image resizeMode="repeat" fadeDuration={0} />` com assets PNG transparentes `@1x`/`@2x`/`@3x` (`assets/images/playful-doodle-tile*.png`) coloridos via `tintColor`; na Web utiliza 1 `<View>` com `backgroundImage` SVG *data URI* e `backgroundRepeat: 'repeat'` — garantindo troca instantânea de abas e temas.
- **Puramente decorativo:** no nativo declara `pointerEvents="none"`, `accessible={false}`, `accessibilityElementsHidden={true}` e `importantForAccessibility="no-hide-descendants"`; na Web declara `pointerEvents="none"` e `aria-hidden={true}` para nunca interceptar toques, rolagem ou leitores de tela (*TalkBack*/*VoiceOver*).
- **Contraste preservado:** a composição por transparência (*alpha blending*) do traço sobre `color.surface` mantém `>= 4,5:1` para `onSurface` e `onSurfaceMuted` e `>= 3,0:1` para `outline` em ambos os modos (Claro e Escuro).
