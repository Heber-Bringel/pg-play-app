# 🏗️ Plano de Implementação Técnica (`plan.md`): Redesign UX/UI e Otimização de Latência Multiplayer do Cidade Dorme

- **Branch:** `feat/048-uc07-cidade-dorme-ux-performance`
- **Data:** 2026-12-02
- **Issue vinculada:** `#134`
- **Especificação de Origem:** `specs/048-uc07-cidade-dorme-ux-performance/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Protótipo de Referência (Figma):** `pg-play-app` · Página `08 · Cidade Dorme · Redesign UX & Performance` (Boards 1, 2 e 3 — **Opção B** nas telas `06` e `07`)

---

## 1. Resumo Técnico

A solução ataca os dois problemas da Issue `#134` preservando integralmente as 7 camadas do **MVVM Sofisticado** e os contratos existentes:
1. **Performance (3 camadas):** na **Infra/Supabase**, cria a Migration `009` (`cidade_dorme_get_snapshot` + RPCs atômicas eliminando o loop N+1 de `saveCidadeDormeRoom`) com fallback `Promise.all`, além de cache local + version-gating + debounce `150 ms` no Realtime e otimizações transversais na Adedonha (`fetchRawRoomState` paralelo + `Promise.all` em scores + debounce). No **UseCase**, remove `GET`s pré-RPC redundantes e desacopla `speakIfHost()` do caminho crítico da rede. Na **ViewModel**, introduz `pendingAction` e UI otimista (`0 ms`) com *rollback*.
2. **UX/UI (PG Play Expressive v1.3.0):** simplifica `src/view/cidade-dorme.tsx` e os componentes `cidadeDorme*Section.tsx` conforme o Figma: `TopBar` compacto com 4 dots + chip `"X vivos"` abrindo Modal de Jogadores (`ConfirmModal`), remoção de jargões/cards duplicados, PIN Hero + Parâmetros dedicados no Lobby, **Opção B** na Noite (legenda fixa no topo + `ExpressiveTimer` no topo interno do card principal), Boletim único no Dia e tela final limpa.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `UC07`/`UC08`, `RF18`–`RF20` e `RNF02`–`RNF11`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos de código residem exclusivamente em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` e `di` (plus migration SQL em `supabase/migrations/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/cidade-dorme.tsx` permanece com 2 linhas; toda lógica de estado, `pendingAction`, UI otimista e navegação permanece em `src/viewmodel/useCidadeDormeViewModel.ts`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: 100% dos estilos consomem `useTheme()` de `@/view/theme` e componentes oficiais de `@/view/components/`, sem cores literais nem números mágicos (`check-design-system.mjs`).
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` mantém paridade total com `IMultiplayerRoomService` e todos os mocks/testes continuam funcionando offline.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM (+ Supabase)

```text
supabase/migrations/
└─ 009_cidade_dorme_perf_rpcs.sql          # Snapshot único (RNF11) + RPCs atômicas sem loop N+1

src/
├─ model/
│  └─ services/iMultiplayerRoomService.ts  # Contrato preservado (compatível com todas as implementações e testes)
├─ infra/
│  └─ services/
│     ├─ supabaseMultiplayerRoomService.ts # Snapshot RPC/Promise.all, cache+version-gating+debounce, remoção N+1
│     ├─ expoSpeechNarratorAudioService.ts # Pré-aquecimento de vozes sem bloquear transições
│     └─ memoryMultiplayerRoomService.ts   # Paridade offline para novas transições/validações
├─ usecase/
│  └─ cidadeDormeUseCases.ts               # Remover GETs pré-RPC redundantes e await speakIfHost bloqueante
├─ viewmodel/
│  └─ useCidadeDormeViewModel.ts           # pendingAction, UI otimista c/ rollback, modais de jogadores/parâmetros
└─ view/
   ├─ cidade-dorme.tsx                     # TopBar com 4 dots + chip "X vivos", remoção Timeline/CityPanel fixos
   └─ components/
      ├─ cidadeDormeEntrySection.tsx       # Sem tag "Realtime Ativo" nem GameCard duplicado; CTA Jumbo na base
      ├─ cidadeDormeLobbySection.tsx       # PIN Hero + Copiar, voz limpa sem "(RF19)", parâmetros via botão ⚙
      ├─ cidadeDormeRoleSection.tsx        # Palco único sem rolagem, confirmação otimista
      ├─ cidadeDormeNightSection.tsx       # Opção B: legenda fixa no topo + ExpressiveTimer no topo do card
      ├─ cidadeDormeDaySection.tsx         # Boletim único no Dia, barra fina na Votação, Apuração e Fim de Jogo
      └─ cidadeDormePlayersModal.tsx       # Novo modal central no padrão ConfirmModal aberto pelo chip "X vivos"
```

