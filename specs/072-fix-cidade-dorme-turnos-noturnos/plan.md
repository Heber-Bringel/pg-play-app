# 🏗️ Plano de Implementação Técnica (`plan.md`): Duração Adequada, Feedback Explícito de Ação e Aviso de Timeout nos Turnos Noturnos do Cidade Dorme

- **Branch:** `fix/193-cidade-dorme-turnos-noturnos`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/072-fix-cidade-dorme-turnos-noturnos/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução resolve a perda de ações noturnas no **Cidade Dorme (`UC07`)** preservando rigorosamente o isolamento de sigilo presencial (`RNF11` / Spec `022`). De dentro para fora: (1) `CidadeDormeNightTurnDuration` é ampliado de `15 | 20` para `30 | 45 | 60` com padrão unificado de `30 s` entre `MemoryMultiplayerRoomService` e `cidadeDormeEngine.ts` (Cloudflare), absorvendo com folga os `6–10 s` de fala do Narrador; (2) na `useCidadeDormeViewModel` e `useCidadeDormePhaseTimerViewModel`, a confirmação do Assassino e do Anjo deixa de fechar o painel em `0 ms`, exibindo card/banner explícito de sucesso (`3 s` com auto-ocultação e botão *"Ocultar Agora"*, análogo aos `4 s` do Detetive); e (3) timeouts sem ação são comunicados publicamente no Boletim do Amanhecer (*"Nenhuma vítima foi escolhida a tempo"* quando não houve ataque) e individualmente via `FeedbackBanner` (`missedNightActionNotice`) apenas no aparelho do papel que deixou o tempo esgotar.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `UC07`, `RF10`, `RF18`, `RF19`, `RNF06–RNF08` e `RNF11`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos do app residem exclusivamente em `model`, `infra`, `usecase`, `viewmodel` e `view` (além de `cloudflare/`, `docs/` e `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/cidade-dorme.tsx` permanece com 2 linhas; `src/view/cidade-dorme.tsx` e suas seções apenas renderizam `state` e disparam `actions`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Estilos usam exclusivamente tokens de `@/view/theme` (`useTheme('dark')` na noite e `useTheme()` no dia) e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` e `cidadeDormeEngine.ts` mantêm comportamento simétrico e testado offline.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  └─ entities/multiplayerSession.ts                  # Atualizar CidadeDormeNightTurnDuration para 30 | 45 | 60
├─ infra/
│  └─ services/memoryMultiplayerRoomService.ts        # Default nightTurnSeconds: 30 e narratorCaption de timeout sem vítima no amanhecer
├─ usecase/
│  └─ cidadeDormeUseCases.ts                          # Validar nightTurnSeconds em [30, 45, 60] com ValidationError
├─ di/
│  └─ container.ts                                    # Sem alteração estrutural
├─ viewmodel/
│  ├─ useCidadeDormePhaseTimerViewModel.ts            # Default 30s, scheduleNightActionAutoHide (3s/4s), confirmedNightActionLabel e missedNightActionNotice
│  └─ useCidadeDormeViewModel.ts                      # Manter card aberto com confirmação explícita + auto-hide em Assassino/Anjo e expor estado/ações
├─ view/
│  ├─ components/
│  │  ├─ cidadeDormeLobbySection.tsx                  # Atualizar NIGHT_TURN_OPTIONS = [30, 45, 60]
│  │  ├─ cidadeDormeNightSection.tsx                  # Card de confirmação explícita (Assassino/Anjo) + botão "Ocultar Agora" + instrução camuflada RNF11
│  │  └─ cidadeDormeDaySection.tsx                    # Boletim "Nenhuma vítima foi escolhida a tempo" e FeedbackBanner individual de timeout
│  └─ cidade-dorme.tsx                                # Repassar confirmedNightActionLabel e missedNightActionNotice para as seções
└─ app/
   └─ cidade-dorme.tsx                                # Rota fina de 2 linhas (inalterada)

cloudflare/realtime-signaling/src/
├─ roomTypes.ts                                       # Atualizar CidadeDormeNightTurnDuration para 30 | 45 | 60
└─ cidadeDormeEngine.ts                               # Default nightTurnSeconds: 30 e narratorCaption de amanhecer sem vítima escolhida a tempo

docs/jogos/
└─ cidade-dorme.md                                    # Atualizar tabela de parâmetros com os novos tempos por turno da noite (30s / 45s / 60s)
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Chips de Tempo por Turno da Noite (`30s`, `45s`, `60s`) | `ExpressiveChip` (`selected`, `icon="check"`) | `component.chip.bg.selected`, `component.chip.border.selected`, `semantic.space.sm` |
| Confirmação explícita de ação noturna (Assassino / Anjo) | `ExpressiveTag` (`tone="success"`, `icon="check-circle"`, `themeMode="dark"`) + `ExpressiveButton` (`variant="outlined"`, `icon="eye-off-outline"`, `themeMode="dark"`) | `component.banner.success.bg`, `component.banner.success.border`, `component.banner.success.text`, `component.card.bg`, `semantic.border.focus` |
| Boletim do Amanhecer sem ataque a tempo | `ExpressiveTag` (`icon="clock-alert-outline"`, `tone="neutral"`) | `component.card.bg`, `component.card.border`, `semantic.font.title`, `semantic.font.body` |
| Aviso individual de turno noturno expirado | `FeedbackBanner` (`tone="warning"`, `kind="validation"`, `onDismiss`) | `component.banner.warning.bg`, `component.banner.warning.border`, `component.banner.warning.text`, `component.banner.radius` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes Unitários (`tests/unit/cidadeDormeUseCases.test.ts`, `tests/unit/cloudflareMultiplayerRoomService.test.ts`, `tests/unit/cloudflareRoomEngines.test.ts`)**:
  - Atualizar fixtures de `nightTurnSeconds` para `30 | 45 | 60` e validar `ValidationError` para valores fora da lista.
  - Testar resolução do Amanhecer sem vítima (`attackedPlayerId === null`) gerando a legenda *"Nenhuma vítima foi escolhida a tempo"* tanto em `MemoryMultiplayerRoomService` quanto em `cidadeDormeEngine.ts`.
- **Testes de Hooks (`tests/hooks/useCidadeDormeViewModel.test.ts`, `tests/hooks/useCidadeDormeSubViewModels.test.ts`)**:
  - Testar fluxo completo de ação noturna dentro do timer de `30 s` (`Consultar Meu Turno` → selecionar → confirmar): `isNightCardRevealed` permanece `true` com mensagem de confirmação explícita logo após o envio e passa a `false` após o auto-hide de `3 s` (ou clique em *"Ocultar Agora"*).
  - Testar expiração de turno sem confirmação gerando `missedNightActionNotice` apenas para o papel ativo que perdeu a vez.
- **Testes de Componentes e Telas (`tests/components/multiplayerEntryAndLobby.test.tsx`, `tests/mocks/cidadeDormeScreen.mock.test.tsx`)**:
  - Preservar intacto o teste de regressão de paridade `toJSON()` do `RNF11` (`Issue #66`).
  - Validar renderização do card de confirmação do Assassino/Anjo, do Boletim *"Nenhuma vítima foi escolhida a tempo"* e do `FeedbackBanner` de timeout.
