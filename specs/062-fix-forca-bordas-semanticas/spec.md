# 📋 Especificação de Funcionalidade (`spec.md`): Substituir `borderColor` semântico direto na tela da Forca

- **Branch da Feature:** `fix/176-ds-forca-bordas-semanticas`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC05` (`RF13–RF15`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `design-system/03-fundamentos.md`
- **Issue vinculada:** `#176`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Bordas semânticas via tokens de componente na tela de resultado da Forca (Prioridade: P1)

Como desenvolvedor e auditor de IHC do **PG PLAY**, quero que os estados de vitória e derrota na tela de resultado do Jogo da Forca (`src/view/forca.tsx`) utilizem exclusivamente tokens de componente para `borderColor`, mantendo 100% de aderência à regra *Bordas por estado* de `design-system/03-fundamentos.md` tanto no modo Claro quanto no Escuro.

**Por que esta prioridade:** A regra de governança de estados do **PG Play Expressive** determina que telas nunca devem definir `borderColor` diretamente com `color.success`, `color.error`, `color.secondary` ou `color.focus`, devendo usar sempre tokens de componente (`card.border*`, `banner.*`, `option.border.*`, `chip.border.*`, `tag.*`).

**Como testar independentemente:** Renderizar `ForcaScreen` nos estados de vitória e derrota (modos Claro e Escuro) e verificar que os estilos `resultHeroCardWin`, `resultHeroCardLoss` e `resultWordTileLoss` recebem os valores exatos dos tokens de componente (`card.borderSuccess`, `card.borderError` e `banner.error.border`) sem perda de contraste WCAG 1.4.11 (`>= 3,0:1`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a rodada do Jogo da Forca foi vencida (`wordWon = true`), **Quando** o card de resultado (`resultHeroCardWin`) é renderizado no tema Claro ou Escuro, **Então** sua borda utiliza `activeTokens.component.card.borderSuccess` (em vez de `color.success` direto).
2. **Dado** que a rodada do Jogo da Forca foi perdida (`wordLost = true`), **Quando** o card de resultado (`resultHeroCardLoss`) é renderizado no tema Claro ou Escuro, **Então** sua borda utiliza `activeTokens.component.card.borderError` (em vez de `color.error` direto).
3. **Dado** que a palavra não descoberta é exibida no resultado de derrota (`resultWordTileLoss`), **Quando** os blocos de letras são renderizados, **Então** o fundo e a borda utilizam `banner.error.bg` e `banner.error.border`, mantendo contraste e legibilidade em ambos os temas.

---

### História de Usuário 2 — Detecção automática de `borderColor` semântico direto em telas (`DS-BORDA-ESTADO`) (Prioridade: P2)

Como equipe de engenharia do **PG PLAY**, quero que o verificador `scripts/check-design-system.mjs` detecte automaticamente usos diretos de `borderColor` com cores semânticas de estado em telas (`src/view/*.tsx`), impedindo regressões futuras no `pre-commit` e no `npm run check`.

**Por que esta prioridade:** Previne que futuras alterações em telas voltem a usar `color.success`, `color.error`, `color.secondary`, `color.focus` ou `color.highlight` diretamente em `borderColor` sem passar pelos tokens de componente.

**Como testar independentemente:** Executar a suíte unitária `tests/unit/checkDesignSystem.test.ts` com um arquivo fictício em `src/view/` contendo `borderColor: color.error` e confirmar que o verificador reporta erro `[ERRO] DS-BORDA-ESTADO`, enquanto aceita `card.borderError`, `banner.error.border` e exceções `// ds-ignore-next-line DS-BORDA-ESTADO: <motivo>`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** uma tela em `src/view/*.tsx` (fora de `src/view/components/`) que define `borderColor` diretamente com `color.success`, `color.error`, `color.secondary`, `color.focus` ou `color.highlight`, **Quando** `npm run check:ds` é executado, **Então** o script falha reportando `[ERRO] DS-BORDA-ESTADO` com arquivo, linha e sugestão de token de componente.
2. **Dado** uma tela que utiliza tokens de componente (`card.borderSuccess`, `card.borderError`, `banner.error.border`, `option.border.*`, `chip.border.*`, `tag.*`), **Quando** `npm run check:ds` é executado, **Então** o script aprova sem erros.
3. **Dado** um componente base em `src/view/components/` que implementa variantes próprias do Design System, **Quando** `npm run check:ds` é executado, **Então** a regra `DS-BORDA-ESTADO` não bloqueia a definição interna do componente.

---

## 2. Casos de Borda & Restrições

- **Tema Claro e Escuro:** `card.borderError` deve apontar para `semantic.color.error` em `createTokens(mode)`, preservando contraste `#B91C1C` (claro) e `#FCA5A5` (escuro).
- **Componentes base vs. Telas:** a regra `DS-BORDA-ESTADO` aplica-se às telas em `src/view/` fora de `src/view/components/`.
- **Exceção justificada:** manter suporte a `// ds-ignore-next-line DS-BORDA-ESTADO: motivo` seguindo o padrão já existente em `scripts/check-design-system.mjs`.
- **Restrição arquitetural:** nenhuma camada de domínio/usecase/infra/viewmodel é alterada; trata-se de correção puramente na camada `view`, Design System, verificador e testes.
