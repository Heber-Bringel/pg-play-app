# ✅ Lista de Tarefas (`tasks.md`): Correções Visuais Críticas e Padronização do Design System (`#136` e `#137`)

- **Input:** `specs/050-fix-ds-layout-tipografia-cards/spec.md` e `specs/050-fix-ds-layout-tipografia-cards/plan.md`
- **Ordem de Execução:** Tokens/Tema → App Shell → Componentes DS → Telas (`src/view/`) → Testes (`tests/`) → Verificação e PR

---

## Fase 1: Tokens e Carregamento de Fontes (`#136`)
- [x] **T001** Atualizar `src/view/theme.ts` para evitar *faux-bold* na Web (`weight: '400'` quando `platformOs === 'web'`) e adicionar tokens `card.bgSuccess`, `card.borderSuccess`, `card.bgHighlight`, `card.borderHighlight`.
- [x] **T002** Atualizar `src/app/_layout.tsx` removendo `PlusJakartaSans_500Medium` e `PlusJakartaSans_600SemiBold` e adicionando `font-synthesis: none` no `<Head>`.

## Fase 2: Correções Críticas de Layout (`#136`) e Novo Componente DS (`#137`)
- [x] **T003** Corrigir `playingTopBar` (faixa dedicada para tag da equipe no modo retrato) e mistura tipográfica em `src/view/quem-sou-eu.tsx` (+ `sectionLabel` em `font.label`).
- [x] **T004** Extrair `VersiculoOptionTile` para `src/view/components/versiculoOptionTile.tsx`.
- [x] **T005** Atualizar `src/view/versiculo.tsx` com instrução `(A–D)`, `actionStack` empilhado, margem `16 dp`, `VersiculoOptionTile` e hierarquia tipográfica (`sectionLabel`, `passageText`, `heroTitle`).

## Fase 3: Padronização Global de Margens, Cards, Tipografia e TopBar (`#137`)
- [x] **T006** Ajustar `src/view/welcome.tsx`, `src/view/components/encounterPodium.tsx` (`quickStrip` alinhada), `src/view/index.tsx`, `src/view/scoreboard.tsx` (padding `16 dp` e `centerScreen` em loading/error).
- [x] **T007** Padronizar `src/view/teams.tsx` (`16 dp`, cards `28 dp`/`24 dp`, `teamScore` e `helperNotice`) e `src/view/components/expressiveTextField.tsx` (`helperText` em `font.body`).
- [x] **T008** Padronizar `src/view/mimica.tsx` (`packsCard`, topo alinhado no `playing`, tokens `card.bgSuccess`/`borderSuccess`/`bgHighlight`/`borderHighlight`, tipografia) e `src/view/quiz.tsx` (`packsCard`, `packsCaption`, `passTurnTeamName`).
- [x] **T009** Refatorar `topBar` de `src/view/forca.tsx` para o Padrão 5 centralizado mantendo `variant="outlined"` no botão `refresh` e preservando `HangmanFigure` intacto; padronizar `src/view/termometro.tsx` e `src/view/desenho.tsx`.

## Fase 4: Testes Automatizados (`tests/`)
- [x] **T010** Atualizar `tests/tokens.test.ts`, `tests/components/rootLayoutTransitions.test.tsx`, `tests/components/encounterPodium.test.tsx`, `tests/mocks/versiculoScreen.mock.test.tsx` e `tests/integration/quemSouEu.integration.test.tsx`, e criar `tests/components/versiculoOptionTile.test.tsx`.

## Fase 5: Verificação e Pull Request
- [x] **T011** Executar `npm run check` e garantir **0 erros e 0 avisos** (incluindo `npm run check:ds`).
- [x] **T012** Realizar commits convencionais por escopo, push da branch `fix/050-ds-layout-tipografia-cards` e abertura do PR contra `develop` (`Closes #136`, `Closes #137`).
