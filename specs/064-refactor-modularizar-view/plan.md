# 🏗️ Plano de Implementação Técnica (`plan.md`): Modularização de drawingCanvas.tsx e forca.tsx em Subcomponentes Focados

- **Branch:** `refactor/064-modularizar-view` (baseada em `fix/172-forca-alinhamento-padronizacao`)
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/064-refactor-modularizar-view/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#164`

---

## 1. Resumo Técnico

Refatoração pura na camada `src/view/` para reduzir o tamanho e o acoplamento de `src/view/components/drawingCanvas.tsx` (1.335 linhas) e `src/view/forca.tsx` (1.321 linhas já considerando o PR #173), extraindo subcomponentes focados em `src/view/components/`. Nenhuma camada abaixo de `src/view/` (`viewmodel`, `usecase`, `model`, `infra`, `di`) nem `src/app/` será alterada, e nenhum comportamento visual ou de acessibilidade será modificado.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa com histórias de usuário, cenários *Dado/Quando/Então* e requisitos ligados à Issue `#164`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os subcomponentes serão criados exclusivamente em `src/view/components/` e consumidos por `drawingCanvas.tsx` e `src/view/forca.tsx`.
- [x] **Artigo II (View Burra e Sem ViewModel em Componentes)**: Nenhum arquivo em `src/view/components/` importará `@/viewmodel/*` nem `expo-router`; apenas `src/view/forca.tsx` consome `useForcaViewModel()`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, tipo ou símbolo usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Todos os subcomponentes consomem tokens exclusivamente via `useTheme()` de `@/view/theme`, sem cores hexadecimais nem números mágicos (`DS-NUMERO-MAGICO`).
- [x] **Artigo IV (Convenções React/TS)**: Apenas `export const` e `export type ...Props` em `src/view/components/`; sem `any`, `React.FC`, `export default` em componentes ou `function Nome()`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
└─ view/
   ├─ components/
   │  ├─ drawingCanvasSvg.tsx        # Helpers geométricos puros + renderSvgElement + DrawingCanvasSvgSurface
   │  ├─ drawingCanvasToolbar.tsx    # IconToolButton, ColorSwatchButton, WidthToggleButton + DrawingCanvasToolbar
   │  ├─ drawingCanvas.tsx           # Orquestrador: PanResponder, alça de redimensionamento, layout e composição (~320–450 linhas)
   │  ├─ forcaSetupSection.tsx       # Fase 'setup' da Forca (pacotes, dificuldade, tentativas, rodadas)
   │  ├─ forcaPlaySection.tsx        # Fases 'pass-turn' (card passa-celular) e 'playing' (arena + teclado LetterKey)
   │  └─ forcaResultSection.tsx      # Fases 'word-result' (vitória/derrota + tiles) e 'finished' (resumo final)
   └─ forca.tsx                      # Tela espelhada enxuta consumindo useForcaViewModel e compondo as 3 seções (~300–420 linhas)
```

*(As camadas `src/model/`, `src/infra/`, `src/usecase/`, `src/di/`, `src/viewmodel/` e `src/app/` permanecem intactas.)*

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos e de Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Superfície SVG e alça do quadro | `DrawingCanvas`, `DrawingCanvasSvgSurface`, `useKeyboardFocus` | `component.canvas.{paperBg, border, radius, minHeight, logicalWidth, logicalHeight, pen, stroke, resizeHandle}`, `semantic.color.{action, onSurfaceMuted, surfaceVariant}`, `semantic.space.{xs, sm, md, xl, '3xl'}` |
| Barra de ferramentas do quadro | `DrawingCanvasToolbar`, `ExpressiveButton`, `useKeyboardFocus` | `component.canvas.tool.{size, radius, radiusSelected, border}`, `component.canvas.{pen, stroke}`, `semantic.color.{surfaceContainer, action, actionContainer, disabledBg, disabledText, onSurface, onSurfaceMuted}`, `semantic.border.{thin, focus}` |
| Setup da Forca | `ForcaSetupSection`, `ExpressiveChip`, `ExpressiveButton` | `component.card.{bg, border, radius, padding}`, `semantic.color.{onSurface, onSurfaceMuted, errorContainer, onErrorContainer}`, `semantic.font.{subtitle, body, label, tag}`, `semantic.space.{sm, md}`, `semantic.radius.md` |
| Passa-Celular e Arena da Forca | `ForcaPlaySection`, `ExpressiveTag`, `HangmanFigure`, `LetterKey`, `ExpressiveButton` | `component.card.{bg, border, radius}`, `component.key.size`, `semantic.color.{action, actionContainer, onActionContainer, onSurface, onSurfaceMuted, outline}`, `semantic.font.{title, subtitle, body, label}`, `semantic.space.{xs, sm, md, lg, '3xl'}` |
| Resultado da Rodada e Fim | `ForcaResultSection`, `ExpressiveTag`, `HangmanFigure`, `GameCard`, `ExpressiveButton` | `component.card.{bg, border, borderSuccess, borderError, radius}`, `component.tag.error.bg`, `component.key.size`, `semantic.color.{success, onSuccess, error, onError, onErrorContainer, onSurface, onSurfaceMuted}`, `semantic.font.{title, subtitle, body, label}` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes existentes preservados (regressão integral):**
  - `tests/components/drawingCanvas.test.tsx` (incluindo interações de ferramentas, `readOnly`, `themeOverlay`, resize e tema claro/escuro).
  - `tests/mocks/forcaScreen.mock.test.tsx` (incluindo todos os fluxos da Forca e regressões da `#172`: `ExpressiveTag align="center"`, `INDONÉSIA`, `HangmanFigure compact`, `card.borderError`).
- **Novos testes focados nos subcomponentes:**
  - `tests/components/drawingCanvasSubcomponents.test.tsx`: valida diretamente `DrawingCanvasSvgSurface` e `DrawingCanvasToolbar`.
  - `tests/components/forcaSections.test.tsx`: valida diretamente `ForcaSetupSection`, `ForcaPlaySection` e `ForcaResultSection` (incluindo vitória, derrota com `card.borderError` e fase `finished`).
- **Portão Final:** `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) com **0 erros e 0 avisos** + `npm run test:coverage` com cobertura global `>= 80%`.
