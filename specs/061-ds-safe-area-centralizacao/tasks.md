# ✅ Lista de Tarefas (`tasks.md`): ds-safe-area-centralizacao

- **Input:** `specs/061-ds-safe-area-centralizacao/spec.md` e `specs/061-ds-safe-area-centralizacao/plan.md`
- **Issue:** `#160`

---

## Fase 1: Tokens e Infraestrutura de Teste (`src/view/theme.ts` e `tests/`)

- [x] **T001** Adicionar `semantic.layout` (`maxContentWidth: 560`, `modalMaxWidth: 448`, `safeBottomGap: space.md`) e reexportar `layout` em `src/view/theme.ts`
- [x] **T002** Atualizar `tests/tokens.test.ts` para validar os tokens de `layout`
- [x] **T003** Atualizar `tests/__mocks__/react-native-safe-area-context.tsx` com `SafeAreaInsetsContext`

## Fase 2: Wrappers e Componentes Base (`src/view/components/` e `src/app/_layout.tsx`)

- [x] **T004** Criar `src/view/components/useSafeAreaInsetsSafe.ts`
- [x] **T005** Criar `src/view/components/safeScreenContainer.tsx`
- [x] **T006** Criar `src/view/components/safeModalContainer.tsx`
- [x] **T007** Atualizar `src/app/_layout.tsx` para `edges={['top', 'left', 'right']}`
- [x] **T008** Atualizar `src/view/components/shortNavigationBar.tsx` (edge-to-edge + centralização `560 dp` + `insets.bottom`)
- [x] **T009** Atualizar `src/view/components/quizAnswerModal.tsx`, `confirmModal.tsx`, `cidadeDormePlayersModal.tsx`, `turnCountdownOverlay.tsx` e `welcomeSplashOverlay.tsx`

## Fase 3: Padronização das 13 Telas (`src/view/*.tsx`)

- [x] **T010** Atualizar abas e entrada: `welcome.tsx`, `index.tsx`, `teams.tsx`, `scoreboard.tsx`
- [x] **T011** Atualizar jogos 1 celular: `mimica.tsx`, `quiz.tsx`, `forca.tsx`, `versiculo.tsx`, `quem-sou-eu.tsx`, `termometro.tsx`
- [x] **T012** Atualizar jogos multiplayer: `adedonha.tsx`, `cidade-dorme.tsx`, `desenho.tsx`

## Fase 4: Testes e Verificação Final

- [x] **T013** Atualizar `tests/components/rootLayoutTransitions.test.tsx` e criar `tests/components/safeAreaAndCentering.test.tsx`
- [x] **T014** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest --passWithNoTests`) com **0 violações**
