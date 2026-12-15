# ✅ Lista de Tarefas (`tasks.md`): Remoção de Código Obsoleto

- **Input:** `specs/091-remover-codigo-obsoleto/spec.md` e `plan.md`
- **Ordem:** por ser uma remoção, o código sai de fora para dentro (quem consome sai antes do que é consumido), para o `tsc` não quebrar entre commits.
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`
- **Issue:** `#251`
- **Aprovação humana:** ✅ concedida em 2026-12-15 (escopo aprovado na conversa: 4 remoções e 4 comentários; ampliação com hook do Hub, testes e fluxo E2E aprovada no mesmo dia)

---

## Fase 1: View

- [x] **T001** Remover `src/view/components/themeModeSwitcher.tsx`

## Fase 2: Use Case

- [x] **T002** `src/usecase/cidadeDormeUseCases.ts`: remover `evaluateCidadeDormeWinner` e o import `CidadeDormeAlignment`, se ficar sem uso
- [x] **T003** `src/usecase/desenhoUseCases.ts`: remover `DESENHO_THEME_REVEAL_SECONDS`

## Fase 3: Model

- [x] **T004** `src/model/entities/contentPack.ts`: remover o tipo `ContentPackCategory`
- [x] **T005** `src/model/services/iHapticService.ts` e `iSoundService.ts`: trocar "Versículo" por "Complete a Frase" nos comentários

## Fase 4: Hook do Hub e testes (escopo ampliado em 2026-12-15)

- [x] **T006** `tests/hooks/useHubViewModel.test.ts` e `tests/mocks/hubScreen.mock.test.tsx`: tirar busca, líder, contagens e `handleOpenTeams`/`handleOpenScoreboard`; o caso `#187` passa a filtrar pela modalidade
- [x] **T007** `src/viewmodel/useHubViewModel.ts`: remover os 4 campos, as 3 ações e a leitura do placar; carga com uma chamada a `listMinigames`
- [x] **T008** `tests/hooks/gameFeedback.viewmodels.test.ts`: comentário "Versículo" → "Complete a Frase"
- [x] **T009** `e2e/flows/02-partida-quiz-ate-placar-steps.yaml`: "Parâmetros da Partida" → "Regras da Partida"

## Fase 5: Verificação e entrega

- [x] **T010** Busca final (`CS-01`, `CS-02`, `CS-04`, `CS-05`) e `npm run check` com 0 violações
- [x] **T011** Commits convencionais por camada e PR para `develop` via `/commit-e-pr` (`Closes #251`)
