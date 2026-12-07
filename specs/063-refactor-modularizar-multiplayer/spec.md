# 📋 Especificação de Funcionalidade (`spec.md`): Modularização da Infraestrutura Supabase Multiplayer e da ViewModel do Cidade Dorme

- **Branch da Feature:** `refactor/063-modularizar-multiplayer`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC07` (`RF18–RF20`), `UC08` (`RF21–RF23`), `UC12` (`RF35–RF42`) e atributos de manutenibilidade (`ISO/IEC 25010`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#165`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Modularização da infraestrutura Supabase Multiplayer por jogo e sessão (Prioridade: P1)

Como pessoa desenvolvedora mantendo o modo multiplayer do **PG PLAY**, quero dividir `src/infra/services/supabaseMultiplayerRoomService.ts` (4.151 linhas) em serviços concretos especializados por domínio/jogo (`SupabaseMultiplayerSessionService`, `SupabaseAdedonhaRoomService`, `SupabaseCidadeDormeRoomService`, `SupabaseDesenhoRoomService`) orquestrados pela fachada `SupabaseMultiplayerRoomService`, sem alterar o contrato `IMultiplayerRoomService` nem as regras de isolamento de infraestrutura.

**Por que esta prioridade:** O monolito de 4.151 linhas concentra autenticação anônima, mapeamentos Postgres, RPCs, Supabase Realtime e Cloudflare Realtime de 3 jogos distintos em um único arquivo, dificultando revisão, manutenção e evolução independente de cada minigame.

**Como testar independentemente:** Instanciar os 4 sub-serviços e a fachada `SupabaseMultiplayerRoomService` com cliente Supabase falso/mockado nos testes em `tests/unit/` e validar que todas as operações de `Adedonha`, `Cidade Dorme`, `Desenho Relâmpago` e sessão anônima preservam o comportamento exato anterior.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário cria ou entra em uma sala multiplayer de `Adedonha`, `Cidade Dorme` ou `Desenho Relâmpago`, **Quando** o método correspondente de `IMultiplayerRoomService` é chamado na fachada `SupabaseMultiplayerRoomService`, **Então** a chamada é delegada ao serviço especializado (`SupabaseAdedonhaRoomService`, `SupabaseCidadeDormeRoomService` ou `SupabaseDesenhoRoomService`) preservando assinaturas, retornos, caches de versão, RPCs, Supabase Realtime e Cloudflare Realtime.
2. **Dado** que o usuário ainda não está autenticado no Supabase, **Quando** qualquer sub-serviço solicita o ID do usuário via `IMultiplayerSessionService`, **Então** `SupabaseMultiplayerSessionService` reutiliza sessão existente ou executa `signInAnonymously()` uma única vez na sessão compartilhada entre os 3 jogos.
3. **Dado** que um `delegateService` é fornecido ao construtor de `SupabaseMultiplayerRoomService`, **Quando** os métodos de `IMultiplayerRoomService` são invocados, **Então** a fachada mantém o encaminhamento ao `delegateService` com o mesmo tratamento de credenciais e erros.

---

### História de Usuário 2 — Modularização do `useCidadeDormeViewModel.ts` por responsabilidade reativa (Prioridade: P1)

Como pessoa desenvolvedora mantendo o jogo **Cidade Dorme (`UC07`)**, quero dividir `src/viewmodel/useCidadeDormeViewModel.ts` (1.284 linhas) em 3 sub-ViewModels coesos (`useCidadeDormeRoomSyncViewModel`, `useCidadeDormeLobbyViewModel`, `useCidadeDormePhaseTimerViewModel`) compostos pelo orquestrador `useCidadeDormeViewModel`, preservando 100% dos tipos exportados (`CidadeDormeState`, `CidadeDormeActions`, `CidadeDormePendingAction`, `CidadeDormeTimelineStepId`, `CidadeDormeTimelineStep`) e do comportamento atual.

**Por que esta prioridade:** `useCidadeDormeViewModel.ts` mistura sincronização de rede/realtime, gerenciamento de lobby e máquina de estados/timers/narração/sigilo em um único hook de 1.284 linhas.

**Como testar independentemente:** Executar os testes de hook em `tests/hooks/useCidadeDormeViewModel.test.ts`, os testes de tela em `tests/mocks/cidadeDormeScreen.mock.test.tsx` e testes unitários focados dos sub-ViewModels garantindo transições idênticas de `[state, actions]`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `CidadeDormeScreen` ou um teste consome `useCidadeDormeViewModel(useCase)`, **Quando** o jogador cria/entra em sala, configura regras, inicia partida, executa ações noturnas, debate ou vota, **Então** o hook retorna exatamente a tupla `[CidadeDormeState, CidadeDormeActions]` com comportamento idêntico ao anterior.
2. **Dado** que uma fase temporizada (`night_*` ou `day_debate`) está ativa, **Quando** o relógio sincronizado com `phaseEndsAt` chega a `00:00`, **Então** `useCidadeDormePhaseTimerViewModel` dispara o auto-avanço único no anfitrião, aciona o watchdog de releitura caso o evento Realtime atrase e narra apenas uma vez por chave de fase/legenda.
3. **Dado** que o jogador é removido da sala pelo Moderador durante uma sessão ativa, **Quando** `useCidadeDormeRoomSyncViewModel` recebe o snapshot atualizado sem o `activeId` (e diferente do `hostId`), **Então** limpa os estados locais dos sub-ViewModels, solicita `leaveRoom` em best-effort e define o erro `'Você foi removido da sala pelo Moderador.'`.

