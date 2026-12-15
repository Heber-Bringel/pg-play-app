# ✅ Lista de Tarefas (`tasks.md`): Adedonha — Pacotes Temáticos e Ampliação do Escopo da Partida

- **Input:** `specs/059-uc08-adedonha-pacotes-tematicos-escopo/spec.md` e `specs/059-uc08-adedonha-pacotes-tematicos-escopo/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `tests` → `viewmodel` → `view` → `npm run check`)
- **Receitas do Harness:** `/nova-funcionalidade`, `/nova-tela`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Definir tipos dos pacotes temáticos e ampliar tipos de duração/rodadas sem dependências externas.*

- [x] **T001** Atualizar `src/model/entities/multiplayerSession.ts` definindo `AdedonhaPack` (`'Bíblico' | 'Adedonha Clássica' | 'Entretenimento & Cultura'`), adicionando `selectedPacks?: AdedonhaPack[]` em `AdedonhaConfig` e ampliando `AdedonhaRoundDuration` (`45 | 60 | 90 | 120`) e `AdedonhaTotalRounds` (`3 | 5 | 7 | 10`)

---

## Fase 2: Infraestrutura e Migration SQL (`src/infra/` e `supabase/migrations/`)
*Objetivo: Garantir suporte offline (`Memory*`) e remoto (`Supabase*` + RPC) ao novo teto de 15 colunas e `selectedPacks`.*

- [x] **T002** Atualizar `src/infra/services/memoryMultiplayerRoomService.ts` definindo `selectedPacks: ['Bíblico']` na configuração padrão e suportando persistência de `selectedPacks` e até 15 colunas
- [x] **T003** Atualizar `src/infra/services/supabaseMultiplayerRoomService.ts` para mapear `selectedPacks` (com fallback `['Bíblico']`), novas durações/rodadas e teto de 15 colunas
- [x] **T004** Criar migration `supabase/migrations/014_adedonha_packs_and_limits.sql` atualizando `public.adedonha_update_config` para validar de `1` a `15` colunas e preservar `selectedPacks`

---

## Fase 3: Caso de Uso (`src/usecase/`)
*Objetivo: Concentrar catálogo dos 3 pacotes, toggle seguro de pacotes e validação de 15 colunas no UseCase.*

- [x] **T005** Atualizar `src/usecase/iAdedonhaUseCases.ts` adicionando método(s) para listar pacotes disponíveis, obter sugestões filtradas por pacotes selecionados e alternar pacote (`togglePack`)
- [x] **T006** Implementar em `src/usecase/adedonhaUseCases.ts` o catálogo completo dos 3 pacotes (`Bíblico`, `Adedonha Clássica`, `Entretenimento & Cultura`), validação de mínimo 1 pacote ativo (`ValidationError`) e ampliação do limite de colunas de `8` para `15`

---

## Fase 4: Testes Unitários e de Serviço (`tests/`)
*Objetivo: Validar regras de pacotes, limite de 15 colunas e novos parâmetros antes de ligar à UI.*

- [x] **T007** Criar/atualizar testes unitários em `tests/unit/` cobrindo catálogo por pacote, combinação de pacotes, bloqueio ao desmarcar último pacote, limite de 15 colunas e parâmetros `45s..120s` / `3..10` rodadas

---

## Fase 5: Apresentação — ViewModel e View (`src/viewmodel/`, `src/view/`)
*Objetivo: Expor seleção de pacotes e novos parâmetros na tela de Adedonha seguindo o Design System.*

- [x] **T008** Atualizar `src/viewmodel/useAdedonhaViewModel.ts` expondo `selectedPacks`, sugestões filtradas pelos pacotes ativos e ação `handleTogglePack` (sem usar `@/infra/`)
- [x] **T009** Atualizar `src/view/components/adedonhaLobbySection.tsx` e `src/view/adedonha.tsx` para renderizar os chips dos 3 pacotes temáticos, sugestões filtradas, contador `X / 15` e opções `45s / 60s / 90s / 120s` e `3 / 5 / 7 / 10 rodadas` usando apenas tokens de `@/view/theme`
- [x] **T010** Atualizar testes de componentes, hooks e mocks (`tests/components/`, `tests/hooks/`, `tests/mocks/adedonhaScreen.mock.test.tsx`)

---

## Fase 6: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM Sofisticado antes do commit/PR.*

- [x] **T011** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest`) e confirmar **0 violações**
- [x] **T012** Realizar commits convencionais e abrir Pull Request vinculado à Issue `#150` seguindo `/commit-e-pr`
