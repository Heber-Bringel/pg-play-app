# ✅ Lista de Tarefas (`tasks.md`): Catálogo e dados padrão neutros

- **Input:** `specs/084-uc02-catalogo-neutro/spec.md` e `plan.md`
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`
- **Issue:** `#233` · **Aprovação humana:** ✅ concedida em 2026-12-14

Sem mudanças em `model`, `di` e `app`.

---

## Fase 1: Testes (devem falhar primeiro)

- [x] **T001** `pgPlayUseCases.hub.test.ts`: títulos e descrições sem termos religiosos; busca "BIBLICA" preservada
- [x] **T002** `asyncStorageTeamDataSource.test.ts`: padrão neutro em instalação nova e equipes antigas intactas

## Fase 2: Infraestrutura

- [x] **T003** `memoryGameCatalogDataSource.ts`: títulos, descrições e `themes`
- [x] **T004** `memoryTeamDataSource.ts` e `asyncStorageTeamDataSource.ts`: `DEFAULT_TEAMS`
- [x] **T005** `memoryMultiplayerRoomService.ts` e comentário em `cloudflareMultiplayerRoomService.ts`
- [x] **T006** Worker `multiplayerRoomDO.ts`: rótulo e mensagem (sem publicar)

## Fase 3: Use Case, ViewModel e View

- [x] **T007** `versiculoUseCases.ts` e comentário em `iGameFeedbackUseCases.ts`
- [x] **T008** `useAdedonhaViewModel.ts` e `useVersiculoViewModel.ts`
- [x] **T009** `adedonha.tsx`, `versiculo.tsx`, `teams.tsx` e `adedonhaLobbySection.tsx`

## Fase 4: Verificação e entrega

- [x] **T010** Ajustar os testes que dependem dos textos ou equipes padrão e o fluxo `e2e/flows/01`
- [x] **T011** Busca final (`CS-01`) e `npm run check` com 0 violações
- [x] **T012** Commits por camada e PR para `develop` via `/commit-e-pr` (`Closes #233`)
