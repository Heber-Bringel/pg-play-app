# ✅ Lista de Tarefas (`tasks.md`): Adedonha — pacote padrão neutro

- **Input:** `specs/085-uc08-adedonha-pacote-padrao/spec.md` e `plan.md`
- **Receitas do Harness:** `/nova-funcionalidade`, `/revisar-arquitetura`, `/commit-e-pr`
- **Issue:** `#234` · **Aprovação humana:** ✅ concedida em 2026-12-14

---

## Fase 1: Testes (devem falhar primeiro)

- [x] **T001** `adedonhaUseCases.test.ts`: padrão neutro, partida só bíblica preservada e respostas simuladas
- [x] **T002** `cloudflareRoomEngines.test.ts`: padrão do servidor e pacotes recebidos por quem entra na sala
- [x] **T003** `useAdedonhaViewModel.test.ts`: pacotes e sugestões iniciais neutros

## Fase 2: Domínio e Infraestrutura

- [x] **T004** `multiplayerSession.ts`: `DEFAULT_ADEDONHA_PACKS`
- [x] **T005** `memoryMultiplayerRoomService.ts`: padrão da sala e respostas simuladas
- [x] **T006** Worker: `adedonhaEngine.ts` e `roomTypes.ts` (sem publicar)

## Fase 3: Use Case, ViewModel e View

- [x] **T007** `adedonhaUseCases.ts`: ordem, padrão, mensagens e renomeações
- [x] **T008** `useAdedonhaViewModel.ts`: padrão do domínio
- [x] **T009** `adedonhaLobbySection.tsx`: ordem dos chips e fim do padrão próprio

## Fase 4: Verificação e entrega

- [x] **T010** Ajustar os testes que dependem da sala padrão e anotar na spec 059 a mudança do padrão
- [x] **T011** `npm run check` com 0 violações
- [x] **T012** Commits por camada e PR para `develop` via `/commit-e-pr` (`Closes #234`), com os três colegas como revisores