---

### História de Usuário 3 — Compatibilidade total com Harness MVVM e suíte de testes (Prioridade: P2)

Como equipe de engenharia do **PG PLAY**, quero que toda a modularização respeite integralmente `scripts/check-arquitetura.mjs` sem alterar nenhuma regra do verificador, passando `npm run check` com 0 violações e mantendo todos os testes e a cobertura verde.

**Por que esta prioridade:** Garante que a refatoração não introduza desvios arquiteturais (`DI-ISOLAMENTO-INFRA`, `INFRA-IMPLEMENTS`, `VIEWMODEL-CONTRATO`) nem regressões silenciosas.

**Como testar independentemente:** Executar `npm run check` e `npm run test:coverage` após concluir a refatoração.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** os novos contratos em `src/model/services/`, as novas classes em `src/infra/services/`, o ajuste em `src/di/container.ts` e os novos sub-ViewModels em `src/viewmodel/`, **Quando** `npm run check` é executado, **Então** `check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest` passam com **0 violações e 0 erros**.

---

### Casos de Borda (Edge Cases)

- **Sessão anônima compartilhada entre jogos:** `ensureAuthenticatedUserId()` é chamado em um sub-serviço (ex.: Adedonha) e reutilizado nos demais (Cidade Dorme / Desenho) sem repetir `signInAnonymously()`.
- **Credenciais ausentes (lazy `AuthError`):** instanciar `SupabaseMultiplayerSessionService` ou `SupabaseMultiplayerRoomService` com URL/chave vazias não lança erro no construtor; apenas métodos operacionais lançam `AuthError` com `{ code: 'AUTH' }`.
- **Desmontagem durante timers/áudio ativos:** ao desmontar `useCidadeDormeViewModel` ou acionar `handleExitArena`, todos os `setTimeout` / `setInterval` registrados são limpos e `stopNarratorAudio()` é chamado sem atualizar estado após unmount.
- **Snapshot fora de ordem (`version`):** `acceptRoomSnapshot` descarta snapshots com `version < lastVersionRef.current` para a mesma sala, evitando regressão visual de fase.
- **Modo offline (`MemoryMultiplayerRoomService`):** quando `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` estão ausentes, `src/di/container.ts` continua utilizando `MemoryMultiplayerRoomService` sem impacto.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais / Estruturais (`RF`)
- **`RF-01`**: Extrair contratos segregados em `src/model/services/` (`IMultiplayerSessionService`, `IAdedonhaRoomService`, `ICidadeDormeRoomService`, `IDesenhoRoomService`) e compor `IMultiplayerRoomService` mantendo retrocompatibilidade total.
- **`RF-02`**: Modularizar `src/infra/services/supabaseMultiplayerRoomService.ts` em `SupabaseMultiplayerSessionService`, `SupabaseAdedonhaRoomService`, `SupabaseCidadeDormeRoomService`, `SupabaseDesenhoRoomService` e fachada `SupabaseMultiplayerRoomService`, cada um usando `implements I...Service` sem importar `@/infra/*` fora de `src/di/container.ts`.
- **`RF-03`**: Modularizar `src/viewmodel/useCidadeDormeViewModel.ts` em `useCidadeDormeRoomSyncViewModel`, `useCidadeDormeLobbyViewModel`, `useCidadeDormePhaseTimerViewModel` e orquestrador `useCidadeDormeViewModel`, seguindo o contrato `[XState, XActions]` em cada arquivo.
- **`RF-04`**: Preservar integralmente `src/view/`, `src/app/` e `src/usecase/` sem alterações de regras de negócio ou interface visual.

### Contratos de Domínio Envolvidos (`src/model/services/`)
- **`IMultiplayerSessionService`**: autenticação anônima, rotação de usuário, cache do ID autenticado, obtenção de cliente e validação de credenciais.
- **`IAdedonhaRoomService`**: operações de sala, colunas, configuração, roleta, submissões, STOP, apuração e dúvidas de Adedonha Bíblica (`UC08`).
- **`ICidadeDormeRoomService`**: operações de sala, papéis, pronto, ações noturnas, amanhecer, votos e apuração de Cidade Dorme (`UC07`).
- **`IDesenhoRoomService`**: operações de sala, turno de desenho, traços/deltas, palpites e encerramento de Desenho Relâmpago (`UC12`).
- **`IMultiplayerRoomService`**: união retrocompatível dos contratos acima mais `getLocalPlayerId(roomId?: string)`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Preservação de Comportamento e UX/IHC)**: Nenhuma alteração visual, textual ou de acessibilidade em `src/view/` e `src/app/`; fluxos de `Adedonha`, `Cidade Dorme` e `Desenho Relâmpago` permanecem idênticos para o usuário final.
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações** e **0 alterações** em `scripts/check-arquitetura.mjs`.
- **`CS-03` (Manutenibilidade e Cobertura)**: `supabaseMultiplayerRoomService.ts` reduzido a fachada enxuta (~160–220 linhas) e `useCidadeDormeViewModel.ts` reduzido a orquestrador coeso (~250–350 linhas), mantendo cobertura global `>= 80%`.
