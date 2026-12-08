# ✅ Lista de Tarefas (`tasks.md`): Modularização de drawingCanvas.tsx e forca.tsx em Subcomponentes Focados

- **Input:** `specs/064-refactor-modularizar-view/spec.md` e `specs/064-refactor-modularizar-view/plan.md`
- **Issue vinculada:** `#164`
- **Receitas do Harness:** `/nova-tela`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Modularização de `DrawingCanvas` (`src/view/components/`)
*Objetivo: Separar renderização SVG/geometria e barra de ferramentas de `drawingCanvas.tsx` sem alterar props, gestos ou acessibilidade.*

- [x] **T001** Extrair helpers geométricos (`clampNumber`, `toLogicalPoint`, `isPathTool`, `isFillableTool`, `decimatePoints`, `buildSmoothSvgPath`, `buildTrianglePoints`, `renderSvgElement`) e o subcomponente `DrawingCanvasSvgSurface` para `src/view/components/drawingCanvasSvg.tsx`
- [x] **T002** Extrair opções e controles de ferramenta/preenchimento/cor/espessura/ações (`IconToolButton`, `ColorSwatchButton`, `WidthToggleButton`, `DrawingCanvasToolbar`) para `src/view/components/drawingCanvasToolbar.tsx`
- [x] **T003** Refatorar `src/view/components/drawingCanvas.tsx` como orquestrador compondo `DrawingCanvasSvgSurface` e `DrawingCanvasToolbar` (mantendo `DrawingCanvasProps`, `DrawingThemeOverlay`, `PanResponder`, resize handle e modo `readOnly`)
- [x] **T004** Criar `tests/components/drawingCanvasSubcomponents.test.tsx` e executar `tests/components/drawingCanvas.test.tsx`

---

## Fase 2: Modularização de `ForcaScreen` (`src/view/components/` e `src/view/forca.tsx`)
*Objetivo: Separar as seções de fase da Forca em subcomponentes coesos, preservando 100% da UI, acessibilidade e correções da Issue `#172`.*

- [x] **T005** Extrair a fase `setup` (pacotes de conteúdo e regras da partida) para `src/view/components/forcaSetupSection.tsx`
- [x] **T006** Extrair as fases `pass-turn` (card Passa-Celular) e `playing` (arena + lacunas + teclado `LetterKey`) para `src/view/components/forcaPlaySection.tsx`
- [x] **T007** Extrair as fases `word-result` (vitória/derrota + tiles + placar) e `finished` para `src/view/components/forcaResultSection.tsx`
- [x] **T008** Refatorar `src/view/forca.tsx` compondo `ForcaSetupSection`, `ForcaPlaySection` e `ForcaResultSection` (mantendo `loading`, `error`, `teams.length < 2`, `TurnCountdownOverlay`, `ArenaTopBar`, `ConfirmModal` e `FadeThroughView`)
- [x] **T009** Criar `tests/components/forcaSections.test.tsx` e executar `tests/mocks/forcaScreen.mock.test.tsx`

---

## Fase 3: Verificação Completa e Pull Request
*Objetivo: Garantir 0 violações de arquitetura/Design System, cobertura >= 80% e rastreabilidade no GitHub.*

- [x] **T010** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest --passWithNoTests`) confirmando **0 erros e 0 avisos**
- [x] **T011** Executar `npm run test:coverage` confirmando cobertura global `>= 80%`
- [x] **T012** Realizar commits convencionais, push da branch `refactor/064-modularizar-view` e abrir Pull Request vinculado à Issue `#164` (`/commit-e-pr`)
