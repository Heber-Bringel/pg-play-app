# ✅ Lista de Tarefas (`tasks.md`): Validação Automática de Palavras Repetidas na Apuração da Adedonha

- **Input:** `specs/079-uc08-adedonha-repeticao-automatica/spec.md` e `specs/079-uc08-adedonha-repeticao-automatica/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `tests` → `viewmodel` → `view` → `docs`)
- **Receitas do Harness:** `/nova-funcionalidade`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/` e tipos do Worker)
*Objetivo: Atualizar o tipo de veredito binário e o contrato do serviço sem depender de camadas externas.*

- [x] **T001** Alterar `AdedonhaTallyVerdict` para `'valid' | 'invalid'` em `src/model/entities/multiplayerSession.ts` (mantendo `AdedonhaSubmissionStatus`) e alinhar `cloudflare/realtime-signaling/src/roomTypes.ts`
- [x] **T002** Atualizar a assinatura de `judgeSubmission` em `src/model/services/iAdedonhaRoomService.ts` para `(roomId: string, submissionId: string, verdict: AdedonhaTallyVerdict) => Promise<AdedonhaRoom>` (removendo `points`)

---

## Fase 2: Infraestrutura Offline e Worker Cloudflare (`src/infra/` e `cloudflare/`)
*Objetivo: Implementar a detecção de duplicidade e o recálculo automático em cascata na coluna/rodada.*

- [x] **T003** Atualizar `judgeSubmission` em `cloudflare/realtime-signaling/src/adedonhaEngine.ts` e a chamada em `cloudflare/realtime-signaling/src/multiplayerRoomDO.ts` para aceitar `'valid' | 'invalid'`, rejeitar validação de resposta em branco, recalcular `unique (+10)` vs `repeated (+5)` entre todas as respostas válidas da mesma `(roundNumber, columnName)` e atualizar `players`
- [x] **T004** Replicar o mesmo recálculo automático em cascata e proteção de resposta em branco em `src/infra/services/memoryMultiplayerRoomService.ts`
- [x] **T005** Atualizar `judgeSubmission` em `src/infra/services/cloudflareMultiplayerRoomService.ts` para enviar apenas `{ submissionId, verdict }`

---

## Fase 3: Caso de Uso (`src/usecase/`)
*Objetivo: Validar entradas/respostas em branco, delegar julgamento binário e oferecer prévia otimista pura.*

- [x] **T006** Atualizar `IAdedonhaUseCases` (`src/usecase/iAdedonhaUseCases.ts`) e `AdedonhaUseCases` (`src/usecase/adedonhaUseCases.ts`) com `judgeSubmission(roomId, submissionId, verdict)` e o método puro `previewJudgeSubmission(room, submissionId, verdict)`

---

## Fase 4: Testes Unitários da Regra de Negócio (`tests/unit/`)
*Objetivo: Garantir cobertura do recálculo automático no UseCase, MemoryService e Worker antes da UI.*

- [x] **T007** Atualizar e ampliar `tests/unit/adedonhaUseCases.test.ts` e `tests/unit/cloudflareRoomEngines.test.ts` cobrindo normalização (acentos/maiúsculas/espaços), promoção `Repetida` → `Única`, rebaixamento `Única` → `Repetida`, 3+ duplicatas, isolamento de coluna/rodada e rejeição de resposta em branco

---

## Fase 5: Apresentação e Documentação (`src/viewmodel/`, `src/view/`, `docs/`, `tests/`)
*Objetivo: Atualizar ViewModel, simplificar controles da apuração na View, atualizar docs do RF23 e cobrir com testes.*

- [x] **T008** Atualizar `handleJudgeSubmission` em `src/viewmodel/useAdedonhaViewModel.ts` para usar `useCase.previewJudgeSubmission(...)`
- [x] **T009** Atualizar `src/view/components/adedonhaTallySection.tsx` para exibir apenas os chips `Válida` e `Inválida` (com `Válida` desabilitado em resposta em branco) e manter a tag de status calculado (`Única (+10 pts)`, `Repetida (+5 pts)`, `Inválida (0 pts)`)
- [x] **T010** Atualizar `RF23`/`UC08` em `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/adedonha-biblica.md`
- [x] **T011** Atualizar testes em `tests/hooks/useAdedonhaViewModel.test.ts`, `tests/mocks/adedonhaScreen.mock.test.tsx` e `tests/components.test.tsx` (removendo referências a `Repetida (+5)` como botão e validando `Válida`/`Inválida`)

---

## Fase 6: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM Sofisticado antes do commit/PR.*

- [x] **T012** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit`, `jest --passWithNoTests`) e confirmar **0 violações**
- [ ] **T013** Realizar commits convencionais por camada e abrir Pull Request vinculado à Issue `#217` (`/commit-e-pr`)
