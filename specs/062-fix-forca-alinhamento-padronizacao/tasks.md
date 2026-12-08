# ✅ Lista de Tarefas (`tasks.md`): fix-forca-alinhamento-padronizacao

- **Input:** `specs/062-fix-forca-alinhamento-padronizacao/spec.md` e `specs/062-fix-forca-alinhamento-padronizacao/plan.md`
- **Issue:** `#172`
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Tokens do Tema (`src/view/theme.ts`)

- [x] **T001** Adicionar `borderError: semantic.color.error` em `component.card` em `src/view/theme.ts`

---

## Fase 2: Componentes Compartilhados (`src/view/components/`)

- [x] **T002** Atualizar `src/view/components/arenaTopBar.tsx` para balancear simetricamente `leftSlot`, `rightSlot` e `rightSpacer` via `onLayout` (sem `position: 'absolute'`, limitado a `space['3xl'] * 2`)
- [x] **T003** Adicionar prop opcional `align?: 'start' | 'center' | 'end'` (padrão `'start'`) em `src/view/components/expressiveTag.tsx`
- [x] **T004** Otimizar altura do `<Svg>` para `0` erros e adicionar prop opcional `compact?: boolean` em `src/view/components/hangmanFigure.tsx`

---

## Fase 3: Tela da Arena do Jogo da Forca (`src/view/forca.tsx`)

- [x] **T005** Centralizar `ExpressiveTag` com `align="center"` nos cards `handoffCard`, `arenaCard` e `resultHeroCard`
- [x] **T006** Ativar `isCompactWord` a partir de `8` caracteres na fase `playing`
- [x] **T007** Ajustar fase `word-result`: usar `HangmanFigure` com `compact`, tiles compactos em linha única para palavras `>= 7` letras, tokens `card.borderSuccess` / `card.borderError` e espaçamento compacto para manter o botão Jumbo visível acima da dobra

---

## Fase 4: Documentação do Design System (`design-system/04-componentes/`)

- [x] **T008** Atualizar `design-system/04-componentes/cabecalho-de-arena.md` documentando a simetria dinâmica dos slots laterais
- [x] **T009** Atualizar `design-system/04-componentes/tag.md` documentando a prop `align`

---

## Fase 5: Testes Automatizados (`tests/`)

- [x] **T010** Atualizar `tests/tokens.test.ts` validando `card.borderError`
- [x] **T011** Atualizar `tests/components/arenaTopBar.test.tsx` testando simetria após `layout`
- [x] **T012** Atualizar `tests/components/expressiveTag.test.tsx` testando `align` (`start`, `center`, `end`)
- [x] **T013** Atualizar `tests/components/hangmanFigure.test.tsx` testando `0` erros e `compact`
- [x] **T014** Atualizar `tests/mocks/forcaScreen.mock.test.tsx` cobrindo alinhamento, palavra de 9 letras e tokens da fase `word-result`

---

## Fase 6: Verificação Arquitetural e Pull Request

- [x] **T015** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest`) e confirmar **0 violações**
- [x] **T016** Realizar commits convencionais, push e abrir Pull Request para `develop` com revisores `DouglasLeone` e `RogerPierre`, labels e milestone
