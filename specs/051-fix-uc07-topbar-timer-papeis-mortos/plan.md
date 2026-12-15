# 🏗️ Plano de Implementação Técnica (`plan.md`): Correções de TopBar, Timer Noturno e Papéis Eliminados no Cidade Dorme

- **Branch:** `fix/051-uc07-topbar-timer-papeis-mortos`
- **Data:** 2026-12-03
- **Especificação de Origem:** `specs/051-fix-uc07-topbar-timer-papeis-mortos/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução ataca os 3 problemas da Issue `#145` mantendo estritamente a separação das 7 camadas do MVVM Sofisticado e os tokens do `PG Play Expressive`:
1. **Design System & TopBar (`design-system/` + `src/view/`):** Introduzir tokens `button.compact` e `chip.compact` em `src/view/theme.ts` (altura visual `40 dp` com `hitSlop` de `4 dp` para preservar `48 dp` de área de toque), expor `size?: 'default' | 'compact'` em `ExpressiveButton` e `ExpressiveChip` (com `numberOfLines={1}`), e ajustar a `topBar` de `src/view/cidade-dorme.tsx` com laterais `flexShrink: 0` e centro `flex: 1, minWidth: 0`.
2. **Timer & Avanço Atômico (`src/viewmodel/` + `src/usecase/` + `src/infra/` + `supabase/`):** Agendar `setTimeout` exato para `phaseEndsAt - Date.now()` com tick responsivo (`250 ms`) e watchdog de `600 ms`, além de substituir os múltiplos roundtrips de `autoAdvanceNightTurn` por uma operação atômica única `advanceCidadeDormeNightTurn` (no `MemoryMultiplayerRoomService` e via nova RPC `cidade_dorme_advance_night_turn` no Supabase) sem bloquear o retorno aguardando `speakIfHost`.
3. **Pulo de Papéis Revelados como Mortos (`src/infra/` + `supabase/` + `src/usecase/`):** Calcular a próxima fase noturna válida pulando papéis sem jogadores vivos quando `config.revealRoleOnDeath === true`, adaptando a `narratorCaption` para não citar papéis pulados e permitindo resolver o Amanhecer diretamente quando não houver mais turnos noturnos ativos — tudo no servidor no caso do Supabase para preservar `RNF11`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF`/`UC` (`UC07`, `RF18–RF20`, `RNF07`, `RNF08`, `RNF10`, `RNF11`).
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` ou `di` (além de `design-system/`, `supabase/migrations/` e `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/cidade-dorme.tsx` permanece com 2 linhas, e toda lógica de timer/avanço fica em `src/viewmodel/`, `src/usecase/` e `src/infra/`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `IMultiplayerRoomService`, `MemoryMultiplayerRoomService` e `SupabaseMultiplayerRoomService`).
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente tokens de `@/view/theme` e componentes de `@/view/components/` (`ExpressiveButton`, `ExpressiveChip`), preservando `48 dp` de alvo mínimo de toque via `hitSlop`.
- [x] **Artigo IV (Testabilidade Offline)**: O método `advanceCidadeDormeNightTurn` possui implementação completa em `MemoryMultiplayerRoomService` além da RPC no Supabase.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

Ordem de alteração de dentro para fora (`model` → `infra` → `usecase` → `design-system` / `view` → `viewmodel` → `tests`):

