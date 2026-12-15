# 📋 Especificação de Funcionalidade (`spec.md`): Modularização de drawingCanvas.tsx e forca.tsx em Subcomponentes Focados

- **Branch da Feature:** `refactor/064-modularizar-view` (ramificada de `fix/172-forca-alinhamento-padronizacao`)
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC05` (`RF13–RF15`), `UC12` (`RF35–RF42`), Design System (`PG Play Expressive v1.5.0`) e manutenibilidade (`ISO/IEC 25010`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#164`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Modularização do `DrawingCanvas` (`src/view/components/drawingCanvas.tsx`) (Prioridade: P1)

Como pessoa desenvolvedora mantendo o componente de desenho (`UC12`), quero extrair a camada geométrica/SVG e a barra de ferramentas de `src/view/components/drawingCanvas.tsx` (1.335 linhas) para subcomponentes coesos (`drawingCanvasSvg.tsx` e `drawingCanvasToolbar.tsx`), preservando integralmente a API pública (`DrawingCanvas`, `DrawingCanvasProps`, `DrawingThemeOverlay`), os gestos e a acessibilidade.

**Por que esta prioridade:** `drawingCanvas.tsx` concentra matemática de curvas SVG, 3 botões customizados com foco por teclado, toolbar completa, lógica de `PanResponder` e alça de redimensionamento em um único arquivo de 1.335 linhas.

**Como testar independentemente:** Executar `tests/components/drawingCanvas.test.tsx` e `tests/components/drawingCanvasSubcomponents.test.tsx`, verificando marca-d'água, renderização de formas (`freehand`, `line`, `rectangle`, `circle`, `triangle`), modo `readOnly`, `themeOverlay` e seleção de ferramentas/cores/espessuras.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o desenhista usa o `DrawingCanvas` no modo interativo, **Quando** seleciona ferramentas, preenchimento, cores, espessuras ou desenha/redimensiona a folha, **Então** `drawingCanvasSvg` renderiza os elementos com `viewBox="0 0 900 1200"`, `drawingCanvasToolbar` reflete seleção/estado desabilitado e os callbacks (`onElementComplete`, `onSelectTool`, `onUndo`, `onClear`, etc.) disparam exatamente como antes.
2. **Dado** que o componente recebe `readOnly={true}`, **Quando** é renderizado na tela dos adivinhadores, **Então** a toolbar e a alça de redimensionamento ficam ocultas e o papel mantém `testID="drawing-canvas-paper"` com renderização SVG intacta.

---

### História de Usuário 2 — Modularização da tela `ForcaScreen` (`src/view/forca.tsx`) (Prioridade: P1)

