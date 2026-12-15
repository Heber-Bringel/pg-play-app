# 🏗️ Plano de Correção (`plan.md`): fix-cidade-dorme-texto-apuracao

- **Branch:** `fix/070-cidade-dorme-texto-apuracao`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/070-fix-cidade-dorme-texto-apuracao/spec.md`
- **Issue vinculada:** `#199`

---

## Mapeamento de Arquivos

- `src/viewmodel/useCidadeDormeViewModel.ts` — `formatCidadeDormeVoteOutcome` + `voteOutcomeSummary` em `CidadeDormeState`.
- `src/view/components/cidadeDormeDaySection.tsx` — prop opcional `voteOutcomeSummary?: string | null` substituindo o texto genérico.
- `src/view/cidade-dorme.tsx` — repassar `state.voteOutcomeSummary` para `CidadeDormeDaySection`.
- `tests/hooks/useCidadeDormeViewModel.test.ts` e `tests/mocks/cidadeDormeScreen.mock.test.tsx` — testes de regressão.