```text
design-system/
├─ 02-tokens.md                               # Tokens component.button.compact e component.chip.compact
├─ 04-componentes/botao.md                    # Documentar prop size="compact" + hitSlop (alvo 48 dp)
├─ 04-componentes/chip.md                     # Documentar prop size="compact" + hitSlop + linha única
└─ 05-padroes.md                              # Atualizar Padrão 5 (TopBar Centralizada com controles compactos)

supabase/migrations/
└─ 011_cidade_dorme_night_turn_rpc.sql        # RPC cidade_dorme_advance_night_turn (pulo de papéis + RNF11) e atualização de cidade_dorme_resolve_dawn

src/
├─ model/
│  └─ services/iMultiplayerRoomService.ts     # Contrato advanceCidadeDormeNightTurn(roomId, options?)
├─ infra/
│  └─ services/
│     ├─ memoryMultiplayerRoomService.ts      # Implementar advanceCidadeDormeNightTurn e resolveCidadeDormeDawn flexível
│     └─ supabaseMultiplayerRoomService.ts    # Chamar RPC cidade_dorme_advance_night_turn e broadcast com snapshot
├─ usecase/
│  └─ cidadeDormeUseCases.ts                  # Usar advanceCidadeDormeNightTurn em autoAdvanceNightTurn e áudio não bloqueante
├─ viewmodel/
│  └─ useCidadeDormeViewModel.ts              # Timer com timeout exato para phaseEndsAt, tick 250ms e watchdog 600ms
└─ view/
   ├─ theme.ts                                # Tokens button.compact e chip.compact
   ├─ components/
   │  ├─ expressiveButton.tsx                 # Prop size?: 'default' | 'compact' + hitSlop + numberOfLines={1}
   │  └─ expressiveChip.tsx                   # Prop size?: 'default' | 'compact' + hitSlop + numberOfLines={1}
   └─ cidade-dorme.tsx                        # TopBar com size="compact" nas laterais e centro flex: 1 / minWidth: 0
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos e de Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Botão `← Sair` / `← Voltar` / `← Hub` na TopBar | `ExpressiveButton` (`variant="outlined"`, `size="compact"`) | `component.button.compact.minHeight` (`40 dp`), `component.button.compact.paddingHorizontal` (`space.md`), `component.button.compact.hitSlop` (`space.xs`), `font.tag`, `icon.sm` |
| Chip `👥 X vivos` / `Votos X/Y` na TopBar | `ExpressiveChip` (`size="compact"`) | `component.chip.compact.minHeight` (`40 dp`), `component.chip.compact.minWidth` (`space['2xl']`), `component.chip.compact.paddingHorizontal` (`space.sm`), `component.chip.compact.hitSlop` (`space.xs`), `font.caption` / `font.tag`, `icon.sm` |
| Título da Fase (`Noite 1 · Assassino`) e dots | `Text` + `View` (`topCenter` em `cidade-dorme.tsx`) | `font.label`, `color.onSurface`, `space.xs`, `radius.full`, `color.action`, `color.success`, `color.outline` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Tokens (`tests/tokens.test.ts`):** Validar a existência e valores mínimos de `component.button.compact` e `component.chip.compact` nos modos claro e escuro.
- **Testes de Componentes (`tests/components.test.tsx`):** Validar `ExpressiveButton` (`size="compact"`) e `ExpressiveChip` (`size="compact"`), verificando `hitSlop`, `numberOfLines={1}` e propriedades de acessibilidade.
- **Testes de Caso de Uso e Infra Offline (`tests/unit/cidadeDormeUseCases.test.ts`):**
  - Pular `night_angel` quando o Anjo já foi revelado morto (`revealRoleOnDeath = true`), avançando de `night_assassin` direto para `night_detective` sem mencionar o Anjo na legenda/fala.
  - Pular `night_detective` quando o Detetive já foi revelado morto (com Anjo vivo), indo de `night_angel` direto ao Amanhecer sem mencionar o Detetive.
  - Pular ambos quando Anjo e Detetive foram revelados mortos, indo de `night_assassin` direto ao Amanhecer.
  - Preservar todos os turnos noturnos quando `revealRoleOnDeath = false`.
  - Garantir que o ataque na mesma noite ainda não impede o turno da vítima antes da revelação do Amanhecer.
  - Garantir idempotência quando `expectedPhase`/`expectedRound` diverge e retorno imediato sem bloquear pelo áudio.
- **Testes de Hook (`tests/hooks/useCidadeDormeViewModel.test.ts`):**
  - Disparo preciso no instante de `phaseEndsAt` para o Anfitrião.
  - Watchdog rápido (`600 ms`) após expirar `phaseEndsAt` para convidados.
- **Testes de Tela (`tests/mocks/cidadeDormeScreen.mock.test.tsx`):**
  - Renderização da TopBar com controles compactos (`← Sair` e `5 vivos`) e título `Noite 1 · Assassino` / `Noite 1 · Detetive`.
