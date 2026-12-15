# ✅ Lista de Tarefas (`tasks.md`): Animações, Transições e Sons da Adedonha

- **Input:** `specs/081-feat-adedonha-animacoes-transicoes-sons/spec.md` e `specs/081-feat-adedonha-animacoes-transicoes-sons/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `usecase` → `tests/unit` → `viewmodel` → `view/components` → `view/adedonha.tsx` → `tests/components` & `tests/hooks` → `npm run check`)
- **Receitas do Harness:** `/nova-funcionalidade`, `/nova-tela`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Definir os tipos puros para resumo por rodada e variação de posição sem dependências externas.*

- [x] **T001** Definir `AdedonhaPlayerRoundSummary` em `src/model/entities/multiplayerSession.ts`

---

## Fase 2: Casos de Uso (`src/usecase/`)
*Objetivo: Calcular ranking/deltas/empate da rodada e expor feedback sonoro e háptico dedicado aos momentos da Adedonha.*

- [x] **T002** Implementar `getRoundStandings(room)` em `src/usecase/iAdedonhaUseCases.ts` e `src/usecase/adedonhaUseCases.ts`
- [x] **T003** Implementar `notifyAdedonhaStop`, `notifyAdedonhaStopTick` e `notifyAdedonhaVictory` em `src/usecase/iGameFeedbackUseCases.ts` e `src/usecase/gameFeedbackUseCases.ts`

---

## Fase 3: Testes Unitários da Regra de Negócio (`tests/unit/`)
*Objetivo: Validar cálculos de ranking/empate e disparos de som/vibração isoladamente.*

- [x] **T004** Adicionar testes em `tests/unit/adedonhaUseCases.test.ts` e `tests/unit/gameFeedbackUseCases.test.ts` cobrindo `getRoundStandings` e os novos métodos de feedback da Adedonha

---

## Fase 4: ViewModel (`src/viewmodel/`)
*Objetivo: Conectar cálculos e eventos sonoros/táteis ao ciclo de fases da Adedonha.*

- [x] **T005** Atualizar `src/viewmodel/useAdedonhaViewModel.ts` para expor `roundStandings`, `hasTie`, `lastJoinedPlayerName` e acionar `notifyAdedonhaStop`, `notifyAdedonhaStopTick` (últimos 3 s) e `notifyAdedonhaVictory` respeitando `reduceMotion`

---

## Fase 5: Apresentação — Componentes e Tela (`src/view/`)
*Objetivo: Implementar celebração, grito distinto, apuração escalonada com rodapé fixo, lobby vivo e transições entre fases usando apenas tokens de `@/view/theme`.*

- [x] **T006** Criar `src/view/components/adedonhaPodiumCelebration.tsx` (confete determinístico respeitando `reduceMotion`)
- [x] **T007** Atualizar `src/view/components/adedonhaSummarySection.tsx` (revelação escalonada `3º → 2º → 1º`, count-up, delta da rodada, subida/queda, critério de desempate e mensagem para último colocado)
- [x] **T008** Criar `src/view/components/adedonhaStopOverlay.tsx` e atualizar `src/view/components/adedonhaFillingSection.tsx` (escurecimento com bloqueio imediato dos campos, placa octogonal vermelha `STOP! ADEDONHA!` com linhas de impacto/confetes, identificação do autor, contador `"Contando as respostas... Encerramento em 00:0X"`, barra decrescente de 5 s, pulso e micro-indicador visual de som)
- [x] **T009** Atualizar `src/view/components/adedonhaTallySection.tsx` e `src/view/components/adedonhaLobbySection.tsx` (entrada escalonada ~120 ms na apuração, suporte a footer externo fixo, toast `"X entrou na sala"` e presença `"Entrando..."`)
- [x] **T010** Atualizar `src/view/adedonha.tsx` com transição curta `fade + slide` nas trocas de fase e rodapé fixo com CTA da apuração

---

## Fase 6: Testes de Apresentação, Verificação e Pull Request
*Objetivo: Cobrir componentes e ViewModel, validar 0 violações no Harness e abrir PR.*

- [x] **T011** Criar `tests/components/adedonhaMoments.test.tsx`, atualizar mocks/hooks (`tests/mocks/adedonhaScreen.mock.test.tsx`, `tests/hooks/useAdedonhaViewModel.test.ts`) e executar `npm run check` com **0 violações**
- [x] **T012** Realizar commits convencionais e abrir Pull Request vinculando `Closes #223` (`/commit-e-pr`)
