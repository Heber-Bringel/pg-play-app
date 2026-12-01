# Boneco da Forca (`HangmanFigure`)

- **Arquivo:** `src/view/components/hangmanFigure.tsx`
- **Exportação:** `HangmanFigure` e `type HangmanFigureProps`
- **Uso principal:** Arena do Jogo da Forca (`UC05` — `src/view/forca.tsx`)

## 1. Propósito e Tom Visual

Representação visual progressiva, lúdica e segura para todas as idades (compatível com as diretrizes da Google Play Store), sem poste, corda ou qualquer alusão a enforcamento. Utiliza um **pedestal limpo no chão** e um boneco estilizado montado de baixo para cima em 6 etapas.

## 2. Anatomia e Etapas (6 Partes sobre Pedestal)

0. **Base:** Pedestal limpo no chão (`0` erros)
1. **Perna esquerda**
2. **Perna direita**
3. **Tronco**
4. **Braço esquerdo**
5. **Braço direito**
6. **Cabeça amigável** (círculo preenchido com olhos e expressão surpresa)

Quando `maxAttempts` é diferente de `6` (ex.: `5` ou `8` em `FORCA_ATTEMPTS`), o progresso `errors / maxAttempts` é mapeado proporcionalmente para que `0` erros exiba apenas o pedestal e `remainingAttempts === 0` exiba todas as 6 partes.

## 3. Tokens Utilizados (`@/view/theme`)

- **Pedestal:** `color.outline`
- **Boneco (estado normal):** `color.action` (traço)
- **Boneco (estado crítico, `remainingAttempts <= 2` com erros > 0):** `color.error` e `color.errorContainer` + legenda de alerta (WCAG 1.4.1)
- **Legenda:** `font.caption`, `color.onSurfaceMuted` / `color.error`

## 4. Acessibilidade

- `accessibilityRole="image"`
- `accessibilityLabel` dinâmico no formato: `"Progresso da forca: X de Y erros, Z tentativas restantes"`.
