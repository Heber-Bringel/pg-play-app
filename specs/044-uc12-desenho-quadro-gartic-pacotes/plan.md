# 🏗️ Plano de Implementação Técnica (`plan.md`): UC12 — Quadro Estilo Gartic e Novos Pacotes Temáticos

- **Branch:** `feat/044-uc12-desenho-quadro-gartic-pacotes`
- **Data:** 2026-12-02
- **Status:** Rascunho — aguardando aprovação
- **Autor / Perfil:** Roger Pierre (`RogerPierre`)
- **Especificação de Origem:** `specs/044-uc12-desenho-quadro-gartic-pacotes/spec.md`
- **Issue vinculada:** `#123` (`v0.2.0 — Núcleo & Jogos em 1 Celular (UC01–UC06)`)
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Ordem na série UC12:** `044 → 045 → 046 → 047`

---

## 1. Resumo Técnico

Evolução do quadro `DrawingCanvas` e do catálogo de palavras de **Desenho Relâmpago (`UC12`)** de dentro para fora:
- Na camada `model` (`src/model/entities/drawingChallenge.ts`), ampliamos `DrawingPenColorId` (10 cores), `DrawingStrokeWidthId` (4 espessuras), `DrawingToolId` (`'eraser'`), `DrawingElement` (`DrawingEraserElement`) e `DesenhoCategory` (`10` pacotes).
- Na camada `infra` (`src/infra/datasources/memoryGameCatalogDataSource.ts`), adicionamos os 5 novos pacotes e expandimos todos os 10 pacotes para `>= 15` cartas desenháveis cada.
- Na camada `usecase` (`src/usecase/desenhoUseCases.ts`), atualizamos `VALID_CATEGORIES` com os novos pacotes e adicionamos validação de `DrawingEraserElement` se aplicável.
- Na apresentação (`src/view/theme.ts`, `src/viewmodel/useDesenhoViewModel.ts`, `src/view/components/drawingCanvas.tsx`, `src/view/desenho.tsx`), adicionamos os tokens de cor/espessura (mediante aprovação prévia no Design System), pilha local de `redoStack`, suavização de `<Path>` por curvas de Bézier quadráticas, decimação de pontos, ferramenta Borracha, botão Refazer e chips dos novos pacotes no Lobby.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar verificados antes de iniciar `/speckit.implement`.*

- [ ] **Artigo I (SDD)**: `spec.md`, `plan.md` e `tasks.md` revisados e aprovados pelo usuário antes de alterar `src/`.
- [ ] **Artigo II (MVVM 7 Pastas)**: Alterações restritas às pastas canônicas (`model`, `infra`, `usecase`, `viewmodel`, `view`).
- [ ] **Artigo II (Rotas Finas e View Burra)**: `src/app/desenho.tsx` permanece com 2 linhas; estado da pilha de redo e seleção de ferramentas permanecem em `useDesenhoViewModel.ts`.
- [ ] **Artigo II (Vocabulário)**: Apenas `DataSource` e `Service` (zero `Repository` ou `Connector`).
- [ ] **Artigo III (Design System — PENDÊNCIA ABERTA)**: Novos tokens `semantic.color.canvas*`, `canvas.pen.*` e `canvas.stroke.*` precisam de aprovação do usuário e registro em `design-system/02-tokens.md` / `design-system/04-componentes/tela-de-desenho.md` antes de editar `src/view/theme.ts` (Regra 10 do `AGENTS.md`).
- [ ] **Artigo IV (Testabilidade Offline)**: Tudo testado offline com `MemoryMultiplayerRoomService` e `MemoryGameCatalogDataSource`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

Ordem estrita de alteração de dentro para fora:

