# ✅ Lista de Tarefas (`tasks.md`): Duração Adequada, Feedback Explícito de Ação e Aviso de Timeout nos Turnos Noturnos do Cidade Dorme

- **Input:** `specs/072-fix-cidade-dorme-turnos-noturnos/spec.md` e `specs/072-fix-cidade-dorme-turnos-noturnos/plan.md`
- **Issue Vinculada:** `#193` (`Heber-Bringel/pg-play-app#193`)
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra`/`cloudflare` → `usecase` → `tests` unitários → `viewmodel` → `view` → `docs` → `tests` hooks/telas → `npm run check`)
- **Receitas do Harness:** `/revisar-arquitetura`, `/nova-funcionalidade`, `/nova-tela`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Ampliar o tipo canônico de duração dos turnos noturnos sem dependências externas.*

- [x] **T001** Atualizar `CidadeDormeNightTurnDuration` de `15 | 20` para `30 | 45 | 60` em `src/model/entities/multiplayerSession.ts`

---

## Fase 2: Infraestrutura Offline e Cloudflare (`src/infra/` e `cloudflare/`)
*Objetivo: Unificar o tempo padrão noturno em `30s` e a mensagem pública de amanhecer sem vítima escolhida a tempo.*

- [x] **T002** Atualizar o default `nightTurnSeconds: 30` e a legenda de timeout sem ataque (`"Nenhuma vítima foi escolhida a tempo"`) em `resolveCidadeDormeDawnLocked` no arquivo `src/infra/services/memoryMultiplayerRoomService.ts`
- [x] **T003** Espelhar `CidadeDormeNightTurnDuration = 30 | 45 | 60`, o default `nightTurnSeconds: 30` e a legenda de timeout sem ataque em `resolveDawnInternal` nos arquivos `cloudflare/realtime-signaling/src/roomTypes.ts` e `cloudflare/realtime-signaling/src/cidadeDormeEngine.ts`

---

## Fase 3: Caso de Uso (`src/usecase/`)
*Objetivo: Alinhar a validação de regra de negócio das durações permitidas.*

- [x] **T004** Atualizar `CidadeDormeUseCases.updateConfig` em `src/usecase/cidadeDormeUseCases.ts` validando `nightTurnSeconds` contra `[30, 45, 60]` e lançando `ValidationError` amigável para valores inválidos

---

## Fase 4: Testes Unitários da Regra de Negócio (`tests/unit/`)
*Objetivo: Garantir paridade entre UseCase, Memory e Cloudflare antes de alterar a UI.*

- [x] **T005** Atualizar fixtures e adicionar testes unitários das novas durações (`30 | 45 | 60`) e do boletim de amanhecer sem vítima escolhida a tempo em `tests/unit/cidadeDormeUseCases.test.ts`, `tests/unit/cloudflareMultiplayerRoomService.test.ts` e `tests/unit/cloudflareRoomEngines.test.ts`

---

## Fase 5: Apresentação — ViewModel e View (`src/viewmodel/`, `src/view/` e `docs/`)
*Objetivo: Exibir confirmação explícita com auto-ocultação nas ações noturnas e feedback claro de timeout preservando `RNF11`.*

- [x] **T006** Atualizar `src/viewmodel/useCidadeDormePhaseTimerViewModel.ts` e `src/viewmodel/useCidadeDormeViewModel.ts` com inicialização em `30s`, auto-ocultação temporizada (`3s`) para confirmação de Assassino e Anjo (`confirmedNightActionLabel`), ação manual de ocultar e detecção individual de turno expirado sem confirmação (`missedNightActionNotice` + `handleDismissMissedNightActionNotice`)
- [x] **T007** Atualizar `src/view/components/cidadeDormeLobbySection.tsx` (`NIGHT_TURN_OPTIONS = [30, 45, 60]`), `src/view/components/cidadeDormeNightSection.tsx` (card de confirmação explícita com `check-circle` e botão *"Ocultar Agora"*, mantendo `sleepingCard` idêntico para todos conforme `RNF11`), `src/view/components/cidadeDormeDaySection.tsx` (título/texto *"Nenhuma vítima foi escolhida a tempo"* e `FeedbackBanner` individual de timeout) e `src/view/cidade-dorme.tsx`
- [x] **T008** Atualizar a documentação de parâmetros de partida em `docs/jogos/cidade-dorme.md` refletindo `30 s`, `45 s` e `60 s`

---

## Fase 6: Testes de Hooks, Telas e Verificação Final (`tests/` e `npm run check`)
*Objetivo: Cobrir regressão completa sem quebrar a paridade visual `RNF11`.*

- [x] **T009** Atualizar fixtures e adicionar testes de regressão de fluxo noturno completo, confirmação explícita com auto-hide e timeout em `tests/hooks/useCidadeDormeViewModel.test.ts`, `tests/hooks/useCidadeDormeSubViewModels.test.ts`, `tests/components/multiplayerEntryAndLobby.test.tsx` e `tests/mocks/cidadeDormeScreen.mock.test.tsx` (confirmando aprovação do teste de paridade `toJSON()` do `RNF11`)
- [x] **T010** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) confirmando **0 violações**
- [x] **T011** Realizar commits convencionais por camada/categoria de teste e abrir Pull Request vinculado a `Closes #193` seguindo `/commit-e-pr`
