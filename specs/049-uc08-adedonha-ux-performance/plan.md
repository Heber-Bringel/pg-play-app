# 🏗️ Plano de Implementação Técnica (`plan.md`): uc08-adedonha-ux-performance

- **Branch:** `feat/049-uc08-adedonha-ux-performance`
- **Data:** 2026-12-03
- **Especificação de Origem:** `specs/049-uc08-adedonha-ux-performance/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

Aplicar o mesmo padrão de UX/UI (PG Play Expressive v1.3.0) e eficiência Realtime do Cidade Dorme na Adedonha Bíblica (`UC08`). No banco, a Migration `010_adedonha_perf_rpcs.sql` consolida snapshot e transições em RPCs SQL atômicas e elimina o loop N+1 de `startTallyPhase`. No `infra` e `usecase`, adicionamos `adedonhaRoomCache`, `broadcast` `{ version, phase }`, version-gating e métodos de remoção de jogador e revanche; na `viewmodel`, `pendingAction`, UI otimista com rollback e timer ancorado em `phaseEndsAt`; na `view`, o redesign completo alinhado ao protótipo do Figma.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF`/`UC`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` ou `di`.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/adedonha.tsx` permanece com 2 linhas e toda a navegação fica na `ViewModel`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `DataSource` e `Service`).
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente tokens de `@/view/theme` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` implementa todas as operações para uso offline e testes.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
supabase/migrations/
└─ 010_adedonha_perf_rpcs.sql               # Snapshot único + RPCs atômicas sem N+1

src/
├─ model/
│  └─ services/iMultiplayerRoomService.ts   # removeAdedonhaPlayer e restartAdedonhaMatch
├─ infra/
│  └─ services/
│     ├─ memoryMultiplayerRoomService.ts    # Paridade offline/testes
│     └─ supabaseMultiplayerRoomService.ts  # Cache, broadcast, version-gating e RPCs 010/004
├─ usecase/
│  ├─ iAdedonhaUseCases.ts                  # removePlayer e restartMatch
│  └─ adedonhaUseCases.ts                   # Regras, validações e skip de roundtrip em spinRoulette
├─ viewmodel/
│  └─ useAdedonhaViewModel.ts               # pendingAction, UI otimista, phaseEndsAt, pinCopied, settings
└─ view/
   ├─ adedonha.tsx                          # TopBar Padrão 5 com dots e engrenagem de Parâmetros
   └─ components/
      ├─ multiplayerEntrySection.tsx        # Proteção de corte em Voltar e Entrar com PIN em 1 linha
      ├─ adedonhaLobbySection.tsx           # Hero PIN + Jogadores na Roda + tela dedicada Parâmetros
      ├─ adedonhaFillingSection.tsx         # Cabeçalho Letra+Timer, Stop 5s e pendingAction
      ├─ adedonhaTallySection.tsx           # Header progresso + cards compactos + chips WCAG
      └─ adedonhaSummarySection.tsx         # Ranking compacto sem GameCard + Fim de Jogo padrão Cidade Dorme
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| TopBar Padrão 5 | `ExpressiveButton` (`outlined` / `icon`), `ExpressiveTag` | `space.sm`, `font.subtitle`, `color.onSurface` |
| Hero PIN & Lobby | `ExpressiveButton`, `ExpressiveTag`, `ExpressiveChip`, `LetterKey` | `banner.info.*`, `font.display`, `card.*` |
| Preenchimento & Stop | `ExpressiveTimer`, `ExpressiveTextField`, `ExpressiveButton` | `color.action`, `banner.error.*`, `timer.*` |
| Apuração Assistida | `ExpressiveChip`, `ExpressiveTag`, `ExpressiveButton` | `chip.border.*`, `tag.success/secondary/error.*` |
| Resumo & Fim de Jogo | `ExpressiveButton`, `ExpressiveTag` | `color.highlight`, `card.borderLeader`, `color.highlightContainer` |

---

## 5. Estratégia de Testes (`tests/`)

- `tests/unit/adedonhaUseCases.test.ts`: testar `removePlayer`, `restartMatch` e `spinRoulette` sem roundtrip extra.
- `tests/unit/supabaseMultiplayerRoomService.test.ts`: testar RPCs da Migration `010`, `adedonhaRoomCache`, `broadcast` e version-gating.
- `tests/hooks/useAdedonhaViewModel.test.ts`: testar `pendingAction`, UI otimista + rollback, `phaseEndsAt`, `pinCopied`, `isLobbySettingsOpen`, `handleRemovePlayer` e `handleRestartMatch`.
- `tests/mocks/adedonhaScreen.mock.test.tsx` e `tests/components/multiplayerEntryAndLobby.test.tsx`: validar renderização e interações do novo layout.