Como pessoa desenvolvedora mantendo a arena do **Jogo da Forca (`UC05`)**, quero extrair as seções de fase de `src/view/forca.tsx` (1.321 linhas na base do PR #173) para subcomponentes focados (`forcaSetupSection.tsx`, `forcaPlaySection.tsx` e `forcaResultSection.tsx`), mantendo 100% do comportamento visual, acessibilidade e correções da Issue `#172` (centralização de `ExpressiveTag`, `isCompactWord`, tiles sem quebra em `word-result`, `HangmanFigure compact` e tokens `card.borderSuccess`/`card.borderError`).

**Por que esta prioridade:** `forca.tsx` concentra 4 fases completas (`setup`, `pass-turn`, `playing`, `word-result` e `finished`) em mais de 1.300 linhas.

**Como testar independentemente:** Executar `tests/mocks/forcaScreen.mock.test.tsx` (incluindo os testes de regressão da `#172`) e `tests/components/forcaSections.test.tsx`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** a tela `ForcaScreen` conectada a `useForcaViewModel()`, **Quando** navega pelas fases `setup`, `pass-turn`, `playing`, `word-result` e `finished`, **Então** os subcomponentes `ForcaSetupSection`, `ForcaPlaySection` e `ForcaResultSection` renderizam exatamente a mesma árvore funcional, rótulos de acessibilidade e tokens de tema sem importar ViewModels ou `expo-router`.
2. **Dado** uma palavra de 8–10 letras (ex.: `"INDONÉSIA"`) ou composta (ex.: `"GUINÉ-BISSAU"`), **Quando** o jogador joga ou visualiza `word-result`, **Então** `isCompactWord`, `align="center"` nas `ExpressiveTag`, `flexWrap: 'nowrap'` nos tiles de resultado até 10 letras, `HangmanFigure compact` e `card.borderSuccess` / `card.borderError` permanecem preservados.

---

### História de Usuário 3 — Conformidade total com Harness MVVM e Design System (Prioridade: P2)

Como equipe de engenharia do **PG PLAY**, quero que todos os novos subcomponentes em `src/view/components/` usem `export const`, `export type ...Props`, `useTheme()`, zero números mágicos e zero cores literais, sem tocar em `src/viewmodel/`, `src/usecase/`, `src/model/`, `src/infra/`, `src/app/` ou nos verificadores.

**Por que esta prioridade:** Garante conformidade integral com as 12 Regras de Ouro do `AGENTS.md` e com o verificador `check-design-system.mjs`.

**Como testar independentemente:** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest`) e `npm run test:coverage`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** os novos arquivos em `src/view/components/` e as versões enxutas de `drawingCanvas.tsx` e `forca.tsx`, **Quando** `npm run check` é executado, **Então** tanto `check-arquitetura.mjs` quanto `check-design-system.mjs` reportam **0 erros e 0 avisos**, e todos os testes passam.

---

### Casos de Borda (Edge Cases)

- `DrawingCanvas` com `elements={[]}`: marca-d'água visível e botões `Desfazer` / `Limpar` com `accessibilityState={{ disabled: true }}`.
- `DrawingCanvas` com `selectedTool="freehand"`: botão `Estilo Preenchido` desabilitado.
- `DrawingCanvas` com `themeOverlay` preenchido: faixa superior de categoria/palavra/tempo permanece visível dentro da folha.
- `ForcaScreen` com `state.loading`, `state.error` ou `state.teams.length < 2`: estados iniciais continuam tratados diretamente em `forca.tsx` com `FadeThroughView` e `SafeAreaInsets`.
- Navegação por teclado (`useKeyboardFocus` + `getFocusRingStyle`) e escala tipográfica (`allowFontScaling` + `maxFontSizeMultiplier={typography.maxScale}`) mantidas em todos os controles extraídos.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Estruturais (`RF`)
- **`RF-01`**: Extrair de `src/view/components/drawingCanvas.tsx` os módulos `src/view/components/drawingCanvasSvg.tsx` e `src/view/components/drawingCanvasToolbar.tsx`, mantendo `DrawingCanvas` como fachada/orquestrador com os mesmos exports públicos.
- **`RF-02`**: Extrair de `src/view/forca.tsx` os subcomponentes `src/view/components/forcaSetupSection.tsx`, `src/view/components/forcaPlaySection.tsx` e `src/view/components/forcaResultSection.tsx`, mantendo `ForcaScreen` como tela espelhada enxuta.
- **`RF-03`**: Todos os arquivos extraídos em `src/view/components/` devem usar apenas exports nomeados (`export const` / `export type`), consumir `useTheme()`, respeitar tokens de medida/cor (`DS-NUMERO-MAGICO` / `ESTILO-COR-LITERAL`) e nunca importar `expo-router` ou `@/viewmodel/*`.
- **`RF-04`**: Nenhuma alteração em regras de negócio (`usecase`), ViewModels (`viewmodel`), domínio (`model`), infraestrutura (`infra`) ou rotas (`app`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os alvos interativos mantêm mínimo de `48 dp × 48 dp` (`64 dp` nos botões Jumbo), `accessibilityRole` + `accessibilityLabel` e combinação cor + forma + ícone (`design-system/06-acessibilidade.md`).
- **`CS-02` (Arquitetura MVVM & Design System)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 erros e 0 avisos**, e `npm run test:coverage` mantém cobertura global `>= 80%`.
