# ✅ Lista de Tarefas (`tasks.md`): UC12 — Quadro Estilo Gartic e Novos Pacotes Temáticos

- **Input:** `specs/044-uc12-desenho-quadro-gartic-pacotes/spec.md` e `specs/044-uc12-desenho-quadro-gartic-pacotes/plan.md`
- **Issue vinculada:** `#123`
- **Branch sugerida:** `feat/044-uc12-desenho-quadro-gartic-pacotes`
- **Ordem de Execução Obrigatória:** De dentro para fora (`design-system` → `model` → `infra` → `usecase` → `di` → `tests` → `viewmodel` → `view` → `app`)
- **Receitas do Harness:** `/sincronizar-tema`, `/nova-funcionalidade`, `/nova-tela`, `/commit-e-pr`

> **⚠️ Human Checkpoint:** **Aguardar aprovação humana deste `tasks.md` e definição dos novos tokens do Design System antes de iniciar qualquer edição em `src/`.**

---

## Fase 0: Alinhamento do Design System (`design-system/` e `src/view/theme.ts`)
*Objetivo: Confirmar com o usuário e sincronizar os tokens de 10 cores e 4 espessuras (Regra de Ouro 10).*

- [x] **T001** Validar com o usuário os valores hexadecimais e contrastes WCAG dos novos tokens de cor (`white`, `orange`, `yellow`, `blue`, `pink`, `brown` e contraste do ícone `check`) e espessuras (`medium`, `xthick`) em `design-system/02-tokens.md` e `design-system/04-componentes/tela-de-desenho.md`
- [x] **T002** Sincronizar os novos tokens aprovados em `src/view/theme.ts` (`semantic.color.canvas*`, `component.canvas.pen.*` e `component.canvas.stroke.*`) usando `/sincronizar-tema`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Expandir os tipos de desenho e categorias sem dependências externas.*

- [x] **T003** Atualizar `src/model/entities/drawingChallenge.ts`:
  - Expandir `DrawingPenColorId` para `'ink' | 'white' | 'coral' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink' | 'brown'`
  - Expandir `DrawingStrokeWidthId` para `'thin' | 'medium' | 'thick' | 'xthick'`
  - Adicionar `'eraser'` em `DrawingToolId`, criar `type DrawingEraserElement` e incluir na união `DrawingElement` e `DrawingElementDraft`
  - Expandir `DesenhoCategory` com `'Transportes' | 'Profissões' | 'Esportes' | 'Ações' | 'Instrumentos Musicais'`

---

## Fase 2: Infraestrutura Offline/Memória (`src/infra/`)
*Objetivo: Ampliar o catálogo desenhável offline.*

- [x] **T004** Atualizar `src/infra/datasources/memoryGameCatalogDataSource.ts` adicionando os 5 novos pacotes (`Transportes`, `Profissões`, `Esportes`, `Ações`, `Instrumentos Musicais`) com `>= 15` palavras cada e ampliando os 5 pacotes existentes para `>= 15` palavras cada

---

## Fase 3: Caso de Uso e Injeção de Dependências (`src/usecase/` e `src/di/`)
*Objetivo: Validar as novas categorias nas regras de negócio.*

- [x] **T005** Atualizar `VALID_CATEGORIES` em `src/usecase/desenhoUseCases.ts` para aceitar os 10 pacotes de `DesenhoCategory` *(verificar `src/di/container.ts`: sem alterações necessárias)*

---

## Fase 4: Testes Unitários da Regra de Negócio e Tokens (`tests/`)
*Objetivo: Garantir cobertura do catálogo, validações e tokens antes da UI.*

- [x] **T006** Atualizar `tests/tokens.test.ts` validando as 10 cores e 4 espessuras de `canvas` em claro/escuro
- [x] **T007** Atualizar `tests/unit/desenhoUseCases.test.ts` e `tests/unit/pgPlayUseCases.desenho.test.ts` cobrindo os 10 pacotes (`>= 15` cartas por categoria), criação de sala e `ValidationError` ao esvaziar pacotes

---

## Fase 5: Apresentação — ViewModel, Componente e Tela (`src/viewmodel/`, `src/view/`)
*Objetivo: Implementar redo, borracha, paleta, espessuras, traço suavizado e novos pacotes na tela.*

- [x] **T008** Atualizar `src/viewmodel/useDesenhoViewModel.ts`: atualizar `ALL_DESENHO_CATEGORIES` com os 10 pacotes, gerenciar `redoStack` (`canRedo`, `handleRedoElement`), limpar `redoStack` ao completar novo elemento/limpar canvas/mudar turno e expor os novos valores de ferramenta/cor/espessura
- [x] **T009** Atualizar `src/view/components/drawingCanvas.tsx`:
  - Renderizar paleta de 10 cores (com borda/contraste seguro em cores claras), seletor visual proporcional de 4 espessuras, ferramenta `'eraser'` (renderizada com `canvas.paperBg`), botão `Refazer` (`onRedo` / `canRedo`)
  - Implementar decimação de pontos no gesto livre e suavização por curvas de Bézier quadráticas no `<Path>`
  - Organizar barra de ferramentas compacta sem exigir rolagem durante o desenho e mantendo alvos `>= 48 dp`
- [x] **T010** Atualizar `src/view/desenho.tsx` conectando `canRedo`/`handleRedoElement` ao `DrawingCanvas` e exibindo os 10 pacotes por chips no Lobby *(manter `src/app/desenho.tsx` intocado como rota fina)*
- [x] **T011** Atualizar `tests/components/drawingCanvas.test.tsx`, `tests/hooks/useDesenhoViewModel.test.ts` e `tests/mocks/desenhoScreen.mock.test.tsx` cobrindo borracha, refazer, 10 cores, 4 espessuras, suavização e novos pacotes

---

## Fase 6: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações antes de abrir PR.*

- [x] **T012** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) e confirmar **0 violações**
- [ ] **T013** Realizar commits convencionais e abrir Pull Request vinculado a `Closes #123` seguindo `/commit-e-pr`