```text
design-system/
├─ 02-tokens.md                                     # [PENDENTE APROVAÇÃO] Novos tokens de 10 cores e 4 espessuras
└─ 04-componentes/tela-de-desenho.md                # [PENDENTE APROVAÇÃO] Documentar borracha, refazer, 10 cores e 4 espessuras

src/
├─ model/
│  └─ entities/drawingChallenge.ts                  # [ALTERAR] Expandir DrawingPenColorId (10), DrawingStrokeWidthId (4), DrawingToolId (+'eraser'), DrawingEraserElement e DesenhoCategory (10 pacotes)
├─ infra/
│  └─ datasources/memoryGameCatalogDataSource.ts    # [ALTERAR] Adicionar 5 novos pacotes e ampliar todos os 10 pacotes para >= 15 palavras desenháveis
├─ usecase/
│  └─ desenhoUseCases.ts                            # [ALTERAR] Atualizar VALID_CATEGORIES com os 10 pacotes
├─ di/
│  └─ container.ts                                  # [INALTERADO] Já instancia DesenhoUseCases
├─ viewmodel/
│  └─ useDesenhoViewModel.ts                        # [ALTERAR] Atualizar ALL_DESENHO_CATEGORIES, adicionar redoStack + canRedo + handleRedoElement (invalidando ao desenhar/limpar/trocar turno)
├─ view/
│  ├─ theme.ts                                      # [ALTERAR] Adicionar tokens canvas.pen.* (10 cores + contraste por cor) e canvas.stroke.* (4 espessuras)
│  ├─ components/drawingCanvas.tsx                  # [ALTERAR] Paleta 10 cores, 4 espessuras com bolinhas proporcionais, ferramenta eraser, botão redo, Path suavizado (Bézier quadrática) e decimação de pontos, barra compacta
│  └─ desenho.tsx                                   # [ALTERAR] Passar canRedo e onRedo ao DrawingCanvas e exibir os 10 pacotes no Lobby
└─ app/
   └─ desenho.tsx                                   # [INALTERADO] Rota fina de 2 linhas
```

*(Nota sobre Supabase: `supabase/migrations/008_desenho_atomic_elements_rpc.sql` já aceita qualquer objeto JSONB em `desenho_append_element`, não exigindo nova migração para novas cores, espessuras ou ferramenta `'eraser'`.)*

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Paleta de 10 cores | `DrawingCanvas` | `canvas.pen.ink`, `white`, `coral`, `orange`, `yellow`, `green`, `blue`, `purple`, `pink`, `brown`, `canvas.pen.onPen` *(novos tokens pendentes de aprovação)* |
| 4 espessuras (bolinhas proporcionais) | `DrawingCanvas` | `canvas.stroke.thin`, `medium`, `thick`, `xthick`, `canvas.tool.size` |
| Ferramenta Borracha e Refazer | `DrawingCanvas` + `ExpressiveButton` (`tonal`/`outlined`) | `canvas.paperBg`, `canvas.tool.size`, `canvas.tool.radius`, `canvas.tool.radiusSelected`, `canvas.tool.border.*` |
| Seleção de 10 pacotes no Lobby | `ExpressiveChip` | `chip.*`, `space.sm` |

---

## 5. Estratégia de Testes (`tests/`)

- **Tokens (`tests/tokens.test.ts`):** validar os novos tokens de cor e espessura em modos claro e escuro e contraste sobre `canvas.paperBg` (e contraste do check em cores claras como `white` e `yellow`).
- **Unitários (`tests/unit/desenhoUseCases.test.ts`, `tests/unit/pgPlayUseCases.desenho.test.ts`):** validar que cada um dos 10 pacotes possui `>= 15` cartas e que criação/configuração com os novos pacotes funciona e rejeita lista vazia com `ValidationError`.
- **Componente (`tests/components/drawingCanvas.test.tsx`):** renderização de `DrawingEraserElement` com `canvas.paperBg`, suavização de `<Path>`, seleção das 10 cores e 4 espessuras, acionamento e estado `disabled` de `Desfazer`/`Refazer`/`Limpar`, desabilitação de `stroke`/`fill` no modo `eraser`.
- **Hook (`tests/hooks/useDesenhoViewModel.test.ts`):** pilha `redoStack` (`handleUndoElement` → `handleRedoElement`, limpeza da pilha após novo traço, limpar ou troca de turno), seleção dos novos pacotes.
- **Tela (`tests/mocks/desenhoScreen.mock.test.tsx`):** renderização das novas ferramentas e chips dos novos pacotes no Lobby.
