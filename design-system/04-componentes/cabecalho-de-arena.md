# Cabeçalho de Arena (`ArenaTopBar`)

> Versão: 1.5.0 · Origem: **Novo** (PG Play Expressive — Padrão 5)

## 1. Quando usar

- No topo de todas as arenas de minigames (`1 Celular` e `Multi-Celular`) e na entrada de salas multiplayer (`MultiplayerEntrySection`), garantindo navegação de saída consistente e título/metadados sem sobreposição.
- Como primeiro item do `ScrollView` nas arenas roláveis, ou fixo no topo em palcos sem rolagem (`Quem Sou Eu?` em turno ativo/paisagem).

## 2. Quando não usar

- Nas telas globais com barra de navegação inferior (`/`, `/teams`, `/scoreboard`) ou na abertura (`/welcome`), que utilizam [`AppHeader`](../../src/view/components/appHeader.tsx) e [`ShortNavigationBar`](barra-de-navegacao.md).

---

## 3. Anatomia e Tokens (`PG Play Expressive v1.5.0`)

| Parte | Token / Regra | Valor / Comportamento |
| :--- | :--- | :--- |
| Container horizontal | `space.sm`, `space['2xl']` | `flexDirection: 'row'`, `alignItems: 'center'`, `justifyContent: 'space-between'`, `gap: space.sm`, `minHeight: 48 dp` |
| Slot esquerdo (`leftSlot`) | `ExpressiveButton` (`outlined`, `arrow-left`) | `flexShrink: 0`, alvo mínimo `48 dp × 48 dp`, rótulo `"Sair"`, `"Voltar"` ou `"Hub"`, `exitSize`: `'default' \| 'compact'`, medido via `onLayout` para simetria com o lado direito (até `space['3xl'] * 2`) |
| Slot central (`centerSlot`, opcional) | `font.subtitle` (ou `font.tag` quando `compact`), `font.caption`, `color.onSurface`, `color.onSurfaceMuted` | `flex: 1`, `flexShrink: 1`, `minWidth: 0`, `overflow: 'hidden'`, `numberOfLines={1}`, `ellipsizeMode="tail"`, sem `position: 'absolute'`, suporta `centerAccessory` (*dots*) |
| Espaçador simétrico | `space['2xl']` → largura medida do `leftSlot` | Renderizado com `accessible={false}` quando há `centerSlot` sem `rightSlot`; assume a largura medida do `leftSlot` (até `space['3xl'] * 2`) garantindo centralização geométrica real do título |
| Slot direito (`rightSlot`, opcional) | `space.xs` | `flexShrink: 0` quando há `centerSlot` (com `minWidth` simétrico ao `leftSlot` até `space['3xl'] * 2`); `flexShrink: 1, minWidth: 0` quando não há `centerSlot` |

---

## 4. Props e Variantes

- `exitLabel?: 'Sair' | 'Voltar' | 'Hub'` (padrão `'Sair'`).
- `exitSize?: 'default' | 'compact'` (padrão `'default'`).
- `onExit: () => void` (obrigatório).
- `exitAccessibilityLabel?: string`.
- `title?: string`, `subtitle?: string` e `centerAccessory?: React.ReactNode`.
- `rightSlot?: React.ReactNode`.
- `themeMode?: ThemeMode` e `testID?: string`.

---

## 5. Acessibilidade (WCAG 2.1 AA / IHC)

1. O botão de saída mantém alvo mínimo `48 dp × 48 dp` (`button.minHeight`) e `accessibilityLabel` explícito.
2. O espaçador simétrico usa `accessible={false}` e `importantForAccessibility="no-hide-descendants"` para não ser anunciado por leitores de tela.
3. Todos os textos preservam `allowFontScaling` e `maxFontSizeMultiplier={typography.maxScale}`.
