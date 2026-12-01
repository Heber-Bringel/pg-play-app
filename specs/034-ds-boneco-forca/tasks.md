# ✅ Lista de Tarefas (`tasks.md`): Boneco Progressivo e Amigável no Jogo da Forca

- **Input:** `specs/034-ds-boneco-forca/spec.md` e `specs/034-ds-boneco-forca/plan.md`
- **Aprovação do usuário:** Aprovado após validação do protótipo no Figma (`04 · Issue #107 · Boneco da Forca (Protótipo)`).

---

## Fase 1: Design System e Componente Visual (`src/view/components/` e `design-system/`)

- [x] **T001** Criar `src/view/components/hangmanFigure.tsx` com `HangmanFigureProps` (`type`), renderizando via `react-native-svg` o suporte limpo (sem corda no pescoço) e as 6 partes progressivas proporcionais a `errors / maxAttempts`, usando exclusivamente `useTheme()` e `accessibilityLabel` descritivo.
- [x] **T002** Documentar o componente em `design-system/04-componentes/boneco-forca.md` alinhado aos tokens do PG Play Expressive.

---

## Fase 2: Integração na Tela da Forca (`src/view/forca.tsx`)

- [x] **T003** Integrar `HangmanFigure` dentro do `cardContainer` da fase `'playing'` em `src/view/forca.tsx` e remover a `ExpressiveTag` redundante de `"{remainingAttempts} tentativas"` na `topBar` durante a fase `'playing'`.

---

## Fase 3: Testes Unitários e de Tela (`tests/`)

- [x] **T004** Criar `tests/components/hangmanFigure.test.tsx` cobrindo 0..6 erros, `maxAttempts` em `5`, `6` e `8`, temas Claro/Escuro, estado crítico (`color.error`) e acessibilidade.
- [x] **T005** Atualizar `tests/mocks/forcaScreen.mock.test.tsx` para validar a renderização do `HangmanFigure` na fase `'playing'` e a ausência da tag numérica redundante nessa fase.

---

## Fase 4: Verificação Arquitetural e Pull Request

- [x] **T006** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) e confirmar **0 violações** e todos os testes passando.
