# 🏗️ Plano de Implementação Técnica (`plan.md`): UC12 — Área de Desenho Responsiva e Redimensionável com Alça de Arraste

- **Branch:** `feat/045-uc12-desenho-canvas-responsivo`
- **Data:** 2026-12-02
- **Status:** Rascunho — aguardando aprovação
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Especificação de Origem:** `specs/045-uc12-desenho-canvas-responsivo/spec.md`
- **Issue vinculada:** `#124` (`v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`)
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Ordem na série UC12:** `044 → 045 → 046 → 047`

---

## 1. Resumo Técnico

Evolução estritamente apresentacional do componente `DrawingCanvas` (`src/view/components/drawingCanvas.tsx`), dos tokens em `src/view/theme.ts` e da coordenação de scroll em `src/view/desenho.tsx`:
- Adotamos um espaço lógico fixo **`900 × 1200` (proporção `3:4`)** via `viewBox="0 0 900 1200"` e `preserveAspectRatio="xMidYMid meet"` no `<Svg>`, convertendo coordenadas de toque de pixels físicos para unidades lógicas com `scale = min(w / 900, h / 1200)` e offset de centralização.
- Calculamos a altura inicial responsivamente via `useWindowDimensions()` (`clamp(0.5 * height, canvas.minHeight, maxHeight)` onde `maxHeight = min(availableWidth * 4 / 3, 0.7 * height)`), removendo a dependência de `expandedMinHeight` fixo.
- Adicionamos uma alça inferior com `PanResponder` (`>= 48 dp`, `accessibilityRole="adjustable"`, ações `increment`/`decrement` com passo `space.lg * 2`), mantendo o estado de altura localmente em `DrawingCanvas` e emitindo `onResizeStart`/`onResizeEnd` para travar o `ScrollView` da tela.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar verificados antes de iniciar `/speckit.implement`.*

- [ ] **Artigo I (SDD)**: `spec.md`, `plan.md` e `tasks.md` revisados e aprovados pelo usuário antes de editar `src/`.
- [ ] **Artigo II (MVVM 7 Pastas)**: Alterações restritas à camada `view` (`src/view/theme.ts`, `src/view/components/drawingCanvas.tsx`, `src/view/desenho.tsx`); `model`, `infra`, `usecase`, `di`, `viewmodel` e `app` inalterados.
- [ ] **Artigo II (Rotas Finas e View Burra)**: `src/app/desenho.tsx` permanece com 2 linhas; nenhuma lógica de negócio ou navegação adicionada à View.
- [ ] **Artigo II (Vocabulário)**: Nenhum uso de `Repository` ou `Connector`.
- [ ] **Artigo III (Design System — PENDÊNCIA ABERTA)**: Novos tokens `canvas.logicalWidth`, `canvas.logicalHeight` e `canvas.resizeHandle.*` precisam ser formalizados em `design-system/` com autorização do usuário antes de alterar `src/view/theme.ts` (Regra 10).
- [ ] **Artigo IV (Testabilidade Offline)**: Cobertura via testes Jest/RNTL de `DrawingCanvas`, `tokens.test.ts` e `desenhoScreen.mock.test.tsx`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
design-system/
├─ 02-tokens.md                                     # [PENDENTE APROVAÇÃO] Tokens canvas.logicalWidth (900), canvas.logicalHeight (1200), canvas.resizeHandle.*
└─ 04-componentes/tela-de-desenho.md                # [PENDENTE APROVAÇÃO] Documentar canvas responsivo 3:4, viewBox e alça inferior acessível

src/
├─ model/                                           # [INALTERADO] DrawingPoint { x, y } e DrawingElement já são agnósticos a unidade
├─ infra/                                           # [INALTERADO] Elementos já persistidos em JSONB sem restrição de escala
├─ usecase/                                         # [INALTERADO] Sem regras de negócio alteradas
├─ di/                                              # [INALTERADO]
├─ viewmodel/                                       # [INALTERADO] Estado da altura fica local ao DrawingCanvas; trava de scroll fica na View
├─ view/
│  ├─ theme.ts                                      # [ALTERAR] Adicionar canvas.logicalWidth (900), canvas.logicalHeight (1200) e tokens canvas.resizeHandle.*; revisar uso de expandedMinHeight
│  ├─ components/drawingCanvas.tsx                  # [ALTERAR] useWindowDimensions, cálculo 3:4 centralizado, conversão px -> lógico (900x1200), Svg viewBox, alça PanResponder + acessibilidade + onResizeStart/onResizeEnd
│  └─ desenho.tsx                                   # [ALTERAR] Coordenar trava do ScrollView com onResizeStart / onResizeEnd junto ao estado de desenho ativo
└─ app/
   └─ desenho.tsx                                   # [INALTERADO] Rota fina de 2 linhas
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Folha de desenho 3:4 (`900 × 1200`) | `DrawingCanvas` (`Svg viewBox="0 0 900 1200"`) | `canvas.paperBg`, `canvas.border`, `canvas.radius`, `canvas.minHeight`, `canvas.logicalWidth`, `canvas.logicalHeight` |
| Alça de redimensionamento inferior | `DrawingCanvas` (`View` + `PanResponder` + ícone `drag-horizontal`) | `canvas.resizeHandle.minHeight` (`>= 48 dp`), `canvas.resizeHandle.barWidth`, `canvas.resizeHandle.barHeight`, `canvas.resizeHandle.barColor`, `semantic.space.lg` (passo `space.lg * 2`) |

---

## 5. Estratégia de Testes (`tests/`)

- **Tokens (`tests/tokens.test.ts`):** validar `canvas.logicalWidth === 900`, `canvas.logicalHeight === 1200` e tokens de `canvas.resizeHandle`.
- **Componente (`tests/components/drawingCanvas.test.tsx`):**
  - Verificar `viewBox="0 0 900 1200"` e conversão de coordenadas de toque em pixels para espaço lógico `900 × 1200`.
  - Testar cálculo responsivo com diferentes retornos de `useWindowDimensions()` (tela pequena vs tela grande).
  - Testar alça inferior em modo desenhista e `readOnly`: drag via `PanResponder`, respeito aos limites `[minHeight, maxHeight]`, disparo de `onResizeStart`/`onResizeEnd` e `accessibilityActions` (`increment` / `decrement` ajustando em `space.lg * 2`).
- **Tela (`tests/mocks/desenhoScreen.mock.test.tsx`):** validar bloqueio/desbloqueio do `scrollEnabled` no `ScrollView` durante desenho e redimensionamento pela alça.
