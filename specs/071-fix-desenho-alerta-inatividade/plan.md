# 🏗️ Plano de Implementação Técnica (`plan.md`): Alerta de Início de Turno e Detecção de Inatividade do Desenhista no Desenho Relâmpago

- **Branch:** `fix/190-desenho-alerta-inatividade`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/071-fix-desenho-alerta-inatividade/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução percorre as camadas do MVVM Sofisticado de dentro para fora para eliminar o início silencioso e os turnos ociosos no **Desenho Relâmpago (`UC12`)**. No domínio e infraestrutura (`MemoryMultiplayerRoomService`, `CloudflareMultiplayerRoomService` e Durable Object em `cloudflare/realtime-signaling/`), `DesenhoRoom` passa a registrar `hasDrawerStarted`, `nudgeCount`, `lastNudgedBy` e `lastTurnEndReason`, expondo a ação autenticada `nudgeDesenhoDrawer` para adivinhadores e protegendo `finishDesenhoTurn(..., 'drawer_inactive')` contra falsos positivos. Na camada `usecase`, `GameFeedbackUseCases` ganha `notifyDrawerTurnStart` e `notifyDrawerNudge` (respeitando `SoundPreference` e `reduceMotion`), enquanto `DesenhoUseCases` expõe `nudgeDrawer` e os limiares `15 s` (aviso/cutucada) e `30 s` (pulo por inatividade). Na `useDesenhoViewModel` e em `src/view/desenho.tsx`, o desenhista recebe feedback imediato e banner até o 1º traço, os adivinhadores podem cutucar após `15 s` via `FeedbackBanner`, e o resumo do turno comunica quando houve pulo por inatividade via `StatusBannerCard`.

