# 🏗️ Plano de Implementação Técnica (`plan.md`): Animações, Transições e Sons da Adedonha

- **Branch:** `feat/223-adedonha-animacoes-transicoes-sons`
- **Data:** 2026-12-10
- **Especificação de Origem:** `specs/081-feat-adedonha-animacoes-transicoes-sons/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução adiciona feedback multissensorial e movimento Material 3 Expressive em todos os momentos da **Adedonha Bíblica (`UC08`)** de dentro para fora: define `AdedonhaPlayerRoundSummary` em `src/model/entities/multiplayerSession.ts`, calcula ranking, delta de rodada, variação de posição e empates em `AdedonhaUseCases.getRoundStandings(room)`, adiciona `notifyAdedonhaStop`, `notifyAdedonhaStopTick` e `notifyAdedonhaVictory` em `GameFeedbackUseCases` (reutilizando os arquivos `.wav` CC0 em `assets/sons/` e `IHapticService`), expõe esses estados e eventos na `useAdedonhaViewModel`, e atualiza `AdedonhaLobbySection`, `AdedonhaFillingSection`, `AdedonhaTallySection`, `AdedonhaSummarySection`, o novo `AdedonhaPodiumCelebration` e `src/view/adedonha.tsx` com suporte integral a `reduceMotion`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF`/`UC`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` ou `di`.
- [x] **Artigo II (Rotas Finas e View Burra)**: A rota `src/app/adedonha.tsx` permanece com 2 linhas e toda a lógica de cálculo/feedback fica nos UseCases e na ViewModel.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `DataSource` e `Service`).
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente tokens de `@/view/theme` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: Toda dependência de `src/infra/` possui implementação `Memory*` injetada via `src/di/container.ts`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  └─ entities/multiplayerSession.ts             # AdedonhaPlayerRoundSummary (delta, rankDelta, isTied)
├─ usecase/
│  ├─ iAdedonhaUseCases.ts / adedonhaUseCases.ts # getRoundStandings(room)
│  └─ iGameFeedbackUseCases.ts / gameFeedbackUseCases.ts # notifyAdedonhaStop, notifyAdedonhaStopTick, notifyAdedonhaVictory
├─ viewmodel/
│  └─ useAdedonhaViewModel.ts                    # roundStandings, hasTie, lastJoinedPlayerName, triggers de som/háptica
└─ view/
   ├─ components/
   │  ├─ adedonhaPodiumCelebration.tsx           # Novo componente de confete determinístico no pódio final
   │  ├─ adedonhaStopOverlay.tsx                 # Novo overlay dramático STOP! ADEDONHA! com placa octogonal, linhas de impacto, confetes e contador 00:0X
   │  ├─ adedonhaLobbySection.tsx                # Entrada animada de jogadores, toast e estado "Entrando..."
   │  ├─ adedonhaFillingSection.tsx              # Bloqueia campos durante stop_countdown e monta AdedonhaStopOverlay
   │  ├─ adedonhaTallySection.tsx                # Entrada escalonada (~120 ms), revelação do veredito e suporte a footer externo
   │  └─ adedonhaSummarySection.tsx              # Revelação 3º -> 2º -> 1º, count-up, delta, desempate e mensagem último lugar
   └─ adedonha.tsx                               # Transição fade/slide entre fases e rodapé fixo na apuração
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Confete do pódio final | `AdedonhaPodiumCelebration` | `color.action`, `color.secondary`, `color.highlight`, `color.success`, `motion.duration.long` |
| Overlay de impacto `STOP! ADEDONHA!` + barra 5s | `AdedonhaStopOverlay` + `ExpressiveTimer` + `ExpressiveTag` | `color.scrim`, `color.error`, `color.onError`, `color.highlight`, `motion.spring.spatial`, `card.radius` |
| Toast de entrada no lobby + presença | `AdedonhaLobbySection` + `ExpressiveTag` | `color.successContainer`, `color.highlightContainer`, `color.actionContainer`, `motion.duration.short` |
| Apuração escalonada + rodapé fixo | `AdedonhaTallySection` + `ExpressiveButton` (`primaryJumbo`) | `color.surface`, `border.thin`, `space.md`, `motion.duration.short` |
| Resumo/Pódio com count-up e desempate | `AdedonhaSummarySection` + `ExpressiveTag` | `color.highlight`, `color.success`, `color.error`, `motion.spring.effects` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes Unitários (`tests/unit/adedonhaUseCases.test.ts` e `tests/unit/gameFeedbackUseCases.test.ts`)**:
  - `getRoundStandings`: delta da rodada, subida/queda de posição e empate (`hasTie = true`).
  - `notifyAdedonhaStop`, `notifyAdedonhaStopTick` (últimos 3 s vs > 3 s) e `notifyAdedonhaVictory` respeitando `soundEnabled` e `reduceMotion`.
- **Testes de Hook (`tests/hooks/useAdedonhaViewModel.test.ts`)**:
  - Exposição de `roundStandings`, `hasTie`, `lastJoinedPlayerName` e acionamento de `notifyAdedonhaStop` / `notifyAdedonhaVictory`.
- **Testes de Componentes (`tests/components/adedonhaMoments.test.tsx`)**:
  - Revelação escalonada e count-up do pódio (`reduceMotion` on/off), nota de desempate e mensagem para último colocado;
  - Contagem de parada de 5 s (banner vencedor vs. perdedor, barra decrescente e micro-indicador visual de som);
  - Apuração escalonada com botão fixo no rodapé em `AdedonhaTallySection` / `AdedonhaScreen`;
  - Toast de entrada e tag `"Entrando..."` em `AdedonhaLobbySection`.
