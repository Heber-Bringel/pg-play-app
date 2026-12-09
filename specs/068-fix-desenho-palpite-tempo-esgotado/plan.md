# 🏗️ Plano de Correção (`plan.md`): fix-desenho-palpite-tempo-esgotado

- **Branch:** `fix/068-desenho-palpite-tempo-esgotado`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/068-fix-desenho-palpite-tempo-esgotado/spec.md`
- **Issue vinculada:** `#197`

---

## 1. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: Especificação e tarefas em `specs/068-fix-desenho-palpite-tempo-esgotado/`.
- [x] **Artigo II (MVVM)**: Regras de bloqueio no serviço/engine + ViewModel; View apenas reflete `disabled` e texto informativo.
- [x] **Artigo III (Design System)**: Uso exclusivo de `ExpressiveTextField` e `ExpressiveButton` sem tokens/cores literais.
- [x] **Artigo IV (Testabilidade)**: Cobertura nas 4 camadas (`desenhoEngine`, `MemoryMultiplayerRoomService`, `useDesenhoViewModel`, `DesenhoScreen`).

---

## 2. Mapeamento de Arquivos

- `src/infra/services/memoryMultiplayerRoomService.ts` — validar expiração de `phaseEndsAt` em `submitDesenhoGuess`.
- `cloudflare/realtime-signaling/src/desenhoEngine.ts` — validar expiração de `phaseEndsAt` em `submitDesenhoGuessState`.
- `src/viewmodel/useDesenhoViewModel.ts` — bloquear rascunho e envio em `handleChangeGuessDraft` / `handleSubmitGuess` quando expirado.
- `src/view/desenho.tsx` — desabilitar campo e botão do `guessDock` quando `isTurnTimeExpired`.
- `tests/` — testes de regressão em `tests/mocks/desenhoScreen.mock.test.tsx`, `tests/hooks/useDesenhoViewModel.test.ts`, `tests/unit/cloudflareRoomEngines.test.ts` e `tests/unit/pgPlayUseCases.desenho.test.ts`.
