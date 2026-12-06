# 🏗️ Plano de Implementação Técnica (`plan.md`): Adedonha — Pacotes Temáticos e Ampliação do Escopo da Partida

- **Branch:** `feat/059-uc08-adedonha-pacotes-tematicos-escopo`
- **Data:** 2026-12-05
- **Especificação de Origem:** `specs/059-uc08-adedonha-pacotes-tematicos-escopo/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A funcionalidade evolui a Adedonha (`UC08`) de dentro para fora nas camadas do MVVM Sofisticado: o domínio (`multiplayerSession.ts`) recebe `AdedonhaPack`, `selectedPacks` em `AdedonhaConfig` e os novos intervalos de `AdedonhaRoundDuration` e `AdedonhaTotalRounds`; a infraestrutura (`MemoryMultiplayerRoomService`, `SupabaseMultiplayerRoomService` e nova migration SQL `014_adedonha_packs_and_limits.sql`) amplia a validação da RPC `adedonha_update_config` para até `15` colunas e persiste `selectedPacks`; `AdedonhaUseCases` centraliza o catálogo dos 3 pacotes, o toggle com mínimo 1 ativo e a validação do teto de `15` colunas; e `useAdedonhaViewModel` + `AdedonhaLobbySection` expõem os chips de pacotes, sugestões filtradas e novas opções de tempo/rodadas usando apenas tokens de `@/view/theme`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com `UC08`, `RF28`, `RF29` e cenários *Dado/Quando/Então*.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem em `model`, `infra`, `usecase`, `viewmodel` e `view` (além da migration em `supabase/migrations/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/adedonha.tsx` permanece com 2 linhas e toda lógica de validação/pacotes fica em `AdedonhaUseCases` + `useAdedonhaViewModel`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `Service` e `UseCases`).
- [x] **Artigo III (Design System)**: Todos os estilos em `AdedonhaLobbySection` usam exclusivamente tokens de `@/view/theme` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: Toda a lógica possui implementação completa em `MemoryMultiplayerRoomService` e cobertura unitária em `tests/`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  └─ entities/
│     └─ multiplayerSession.ts               # AdedonhaPack, selectedPacks?, AdedonhaRoundDuration (45|60|90|120), AdedonhaTotalRounds (3|5|7|10)
├─ infra/
│  └─ services/
│     ├─ memoryMultiplayerRoomService.ts     # Padrão selectedPacks: ['Bíblico'], suporte a updateAdedonhaConfig/Columns até 15
│     └─ supabaseMultiplayerRoomService.ts   # Mapeamento/fallback de selectedPacks e novas opções de duração/rodadas + limite 15
├─ usecase/
│  ├─ iAdedonhaUseCases.ts                   # Contratos getSuggestedColumns(packs?), togglePack(...)
│  └─ adedonhaUseCases.ts                    # Catálogo dos 3 pacotes, togglePack (mín. 1 ativo), limite de 15 colunas
├─ viewmodel/
│  └─ useAdedonhaViewModel.ts                # Estado selectedPacks/suggestedColumns dinâmico e ação handleTogglePack
└─ view/
   ├─ components/
   │  └─ adedonhaLobbySection.tsx            # Chips de pacotes, sugestões filtradas, contador X / 15, chips 45/60/90/120s e 3/5/7/10 rodadas
   └─ adedonha.tsx                           # Repasse das props/ações de pacotes para AdedonhaLobbySection

supabase/migrations/
└─ 014_adedonha_packs_and_limits.sql         # Atualiza public.adedonha_update_config para aceitar de 1 a 15 colunas e manter selectedPacks
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Chips de Pacotes Temáticos | `ExpressiveChip` (`selected`, `icon="check"`) | `component.chip.bg.selected`, `color.onActionContainer`, `space.sm` |
| Chips de Sugestões de Coluna | `ExpressiveChip` (`tone="action"`, `icon="plus"`) | `component.chip.bg.selected`, `color.onActionContainer`, `space.sm` |
| Chips de Duração (`45s..120s`) e Rodadas (`3..10`) | `ExpressiveChip` (`selected`, `icon="check"`) | `component.chip.bg.selected`, `color.onActionContainer`, `space.sm` |
| Tag de Contagem de Colunas (`X / 15`) | `ExpressiveTag` (`tone="action"`) | `color.actionContainer`, `color.onActionContainer` |
| Aviso de validação (ex.: último pacote ou 15 colunas) | Banner com `MaterialCommunityIcons` | `component.banner.error.*` / `component.banner.info.*`, `radius.md` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Caso de Uso (`tests/unit/adedonhaUseCases.test.ts` ou equivalente existente)**:
  - Seleção e combinação dos 3 pacotes retornando sugestões unificadas e sem duplicatas.
  - Bloqueio ao tentar desmarcar o último pacote ativo (`ValidationError`).
  - Adição de até `15` colunas e lançamento de `ValidationError` na `16ª` coluna.
  - Atualização de duração (`45`, `60`, `90`, `120`) e rodadas (`3`, `5`, `7`, `10`).
- **Testes de ViewModel e Componente/Tela (`tests/hooks/`, `tests/components/multiplayerEntryAndLobby.test.tsx`, `tests/mocks/adedonhaScreen.mock.test.tsx`)**:
  - Renderização dos 3 chips de pacotes nas configurações da Adedonha, contador `X / 15`, sugestões filtradas e seleção das novas durações/rodadas.
- **Portão de Qualidade**:
  - Executar `npm run check` com 0 violações.
