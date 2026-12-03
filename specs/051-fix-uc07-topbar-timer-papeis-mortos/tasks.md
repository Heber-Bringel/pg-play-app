# ✅ Lista de Tarefas (`tasks.md`): Correções de TopBar, Timer Noturno e Papéis Eliminados no Cidade Dorme

- **Input:** `specs/051-fix-uc07-topbar-timer-papeis-mortos/spec.md` e `specs/051-fix-uc07-topbar-timer-papeis-mortos/plan.md`
- **Issue vinculada:** `#145`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `design-system` / `view` → `viewmodel` → `tests` → `check`)

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Definir o contrato de avanço atômico de turno noturno sem dependências externas.*

- [x] **T001** Adicionar `advanceCidadeDormeNightTurn(roomId, options?)` em `src/model/services/iMultiplayerRoomService.ts` com opções de idempotência (`expectedPhase`, `expectedRound`, `nextTurnEndsAt`, `debateEndsAt`).

---

## Fase 2: Infraestrutura Offline e Supabase (`src/infra/` e `supabase/migrations/`)
*Objetivo: Implementar o avanço atômico noturno com pulo de papéis revelados como mortos tanto offline (`Memory*`) quanto no servidor (`Supabase`), preservando `RNF11`.*

- [x] **T002** Implementar `advanceCidadeDormeNightTurn` em `src/infra/services/memoryMultiplayerRoomService.ts`, calculando o próximo turno vivo quando `revealRoleOnDeath === true`, adaptando a `narratorCaption` sem mencionar papéis pulados e flexibilizando `resolveCidadeDormeDawn` para aceitar qualquer fase noturna válida quando turnos subsequentes foram pulados.
- [x] **T003** Criar `supabase/migrations/011_cidade_dorme_night_turn_rpc.sql` com a RPC `public.cidade_dorme_advance_night_turn` (`FOR UPDATE`, idempotência por `p_expected_phase`/`p_expected_round`, verificação server-side de papéis vivos com `revealRoleOnDeath`, legenda adaptada e resolução direta do amanhecer quando não restar turno noturno) e atualizar `public.cidade_dorme_resolve_dawn` para aceitar resolução ao final de qualquer fase noturna válida.
- [x] **T004** Implementar `advanceCidadeDormeNightTurn` em `src/infra/services/supabaseMultiplayerRoomService.ts` invocando a RPC única e enviando o snapshot no broadcast (`notifyCidadeDormeRoomBroadcast`) também em `resolveCidadeDormeDawn`.

---

## Fase 3: Caso de Uso (`src/usecase/`)
*Objetivo: Orquestrar o avanço noturno em 1 chamada atômica sem travar a UI esperando a síntese de voz.*

- [x] **T005** Atualizar `CidadeDormeUseCases.autoAdvanceNightTurn` e `advanceToDawn` em `src/usecase/cidadeDormeUseCases.ts` para delegar ao `roomService.advanceCidadeDormeNightTurn` e disparar `speakIfHost` de forma não bloqueante ao retorno da transição.

---

## Fase 4: Design System (`design-system/` e `src/view/`)
*Objetivo: Documentar e implementar a variante `compact` dos controles de TopBar mantendo acessibilidade e zero números mágicos.*

- [x] **T006** Atualizar `design-system/02-tokens.md`, `design-system/04-componentes/botao.md`, `design-system/04-componentes/chip.md` e `design-system/05-padroes.md` documentando `size="compact"` com `hitSlop` para alvo mínimo de `48 dp` e o Padrão 5 de TopBar sem colisão.
- [x] **T007** Adicionar os tokens `component.button.compact` e `component.chip.compact` em `src/view/theme.ts` (modos claro e escuro).
- [x] **T008** Adicionar suporte à prop `size?: 'default' | 'compact'` com `hitSlop` e `numberOfLines={1}` em `src/view/components/expressiveButton.tsx` e `src/view/components/expressiveChip.tsx`.

---

## Fase 5: ViewModel e View (`src/viewmodel/` e `src/view/`)
*Objetivo: Eliminar o atraso ao zerar o cronômetro e corrigir a quebra/colisão da TopBar no Cidade Dorme.*

- [x] **T009** Otimizar a precisão do cronômetro e do watchdog em `src/viewmodel/useCidadeDormeViewModel.ts` (timeout exato para `phaseEndsAt - Date.now()`, tick de `250 ms` durante fases cronometradas e `NIGHT_SYNC_WATCHDOG_INTERVAL_MS = 600`).
- [x] **T010** Atualizar a `topBar` em `src/view/cidade-dorme.tsx` aplicando `size="compact"` em `Sair` e no chip `X vivos` / `Votos X/Y`, com `flexShrink: 0` nas laterais, `flex: 1, minWidth: 0` no centro e `numberOfLines={1}` / `adjustsFontSizeToFit` em `topTitle`.

---

## Fase 6: Testes Automatizados (`tests/`)
*Objetivo: Cobrir os 3 pilares da Issue #145 com testes de regressão por categoria.*

- [x] **T011** Atualizar `tests/tokens.test.ts` e `tests/components.test.tsx` cobrindo `button.compact`, `chip.compact`, `size="compact"`, `hitSlop` e `numberOfLines={1}`.
- [x] **T012** Adicionar testes unitários em `tests/unit/cidadeDormeUseCases.test.ts` cobrindo pulo de `anjo` morto, `detetive` morto, ambos mortos indo ao Amanhecer, preservação com `revealRoleOnDeath = false`, ataque na mesma noite, legendas sem citar papel pulado e avanço não bloqueado por áudio.
- [x] **T013** Atualizar `tests/hooks/useCidadeDormeViewModel.test.ts` e `tests/mocks/cidadeDormeScreen.mock.test.tsx` cobrindo avanço imediato em `phaseEndsAt`, watchdog de `600 ms` e TopBar compacta sem quebras.

---

## Fase 7: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM Sofisticado e entregar com rastreabilidade completa.*

- [x] **T014** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest`) e confirmar **0 violações e 0 falhas**.
- [x] **T015** Realizar commits convencionais por camada e abrir Pull Request vinculando `Closes #145` e `specs/051-fix-uc07-topbar-timer-papeis-mortos/`.