*(Nota: `cidadeDormePhaseTimeline.tsx` e `cidadeDormeCityPanel.tsx` podem ser removidos ou mantidos apenas se ainda referenciados em testes até a migração dos testes; preferencialmente substituir seus usos em `cidade-dorme.tsx` e atualizar `tests/components/cidadeDormeVisuals.test.tsx`.)*

---

## 4. Inventário do Design System (`PG Play Expressive v1.3.0`)

| Elemento no Protótipo (Figma) | Componente (`@/view/components/`) | Tokens Semânticos / Componentes (`@/view/theme`) |
| :--- | :--- | :--- |
| Botões de ação (`Voltar`, `Sair`, `Copiar`, `Investigar`, `Confirmar Voto`, `Jogar Novamente`) | `ExpressiveButton` (`outlined`, `primaryJumbo`, `successJumbo`, `tonalJumbo`, `tonal`, `text`, `icon`) | `component.button.*`, `semantic.color.action`, `semantic.color.success`, `semantic.space['3xl']` (`64dp`) |
| Seletores (`Criar Sala`/`Entrar`, Voz, Parâmetros) | `ExpressiveChip` (`48dp`) | `component.chip.*`, `semantic.font.tag` (`14dp Bold`) |
| Badges (`5 a 16 jogadores`, `6 vivos`, `Anfitrião`, `Prontos 3/6`, papéis) | `ExpressiveTag` (`neutral`, `action`, `success`, `error`) | `component.tag.*`, `semantic.radius.full` |
| Campo de Apelido e Código PIN | `ExpressiveTextField` (`56dp`) | `component.input.*`, `semantic.radius.md` (`16dp`) |
| Cronômetro da Noite (`06`, `07`, `08`) e Dia (`09`) | `ExpressiveTimer` (`48dp`, crítico `<= 10s`) | `component.timer.*`, `semantic.color.highlight`, `semantic.color.error` |
| Lista de alvos na Noite (`07`) e candidatos na Votação (`10`) | `SelectableOptionItem` (`56dp`) | `component.option.*`, `semantic.radius.lg`/`md` |
| Boletim do Amanhecer (`09`), Veredito (`08`), Carta Secreta (`04`/`05`) | `GameCard` / containers com tokens `card` e `banner` | `component.card.*`, `component.banner.*`, `semantic.border.focus` (`3dp`) |
| Lista de jogadores sob demanda (`13`) e saída (`Sair`) | `ConfirmModal` + `CidadeDormePlayersModal` | `semantic.color.scrim`, `component.card.radius` (`28dp`), `semantic.elevation.floating` |

---

## 5. Estratégia de Testes (`tests/`)

1. **Infra & UseCase (`tests/unit/`):**
   - `tests/unit/supabaseMultiplayerRoomService.test.ts`: validar `Promise.all` / chamada RPC de snapshot único, debounce `150 ms` + version-gating em `subscribeToCidadeDormeRoom`, eliminação de loop N+1 e fallback transparente.
   - `tests/unit/cidadeDormeUseCases.test.ts`: validar que as regras de negócio (`ValidationError`) e isolamento `RNF11` permanecem intactas após remover `GET`s redundantes e desacoplar `speakIfHost`.
2. **ViewModel (`tests/hooks/`):**
   - `tests/hooks/useCidadeDormeViewModel.test.ts`: validar `pendingAction`, atualização otimista com rollback em `DomainError`, e controle dos modais (`isPlayersModalVisible`, `isLobbySettingsOpen`).
3. **Componentes & Telas (`tests/components/` e `tests/mocks/`):**
   - `tests/components/cidadeDormeVisuals.test.tsx` e `tests/mocks/cidadeDormeScreen.mock.test.tsx`: validar o novo fluxo (sem `"Realtime Ativo"`/`"(RF19)"`, **Opção B** na Noite, Modal de Jogadores via chip `"X vivos"`, Boletim único no Dia).
4. **Portão Final:** `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) com **0 erros**.
