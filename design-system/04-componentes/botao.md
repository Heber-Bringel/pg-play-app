# Botão (ExpressiveButton)

Origem no sistema base: Material 3 Expressive, Filled / Tonal / Outlined / Text / Icon Button com *Shape Morphing*. Situação: **Adaptado**. Motivo da adaptação: inclusão de transformação elástica de forma (`9999 dp` para `16 dp` ao pressionar), variante **Jumbo (`64 dp`)** para toques rápidos em grupo e variantes **`text`** e **`icon`** (`v1.1.0`) para ações discretas e controles compactos de `48 dp × 48 dp`.

## Quando usar

- **`primary` / `primaryJumbo`:** ação principal única da tela (ex.: *"Começar Rodada!"*, *"Próximo"*).
- **`successJumbo`:** confirmação de acerto na Arena de Mímica.
- **`secondary`:** ação alternativa de jogo (ex.: *"Pular Palavra"*).
- **`tonal`:** ação complementar na mesma tela (ex.: *"Adicionar Equipe"*, *"Revelar Palavra"*).
- **`outlined`:** ação de saída ou cancelamento secundário (ex.: *"Sair"*, *"Zerar Placar"*).
- **`text` (`v1.1.0`):** ação discreta sem preenchimento nem borda (ex.: *"Encerrar roda"* na #51), evitando competição visual com o botão principal.
- **`icon` (`v1.1.0`):** ação compacta somente com ícone (`48 dp × 48 dp` mínimo), como *"Pausar"* (#51) ou *"Remover equipe/jogador/coluna"*, sempre acompanhada de `accessibilityLabel`.

## Quando não usar

- Para filtros ou seletores de opção múltipla (use [Chip](chip.md) ou [Item Selecionável](item-selecionavel.md)).
- Para exibir metadados não interativos (use [Tag](tag.md)).
- Para alternativas do Quiz (use [Alternativa de Quiz](alternativa-quiz.md)) ou teclado da Forca (use [Teclado da Forca](teclado-forca.md)).

## Anatomia

1. **Container interativo:** altura mínima `button.minHeight` (`48 dp`), `button.jumbo.height` (`64 dp`) nas variantes Jumbo, `button.iconSize` (`48 dp × 48 dp`) na variante `icon` ou `button.compact.minHeight` (`40 dp` + `hitSlop` `4 dp` = `48 dp` de alvo acessível) quando `size="compact"` (uso exclusivo em barras superiores compactas como a `TopBar`). Raio `button.radius` (`9999 dp`) em repouso transformando para `button.radiusPressed` (`16 dp`) no toque.
2. **Ícone (`icon.md` = `24 dp`, ou `icon.sm` = `16 dp` em `size="compact"`):** opcional à esquerda nas variantes com rótulo; obrigatório na variante `icon`.
3. **Rótulo (`font.label` = `16 dp`, ou `font.tag` = `14 dp` em `size="compact"`, `PlusJakartaSans_700Bold`):** exibido em todas as variantes exceto `icon`, com `numberOfLines={1}` quando `size="compact"`.

## Variantes

| Variante | Uso | Tokens |
| --- | --- | --- |
| `primary` | Ação principal em formulários e modais | `button.bg`, `button.label`, `button.minHeight`, `button.radius` |
| `primaryJumbo` | Ação principal em dinâmicas rápidas | `button.bg`, `button.label`, `button.jumbo.height`, `button.radius`, `space.xl` |
| `successJumbo` | Confirmar acerto na Mímica | `color.success`, `color.on-success`, `button.jumbo.height`, `button.radius` |
| `secondary` | Ação alternativa de jogo | `color.secondary`, `color.on-secondary`, `button.minHeight`, `button.radius` |
| `tonal` | Ação complementar | `color.action-container`, `color.on-action-container`, `button.minHeight`, `button.radius` |
| `outlined` | Ação de saída ou secundária neutra | `color.surface-container`, `button.border.outlined`, `color.on-surface` |
| `text` | Ação discreta de baixa ênfase (#51) | `color.transparent` (fundo), `color.action` (texto), `button.minHeight` |
| `icon` | Ação compacta somente com ícone (#51 / lixeira) | `button.iconSize` (`48 dp × 48 dp`), `radius.full`, `tone?: 'default' \| 'danger'` |

## Estados

| Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| Padrão | Fundo/texto da variante, raio `button.radius` (`9999 dp`) | Aguarda interação | `accessibilityRole="button"`, `accessibilityLabel` |
| Pressionado | Fundo `button.bgPressed` (ou `surfaceVariant` / `errorContainer`), escala `0.96` (`motion.scale.pressed`), raio `button.radiusPressed` (`16 dp`) | Física de mola `Animated.spring` (`motion.spring.spatial`: `damping: 14, stiffness: 280`) e *shape morphing* contínuo em `motion.duration.short` (`150 ms`) | Feedback tátil; instantâneo (`0 ms`) com *"Reduzir movimento"* (`RNF09`) |
| Foco (`:focus-visible`) | **Anel duplo externo** de `3 dp` (`border.focus`) em `button.border.focus` (`color.focus` = `onSurface`) com `outlineOffset` sobre `surface` | Visível **apenas** por teclado/switch (`useKeyboardFocus`); nunca no clique/toque | Contraste `16,30:1` (claro) e `14,35:1` (escuro) |
| Desabilitado | Fundo `button.bgDisabled`, texto `button.labelDisabled` (≥ 4,53:1 no escuro), `elevation.none` | Ignora eventos (`disabled={true}`) | `accessibilityState={{ disabled: true }}` |
| Carregando (`loading`, #185) | Cores de Desabilitado; o ícone vira o `ExpressiveLoadingIndicator` (mesmo tamanho: `icon.md` ou `icon.sm` no compacto), na cor do rótulo, com rótulo de espera (*"Entrando..."*, *"Girando roleta..."*) | Bloqueia o toque; a forma gira continuamente (4 × `motion.duration.medium` por volta) e alterna quadrado arredondado ↔ círculo e escala `1 ↔ 0,8` com `motion.spring.spatial`. Nas entradas de sala só aparece após `300 ms` | `accessibilityState={{ disabled: true, busy: true }}`; indicador com `accessibilityRole="progressbar"`; forma parada com *"Reduzir movimento"* (`RNF09`) |

## Acessibilidade

- **Alvo mínimo:** `48 dp × 48 dp` em todas as variantes (inclusive `text` e `icon`), e `64 dp` de altura nas Jumbo. Em `size="compact"` (ex.: `← Sair` na `TopBar`), a altura visual de `40 dp` é expandida com `hitSlop` de `4 dp` (`button.compact.hitSlop`), preservando o alvo efetivo mínimo de `48 dp`.
- **Foco sem erro falso:** clicar ou tocar não aciona borda nem altera a cor do contorno.
- **Variante `icon`:** `accessibilityLabel` obrigatório (ou derivado de `label`) descrevendo exatamente a ação (ex.: `"Remover equipe Tribo de Judá"`).
- **Redução de movimento (`RNF09`):** integra `useReduceMotion` (e prop opcional `reduceMotion`); quando ativo, suprime `Animated.spring` e `Animated.timing` e aplica as trocas de estado instantaneamente (`0 ms`).

## Faça e evite

- **Faça:** mantenha apenas 1 botão `primary`/`primaryJumbo` por tela e use `text` ou `icon` para ações auxiliares discretas.
- **Evite:** empilhar 3 ou 4 botões preenchidos de largura total na mesma tela ou criar `<Pressable>` manuais para ícones de remoção/pausa.
