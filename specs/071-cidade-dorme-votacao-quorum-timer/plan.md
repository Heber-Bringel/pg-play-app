# Plano Técnico: Votação do Cidade Dorme com Confirmação Parcial, Timer e Aviso de Debate Encerrado

- **Feature**: `071-cidade-dorme-votacao-quorum-timer`
- **Spec**: `specs/071-cidade-dorme-votacao-quorum-timer/spec.md`
- **Issue**: `#192`

---

## 1. Constitution Check

- [x] **Artigo I (SDD)**: Workspace criado via `npm run spec:new -- cidade-dorme-votacao-quorum-timer`; `spec.md`, `plan.md` e `tasks.md` preenchidos antes de editar `src/` ou `tests/`.
- [x] **Artigo II (MVVM 7 Camadas)**:
  - `model/`: constante pura `CIDADE_DORME_VOTING_SECONDS = 45`;
  - `usecase/`: regra de detecção de debate encerrado antecipadamente e cálculo de `phaseEndsAt` em `startVotingPhase`;
  - `viewmodel/`: `useCidadeDormePhaseTimerViewModel` inclui `'day_voting'` no cronômetro regressivo sincronizado com `phaseEndsAt`;
  - `view/`: `CidadeDormeDaySection` apenas renderiza `ExpressiveTimer`, banner informativo de `narratorCaption`, card de pendentes (`ExpressiveTag`) e `ConfirmModal` para apuração parcial.
- [x] **Artigo III (Design System)**: Reaproveitamento exclusivo de `ExpressiveTimer`, `ExpressiveTag`, `ConfirmModal`, `MaterialCommunityIcons` e tokens de `@/view/theme` via `useTheme()`.
- [x] **Artigo IV (Verificação)**: Testes unitários, de hook e de componente + `npm run check` obrigatórios antes do PR.
- [x] **Artigo V (Governança Git)**: Branch `fix/192-cidade-dorme-votacao-quorum-timer`, commits convencionais e PR vinculando `Closes #192`.

---

## 2. Mapeamento nas 7 Camadas

### `src/model/`
- `src/model/entities/multiplayerSession.ts`:
  - Exportar `export const CIDADE_DORME_VOTING_SECONDS = 45;`.

### `src/usecase/`
- `src/usecase/cidadeDormeUseCases.ts`:
  - Importar `CIDADE_DORME_VOTING_SECONDS` de `@/model/entities/multiplayerSession`.
  - Em `startVotingPhase(roomId)`:
    - Verificar se o debate foi encerrado antecipadamente (`const isEarlyEnd = Boolean(room.phaseEndsAt && Date.parse(room.phaseEndsAt) > this.now() + 1000);`).
    - Definir `caption`:
      - Se `isEarlyEnd`: `'O Moderador encerrou o debate antecipadamente. Votem pelo celular em quem vocês acreditam ser o Assassino.'`
      - Caso contrário: `'O tempo de discussão acabou! Agora, votem pelo celular em quem vocês acreditam ser o Assassino.'`
    - Salvar a sala com `phaseEndsAt: this.computePhaseEndsAt(CIDADE_DORME_VOTING_SECONDS)`.

### `src/viewmodel/`
- `src/viewmodel/useCidadeDormePhaseTimerViewModel.ts`:
  - Importar `CIDADE_DORME_VOTING_SECONDS` de `@/model/entities/multiplayerSession`.
  - Em `getPhaseDurationSeconds(room)`: retornar `CIDADE_DORME_VOTING_SECONDS` quando `room.phase === 'day_voting'`.
  - Incluir `room.phase === 'day_voting'` em `isTimedPhase` no `useEffect` do cronômetro regressivo para atualizar `secondsRemaining` a partir de `phaseEndsAt`.

