# ✅ Lista de Tarefas (`tasks.md`): UC12 — Área de Desenho Responsiva e Redimensionável com Alça de Arraste

- **Input:** `specs/045-uc12-desenho-canvas-responsivo/spec.md` e `specs/045-uc12-desenho-canvas-responsivo/plan.md`
- **Issue vinculada:** `#124`
- **Branch sugerida:** `feat/045-uc12-desenho-canvas-responsivo`
- **Ordem de Execução Obrigatória:** De dentro para fora (`design-system` → `theme` → `view/components` → `view` → `tests` → `check`)
- **Receitas do Harness:** `/sincronizar-tema`, `/nova-tela`, `/commit-e-pr`

> **⚠️ Human Checkpoint:** **Aguardar aprovação humana deste `tasks.md` e dos novos tokens do Design System antes de iniciar qualquer edição em `src/`.**

---

## Fase 0: Alinhamento do Design System (`design-system/` e `src/view/theme.ts`)
*Objetivo: Formalizar os tokens de espaço lógico `900 × 1200` e da alça inferior antes de alterar `theme.ts`.*

- [ ] **T001** Validar com o usuário e documentar em `design-system/02-tokens.md` e `design-system/04-componentes/tela-de-desenho.md` os tokens `canvas.logicalWidth` (`900`), `canvas.logicalHeight` (`1200`), `canvas.resizeHandle.*` e a transição de `canvas.expandedMinHeight` para cálculo responsivo
- [ ] **T002** Atualizar `src/view/theme.ts` com os novos tokens aprovados usando `/sincronizar-tema`

---

## Fases 1, 2 e 3: Domínio, Infraestrutura, Caso de Uso e DI (`src/model/`, `src/infra/`, `src/usecase/`, `src/di/`)
*Justificativa (N/A):* Esta funcionalidade é puramente de apresentação e geometria de renderização no `DrawingCanvas`; `DrawingPoint` (`{ x, y }`) e o payload JSONB no `MemoryMultiplayerRoomService` / Supabase já armazenam coordenadas numéricas sem vínculo com pixels.

- [ ] **T003** *(N/A)* Confirmado que `src/model/`, `src/infra/`, `src/usecase/` e `src/di/` não requerem alterações

---

## Fase 4: Testes de Tokens (`tests/`)
*Objetivo: Garantir consistência dos tokens antes da alteração do componente.*

- [ ] **T004** Atualizar `tests/tokens.test.ts` validando `canvas.logicalWidth`, `canvas.logicalHeight` e `canvas.resizeHandle.*` nos modos claro e escuro

---

## Fase 5: Apresentação — `DrawingCanvas` e `src/view/desenho.tsx` (`src/view/`)
*Objetivo: Tornar o canvas proporcional `3:4` (`900 × 1200`), responsivo e redimensionável com alça acessível.*

- [ ] **T005** Atualizar `src/view/components/drawingCanvas.tsx`:
  - Calcular altura inicial via `useWindowDimensions()` (`clamp(0.5 * windowHeight, canvas.minHeight, maxHeight)`, `maxHeight = min(availableWidth * 4 / 3, 0.7 * windowHeight)`), centralizando o quadro com largura `altura * 3 / 4`
  - Usar `expanded` para ampliar o limite inicial calculado sem depender de `expandedMinHeight` fixo
  - Renderizar `<Svg viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid meet">` e converter toques `px → lógico` via `scale = min(w / 900, h / 1200)` e offset centralizado
  - Implementar alça inferior arrastável com `PanResponder` (disponível também em `readOnly`), alvo `>= 48 dp`, `accessibilityRole="adjustable"`, `accessibilityActions` (`increment` / `decrement` com passo `space.lg * 2`) e callbacks `onResizeStart` / `onResizeEnd`
- [ ] **T006** Atualizar `src/view/desenho.tsx` para passar `onResizeStart` e `onResizeEnd` ao `DrawingCanvas`, mantendo `scrollEnabled` travado durante desenho ou redimensionamento *(manter `src/app/desenho.tsx` como rota fina de 2 linhas)*
- [ ] **T007** Atualizar `tests/components/drawingCanvas.test.tsx` e `tests/mocks/desenhoScreen.mock.test.tsx` cobrindo `viewBox="0 0 900 1200"`, conversão de toque `px → lógico`, viewports pequeno/grande, arraste da alça, acessibilidade `adjustable` e trava de scroll

---

## Fase 6: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações antes de abrir PR.*

- [ ] **T008** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) e confirmar **0 violações**
- [ ] **T009** Realizar commits convencionais e abrir Pull Request vinculado a `Closes #124` seguindo `/commit-e-pr`
