# Tarefas: Votação do Cidade Dorme com Confirmação Parcial, Timer e Aviso de Debate Encerrado

- **Feature**: `071-cidade-dorme-votacao-quorum-timer`
- **Branch**: `fix/192-cidade-dorme-votacao-quorum-timer`
- **Issue**: `#192`

> **Ordem de execução**: de dentro para fora (`model` → `usecase` → `viewmodel` → `view` → `tests` → `check`).
> Aprovado e implementado. A revisão de 08/12/2026 (T008–T012) moveu as regras da View para o Use Case e a ViewModel.

---

## Tarefas

- [x] **T001** (`model`): Exportar `CIDADE_DORME_VOTING_SECONDS = 45` em `src/model/entities/multiplayerSession.ts`.
- [x] **T002** (`usecase`): Atualizar `startVotingPhase` em `src/usecase/cidadeDormeUseCases.ts` para definir `phaseEndsAt` (`45 s`) e diferenciar a `narratorCaption` quando o debate for encerrado antecipadamente.
- [x] **T003** (`viewmodel`): Atualizar `src/viewmodel/useCidadeDormePhaseTimerViewModel.ts` para incluir `day_voting` no cálculo de duração e no cronômetro regressivo.
- [x] **T004** (`view`): Atualizar `src/view/components/cidadeDormeDaySection.tsx` com `<ExpressiveTimer />` na votação, banner de aviso do debate encerrado antecipadamente, card de jogadores pendentes (`ExpressiveTag`, preservando sigilo) e `ConfirmModal` ao tentar apurar votação parcial.
- [x] **T005** (`tests`): Adicionar cobertura em `tests/unit/cidadeDormeUseCases.test.ts` e `tests/hooks/useCidadeDormeSubViewModels.test.ts`.
- [x] **T006** (`tests`): Criar `tests/components/cidadeDormeVotingGuard.test.tsx` cobrindo timer, lista de pendentes sem vazar voto, aviso de debate encerrado antecipadamente e confirmação/bloqueio de apuração parcial.
- [x] **T007** (`verificação`): Executar `npm run check` e `npm test`, garantindo 0 violações de arquitetura/DS e 100% dos testes passando.
- [x] **T008** (`figma`): Prototipar a votação na página 19 do Figma (aviso de debate encerrado, acompanhamento com pendentes/completo, modal de apuração parcial e tempo esgotado).
- [x] **T009** (`model`): `CIDADE_DORME_EARLY_DEBATE_END_CAPTION` e o tipo `CidadeDormeVotingProgress`.
- [x] **T010** (`usecase`): `getVotingProgress` e `isDebateEndedEarly` em `ICidadeDormeUseCases`/`CidadeDormeUseCases`.
- [x] **T011** (`viewmodel` + `view`): estado e ações da confirmação parcial na `useCidadeDormeViewModel`; `CidadeDormeDaySection` só renderiza (sem `useState` nem regra) e avisa quando o tempo da votação acaba.
- [x] **T012** (`tests`): casos de `getVotingProgress`/`isDebateEndedEarly`, fluxo da confirmação e do tempo esgotado na ViewModel, e teste do componente reescrito para o contrato por props.