> **Nota de coordenação com a Spec `073` (Issue `#195`):** Recomenda-se mesclar/aplicar primeiro a sincronização do relógio do turno (`073-fix-desenho-sincronia-timer`), garantindo que os marcos de `15 s` e `30 s` de `elapsedSeconds` derivem do mesmo relógio autoritativo em todos os clientes.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `UC12`, `RF09`, `RF10`, `RF41`, `RF42`, `RNF06–RNF11`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos de código do app residem exclusivamente em `model`, `infra`, `usecase`, `viewmodel` e `view` (além do backend `cloudflare/` e `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/desenho.tsx` permanece com 2 linhas intactas; `src/view/desenho.tsx` apenas renderiza `state` e aciona `actions` de `useDesenhoViewModel`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `Service` e `UseCases`).
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente `useTheme()` de `@/view/theme` e componentes de `@/view/components/` (usando `card.borderHighlight` / `FeedbackBanner` / `StatusBannerCard` sem violar `DS-BORDA-ESTADO`).
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService`, `MemorySoundService` e `MemoryHapticService` implementam integralmente os novos contratos injetados via `src/di/container.ts`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  ├─ entities/multiplayerSession.ts                  # Adicionar DesenhoTurnEndReason e campos opcionais em DesenhoRoom
│  └─ services/iDesenhoRoomService.ts                 # Adicionar nudgeDesenhoDrawer e reason?: DesenhoTurnEndReason em finishDesenhoTurn
├─ infra/
│  └─ services/
│     ├─ memoryMultiplayerRoomService.ts              # Rastreamento de hasDrawerStarted, nudgeDesenhoDrawer e lastTurnEndReason
│     └─ cloudflareMultiplayerRoomService.ts          # POST /actions/nudgeDrawer e payload reason em finishTurn
├─ usecase/
│  ├─ iGameFeedbackUseCases.ts                        # Contratos notifyDrawerTurnStart e notifyDrawerNudge
│  ├─ gameFeedbackUseCases.ts                         # Orquestração de som + haptic respeitando soundPreference e reduceMotion
│  ├─ iDesenhoUseCases.ts                             # Contrato nudgeDrawer e reason opcional em finishTurn
│  └─ desenhoUseCases.ts                              # Constantes DESENHO_INACTIVITY_WARNING_SECONDS (15) / SKIP_SECONDS (30) e validações
├─ di/
│  └─ container.ts                                    # Sem alteração estrutural (instâncias já injetam roomService e gameFeedback)
├─ viewmodel/
│  └─ useDesenhoViewModel.ts                          # Alerta inicial do desenhista, estado de inatividade (15s/30s) e handleNudgeDrawer
├─ view/
│  └─ desenho.tsx                                     # Destaque do desenhista, FeedbackBanner de inatividade/cutucada e StatusBannerCard no resumo
└─ app/
   └─ desenho.tsx                                     # Rota fina de 2 linhas (inalterada)

cloudflare/realtime-signaling/src/
├─ roomTypes.ts                                       # Espelhar DesenhoTurnEndReason e novos campos de DesenhoRoom
├─ roomAuth.ts                                        # Autorizar self-action nudgeDrawer: 'playerId' para jogadores da sala
├─ desenhoEngine.ts                                   # hasDrawerStarted, nudgeDesenhoDrawerState e guarda idempotente em finishDesenhoTurnState
└─ multiplayerRoomDO.ts                               # Rota HTTP/WS actions/nudgeDrawer e repasse de reason em finishTurn
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Card inicial e cabeçalho "Sua vez de desenhar!" | `ExpressiveTag` (`tone="highlight"`, `icon="bell-ring"`) + container destacado | `component.card.bgHighlight`, `component.card.borderHighlight`, `component.card.radius`, `semantic.border.thin`, `semantic.motion.spring.spatial` |
| Lembrete persistente ao desenhista após 5s sem traço | `FeedbackBanner` (`tone="warning"`, `icon="gesture-swipe"`) | `component.banner.warning.bg`, `component.banner.warning.border`, `component.banner.warning.text`, `component.banner.radius` |
| Aviso aos adivinhadores aos 15s + botão "Cutucar desenhista" | `FeedbackBanner` (`tone="warning"`, `icon="clock-alert-outline"`, `primaryActionLabel="Cutucar desenhista"`, `primaryActionIcon="bell-ring-outline"`) | `component.banner.warning.*`, `component.button.*`, `semantic.space.md` |
| Resumo de turno pulado por inatividade (`turn_summary`) | `StatusBannerCard` (`tone="warning"`, `icon="timer-off-outline"`, `badgeLabel="Inatividade"`) | `component.banner.warning.*`, `component.card.padding`, `semantic.font.subtitle`, `semantic.font.body` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes Unitários de Domínio/UseCases e Motores (`tests/unit/`)**:
  - `tests/unit/gameFeedbackUseCases.test.ts`: validar `notifyDrawerTurnStart` e `notifyDrawerNudge` com combinações de `soundEnabled` (`true`/`false`) e `reduceMotion` (`true`/`false`).
  - `tests/unit/desenhoUseCases.test.ts` e `tests/unit/cloudflareRoomEngines.test.ts`: validar `hasDrawerStarted` permanecendo `true` após `undo`/`clear`, incremento e validações de `nudgeDrawer` (rejeitando auto-cutucada do desenhista ou quando o desenho já iniciou) e guarda idempotente em `finishTurn(..., 'drawer_inactive')`.
- **Testes de Hook da ViewModel (`tests/hooks/useDesenhoViewModel.test.ts`)**:
  - Disparo único de `notifyDrawerTurnStart` apenas quando `isCurrentPlayerDrawer === true`.
  - Transição `isDrawerInactiveWarning === true` aos `15 s` sem traço, envio de `handleNudgeDrawer` com cooldown, recepção de `nudgeCount` no desenhista disparando `notifyDrawerNudge`, e encerramento automático aos `30 s` com `'drawer_inactive'`.
- **Testes de Tela com Mocks e Integração (`tests/mocks/desenhoScreen.mock.test.tsx`, `tests/integration/desenho.integration.test.tsx`)**:
  - Renderização do destaque do desenhista, do `FeedbackBanner` com botão *"Cutucar desenhista"* para adivinhadores e do `StatusBannerCard` de turno pulado por inatividade no `turn_summary`.
- **Governança Git de Testes (`CONTRIBUTING.md` Seção 4)**:
  - Commits de testes separados por categoria (`test(usecase): ...`, `test(viewmodel): ...`, `test(view): ...`) e sem `.only` ou `.skip`.
