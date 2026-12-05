# Opção de Lacuna do Versículo (`VersiculoOptionTile`)

> Versão: 1.5.0 · Origem: **Adaptado** (Material 3 Selection Tile — `UC10` Complete o Versículo)

## 1. Quando usar

- Exclusivamente para as alternativas A–D de preenchimento de lacunas no minigame **Complete o Versículo** (`versiculo.tsx`), substituindo `<Pressable>` solto na tela e eliminando o aviso `DS-COMPONENTE-PADRAO`.

---

## 2. Anatomia e Tokens (`PG Play Expressive v1.5.0`)

| Parte | Token | Valor / Regra |
| :--- | :--- | :--- |
| Tile (`Pressable`) | `option.minHeight`, `option.radius`, `option.radiusPressed`, `border.thin`, `space.sm`, `space.md` | `width: '100%'`, `minHeight: 56 dp`, `gap: 8 dp`, `paddingHorizontal: 16 dp`, `paddingVertical: 8 dp` |
| Estado padrão | `option.bg.default`, `option.border.default` | Fundo e borda neutros com contraste `>= 4,5:1` |
| Estado selecionado (`isSelected`) | `option.bg.selected`, `option.border.selected`, `option.radiusPressed`, `color.action`, `color.onAction` | Badge da letra assume `color.action` com texto `color.onAction` |
| Estado eliminado (`isEliminated`, dica 50/50) | `option.bg.disabled`, `option.border.disabled`, `color.disabledText` | Interação desabilitada (`disabled={true}`) |
| Textos (letra e opção) | `font.label`, `typography.maxScale` | `allowFontScaling`, `maxFontSizeMultiplier={1.5}` (`flexShrink: 1` no texto da opção) |

---

## 3. Acessibilidade (WCAG 2.1 AA / IHC)

1. Usa `accessibilityRole="button"`, `accessibilityLabel={`Opção ${letter}: ${option}`}` e `accessibilityState={{ selected: isSelected, disabled: isEliminated }}`.
2. Suporta foco exclusivo para teclado/switch com `useKeyboardFocus` e anel duplo M3 (`getFocusRingStyle`).
3. Garante alvo mínimo acima de `48 dp` (`option.minHeight` = `56 dp`).