### `src/view/`
- `src/view/components/cidadeDormeDaySection.tsx`:
  - Na fase `day_voting`:
    - Exibir `<ExpressiveTimer secondsRemaining={secondsRemaining} reduceMotion={reduceMotion} />` no topo da seção (tanto para vivos quanto para espectadores).
    - Exibir banner informativo (`banner.info.*`, ícone `information-outline`) com `room.narratorCaption` quando `room.narratorCaption` estiver presente (comunicando claramente o encerramento antecipado do debate pelo Moderador).
    - Calcular `missingVoters = alivePlayers.filter((p) => !p.hasVoted && !room.votesByPlayerId[p.id])`.
    - Exibir card de acompanhamento da votação (*"Acompanhamento da Votação"* · `N/M votos`) listando `missingVoters` em `<ExpressiveTag tone="neutral" icon="clock-outline" />` (ou `<ExpressiveTag label="Todos os jogadores votaram!" tone="success" icon="check-circle-outline" />` quando `missingVoters.length === 0`).
    - Para o Moderador, ao tocar em **"Apurar Votos (N/M)"**:
      - Se `missingVoters.length === 0`: chamar `void onTallyVotes()` diretamente.
      - Se `missingVoters.length > 0`: abrir `<ConfirmModal>` com título `Apurar com ${totalVotesCast}/${alivePlayers.length} votos?`, descrição listando a quantidade e os nomes dos jogadores pendentes, `cancelLabel="Continuar votação"` e `confirmLabel="Apurar agora"`.

### `src/app/`, `src/infra/`, `src/di/`
- Sem alterações necessárias.

---

## 3. Plano de Testes

- `tests/unit/cidadeDormeUseCases.test.ts`:
  - `startVotingPhase` define `phaseEndsAt` de `45 s` e usa `narratorCaption` de encerramento antecipado quando `phaseEndsAt` do debate ainda estava no futuro.
- `tests/hooks/useCidadeDormeSubViewModels.test.ts`:
  - `computeSecondsRemaining` e cronômetro em `day_voting` usam `CIDADE_DORME_VOTING_SECONDS` (`45 s`).
- `tests/components/cidadeDormeVotingGuard.test.tsx` *(novo)*:
  - Exibe `<ExpressiveTimer />`, aviso de debate encerrado antecipadamente e nomes de quem falta votar sem vazar escolhas;
  - Ao tocar em **"Apurar Votos"** com votação parcial, abre `ConfirmModal` (`"Apurar com 2/5 votos?"`), cancela sem chamar `onTallyVotes` em **"Continuar votação"** e confirma chamando `onTallyVotes` em **"Apurar agora"**;
  - Quando todos os vivos votaram, **"Apurar Votos"** chama `onTallyVotes` diretamente sem abrir modal.

---

## 4. Revisão da implementação (08/12/2026)

A primeira versão calculava na View quem faltava votar, decidia quando pedir confirmação e detectava o debate encerrado antes do tempo procurando a palavra "antecipadamente" na legenda do narrador. Isso violava as Regras de Ouro 3 e 6 (a View só renderiza; regras ficam no Use Case). Correção, de dentro para fora:

- `model/`: `CIDADE_DORME_EARLY_DEBATE_END_CAPTION` (legenda exata) e o tipo `CidadeDormeVotingProgress` (`votesCast`, `aliveCount`, `missingVoters`, `isComplete`, sem os alvos dos votos).
- `usecase/`: `getVotingProgress(room)` (conta só os vivos; um voto vale por `hasVoted` ou pelo mapa de votos) e `isDebateEndedEarly(room)` (compara com a legenda exata).
- `viewmodel/`: estado `votingProgress`, `isDebateEndedEarly`, `isVotingTimeUp` e `confirmingPartialTally`; ações `handleRequestTallyVotes` (com votos faltando abre a confirmação, senão apura), `handleCancelPartialTally` e `handleConfirmPartialTally`. A confirmação fecha sozinha ao sair da `day_voting`.
- `view/`: `CidadeDormeDaySection` recebe esses valores por props e só desenha. O aviso usa texto próprio ("O Moderador encerrou o debate antes do tempo...") e, com o cronômetro em 00:00, quem não é Moderador vê "O tempo de votação acabou. Aguardando o Moderador apurar os votos." (a votação não fecha sozinha).
- Protótipo: página **19 · Issue #192** do Figma (biblioteca com aviso, card de acompanhamento, etiqueta de pendente e modal; fluxo de 5 telas).

