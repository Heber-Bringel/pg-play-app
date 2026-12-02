# ✅ Lista de Tarefas (`tasks.md`): ds-feedback-mimica

- **Input:** `specs/033-ds-feedback-mimica/spec.md` e `specs/033-ds-feedback-mimica/plan.md`
- **Issue:** `#90`
- **Ordem de Execução:** `viewmodel` → `tests` → `view` → `tests` → `check` → PR

---

## Fase 1: ViewModel (`src/viewmodel/`)

- [x] **T001** Adicionar `MimicaFeedback`, `MIMICA_FEEDBACK_DURATION_MS`, `lastFeedback` e o temporizador em `useMimicaViewModel.ts` (definir em `handleHit`/`handleSkip`, limpar fora de `playing` e ao desmontar).
- [x] **T002** Cobrir o feedback em `tests/hooks/useMimicaViewModel.test.ts`.

## Fase 2: View (`src/view/`)

- [x] **T003** Criar `src/view/components/feedbackBurst.tsx` (animação + `reduceMotion`).
- [x] **T004** Aplicar cores e `FeedbackBurst` no card da palavra em `src/view/mimica.tsx`.
- [x] **T005** Testes em `tests/components/feedbackBurst.test.tsx` e `tests/mocks/mimicaScreen.mock.test.tsx`.

## Fase 3: Quem Sou Eu? (`UC09`)

- [x] **T007** Adicionar `emphasis="soft"` ao `FeedbackBurst` (+ teste) e trocar o overlay estático de `src/view/quem-sou-eu.tsx` pelo selo animado, usando `QUEM_SOU_EU_FEEDBACK_DURATION_MS`.

## Fase 4: Verificação

- [x] **T006** `npm run check` com 0 violações.
