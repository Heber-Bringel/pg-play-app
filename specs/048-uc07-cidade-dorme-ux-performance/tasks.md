# ✅ Lista de Tarefas (`tasks.md`): Redesign UX/UI e Otimização de Latência Multiplayer do Cidade Dorme

- **Input:** `specs/048-uc07-cidade-dorme-ux-performance/spec.md` e `specs/048-uc07-cidade-dorme-ux-performance/plan.md`
- **Issue vinculada:** `#134`
- **Ordem de Execução Obrigatória:** De dentro para fora (`supabase/model` → `infra` → `usecase` → `tests` → `viewmodel` → `view` → `check/PR`)
- **Protótipo base (Figma):** `pg-play-app` · Página `08 · Cidade Dorme · Redesign UX & Performance` (**Opção B** aprovada nas telas `06` e `07`)

---

## Fase 1: Banco de Dados (`supabase/migrations/`) e Domínio (`src/model/`)

- [x] **T001** Criar `supabase/migrations/009_cidade_dorme_perf_rpcs.sql` com `cidade_dorme_get_snapshot(p_room_id)` (1 único roundtrip SQL preservando `auth.uid()` e `RNF11`), `cidade_dorme_update_config`, `cidade_dorme_advance_phase` e `cidade_dorme_remove_player` (eliminando loops N+1 em `room_players`).
- [x] **T002** Validar `src/model/services/iMultiplayerRoomService.ts` e `src/model/entities/multiplayerSession.ts` garantindo compatibilidade total sem termos proibidos (`Repository`/`Connector`).

---

## Fase 2: Infraestrutura (`src/infra/`)

- [x] **T003** Otimizar `getCidadeDormeRoom` em `src/infra/services/supabaseMultiplayerRoomService.ts` para usar `cidade_dorme_get_snapshot` com fallback paralelo via `Promise.all` (eliminando as 4–5 queries sequenciais).
- [x] **T004** Substituir o loop N+1 de `saveCidadeDormeRoom` e as deleções redundantes de `startCidadeDormeMatch` em `src/infra/services/supabaseMultiplayerRoomService.ts` usando as RPCs atômicas da Migration `009` (com fallback seguro).
- [x] **T005** Implementar cache local (`cidadeDormeRoomCache`), *version-gating* (`incomingVersion <= cached.version`), **debounce de `150 ms`** e broadcast com `{ roomId, version, phase }` em `subscribeToCidadeDormeRoom` no `SupabaseMultiplayerRoomService`.
- [x] **T006** Aplicar ganhos transversais na Adedonha (`fetchRawRoomState` com `Promise.all`, paralelismo em `recalculateAndPersistScores` e debounce/version-gating em `subscribeToRoom`) e pré-aquecer `cachedVoices` no `ExpoSpeechNarratorAudioService`.
- [x] **T007** Confirmar paridade offline em `src/infra/services/memoryMultiplayerRoomService.ts`.

---

## Fase 3: Caso de Uso (`src/usecase/`)

- [x] **T008** Refatorar `src/usecase/cidadeDormeUseCases.ts` removendo `GET`s pré-RPC redundantes nas ações já validadas pelo Postgres e removendo `await speakIfHost()` de antes das escritas no banco (evitando travamento de rede e fala duplicada).

---

## Fase 4: Testes de Infraestrutura e Regras de Negócio (`tests/unit/`)

- [x] **T009** Atualizar e expandir `tests/unit/supabaseMultiplayerRoomService.test.ts` cobrindo snapshot paralelo/RPC, debounce + version-gating no Realtime, remoção do loop N+1 e fallback.
- [x] **T010** Atualizar `tests/unit/cidadeDormeUseCases.test.ts` garantindo todas as validações (`ValidationError`), isolamento `RNF11` e transições sem bloqueio por áudio.

---

## Fase 5: Apresentação — ViewModel, Views e Testes de UI (`src/viewmodel/`, `src/view/`, `tests/`)

- [x] **T011** Evoluir `src/viewmodel/useCidadeDormeViewModel.ts` adicionando `pendingAction`, atualização otimista (`0 ms`) com *rollback* em `DomainError`, e controle dos modais (`isPlayersModalVisible`, `isLobbySettingsOpen`).
- [x] **T012** Atualizar e expandir `tests/hooks/useCidadeDormeViewModel.test.ts` cobrindo `pendingAction`, UI otimista, *rollback* e modais.
- [x] **T013** Criar `src/view/components/cidadeDormePlayersModal.tsx` (modal central no padrão `ConfirmModal`, tokens de `useTheme()`, sem cores literais nem números mágicos).
- [x] **T014** Redesenhar `src/view/cidade-dorme.tsx` (novo `TopBar` com 4 dots de progresso + chip `"X vivos"` abrindo o modal de jogadores; remover `CidadeDormePhaseTimeline` e `CidadeDormeCityPanel` fixos).
- [x] **T015** Redesenhar `cidadeDormeEntrySection.tsx` (`02`: sem `"Realtime Ativo"` nem `GameCard` duplicado), `cidadeDormeLobbySection.tsx` (`03`/`03b`: PIN Hero + Copiar, voz sem `"(RF19)"`, parâmetros no ícone ⚙) e `cidadeDormeRoleSection.tsx` (`04`/`05`: palco único sem rolagem).
- [x] **T016** Redesenhar `cidadeDormeNightSection.tsx` (`06`/`07`/`08` seguindo **Opção B** aprovada no Figma: legenda fixa no topo + `ExpressiveTimer` no topo interno do card principal) e `cidadeDormeDaySection.tsx` (`09`–`12`: Boletim único, barra fina na votação, apuração e fim de jogo).
- [x] **T017** Atualizar `tests/components/cidadeDormeVisuals.test.tsx` e `tests/mocks/cidadeDormeScreen.mock.test.tsx` cobrindo o novo fluxo completo, **Opção B** na Noite e Modal de Jogadores.

---

## Fase 6: Verificação Final e Entrega

- [x] **T018** Executar `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) garantindo **0 violações** e realizar commits convencionais incrementais (separando commits de testes conforme `CONTRIBUTING.md`) vinculados a `Closes #134`.
