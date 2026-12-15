# ✅ Lista de Tarefas (`tasks.md`): Substituir `borderColor` semântico direto na tela da Forca

- **Input:** `specs/062-fix-forca-bordas-semanticas/spec.md` e `specs/062-fix-forca-bordas-semanticas/plan.md`
- **Issue vinculada:** `#176`
- **Ordem de Execução:** Tokens/Docs → View → Testes de regressão → Verificador DS + Testes → Verificação e PR

---

## Fase 1: Tokens e Documentação (`src/view/theme.ts` e `design-system/`)

- [x] **T001** Adicionar `borderError: semantic.color.error` em `component.card` de `src/view/theme.ts` e documentar `card.borderError` em `design-system/02-tokens.md`
- [x] **T002** Adicionar asserção para `card.borderError` (temas Claro e Escuro) em `tests/tokens.test.ts`

---

## Fase 2: Correção na Tela da Forca (`src/view/forca.tsx` e `tests/`)

- [x] **T003** Desestruturar `banner` de `activeTokens.component` em `createStyles` de `src/view/forca.tsx` e substituir:
  - `resultHeroCardWin.borderColor`: `color.success` → `card.borderSuccess`
  - `resultHeroCardLoss.borderColor`: `color.error` → `card.borderError`
  - `resultWordTileLoss`: `backgroundColor: color.errorContainer` + `borderColor: color.error` → `backgroundColor: banner.error.bg` + `borderColor: banner.error.border`
- [x] **T004** Adicionar teste de regressão em `tests/mocks/forcaScreen.mock.test.tsx` validando o uso de `card.borderSuccess`, `card.borderError` e `banner.error.border` nos cards/blocos de resultado

---

## Fase 3: Regra Automática no Verificador DS (`scripts/` e `docs/harness/`)

- [x] **T005** Implementar a regra `DS-BORDA-ESTADO` em `scripts/check-design-system.mjs` para telas fora de `src/view/components/` e documentá-la em `docs/harness/04-views-e-design-system.md`
- [x] **T006** Adicionar testes unitários da regra `DS-BORDA-ESTADO` em `tests/unit/checkDesignSystem.test.ts`

---

## Fase 4: Verificação Final e Pull Request (`/commit-e-pr`)

- [x] **T007** Executar `npm run check` e confirmar 0 violações de arquitetura, 0 erros/avisos de Design System, 0 erros de TypeScript e 100% dos testes Jest passando
- [x] **T008** Realizar commits convencionais separados (correção/docs e testes) e abrir Pull Request para `develop` vinculando `Closes #176` e `specs/062-fix-forca-bordas-semanticas/`
