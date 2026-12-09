# 🏗️ Plano de Implementação Técnica (`plan.md`): Sincronização Autoritativa do Timer de Turno no Desenho Relâmpago

- **Branch:** `fix/195-desenho-sincronia-timer`
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/073-fix-desenho-sincronia-timer/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A correção elimina as três causas de dessincronização do cronômetro no **Desenho Relâmpago (`UC12`)**: (1) transfere a geração de `phaseEndsAt` do cliente anfitrião (`DesenhoUseCases`) para o relógio autoritativo do servidor (`desenhoEngine.ts` na Cloudflare e `MemoryMultiplayerRoomService`), impedindo que latência de rede ou relógio adiantado do Moderador distorçam o prazo; (2) carimba `serverNow` nas projeções de `DesenhoRoom` para que `useDesenhoViewModel` compense automaticamente o *clock skew* de cada celular e aplique teto em `turnDurationSeconds`; e (3) substitui o decremento cego `prev - 1` (que congelava durante `confirmingExit`) por recálculo contínuo contra `phaseEndsAt`.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `UC12`, `RF10`, `RF43`, `RF44`, `RNF02`, `RNF06` e `RNF09`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos alterados no app residem exclusivamente em `model`, `infra`, `usecase` e `viewmodel` (além de `cloudflare/` e `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/view/desenho.tsx` e `src/app/desenho.tsx` permanecem puros, consumindo apenas `state.secondsRemaining` via `ExpressiveTimer`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: O `ExpressiveTimer` existente mantém 100% dos tokens de `@/view/theme`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` espelha integralmente o cálculo de `phaseEndsAt` e `serverNow` para execução offline e testes determinísticos.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  ├─ entities/multiplayerSession.ts                  # Adicionar serverNow?: string | null em DesenhoRoom
│  └─ services/iDesenhoRoomService.ts                 # Tornar phaseEndsAt?: string opcional em StartDesenhoTurnInput
├─ infra/
│  └─ services/memoryMultiplayerRoomService.ts        # Gerar phaseEndsAt no servidor em startDesenhoTurn e projetar serverNow
├─ usecase/
│  └─ desenhoUseCases.ts                              # Remover cálculo local de phaseEndsAt em startMatch e advanceTurn
├─ di/
│  └─ container.ts                                    # Sem alteração estrutural
├─ viewmodel/
│  └─ useDesenhoViewModel.ts                          # clockOffsetMs via serverNow, clamp em turnDurationSeconds e recálculo contínuo sem pausar em confirmingExit
├─ view/
│  └─ desenho.tsx                                     # Sem alteração estrutural (consome state.secondsRemaining no ExpressiveTimer)
└─ app/
   └─ desenho.tsx                                     # Rota fina de 2 linhas (inalterada)

cloudflare/realtime-signaling/src/
├─ roomTypes.ts                                       # Espelhar serverNow?: string | null e phaseEndsAt?: string
└─ desenhoEngine.ts                                   # Gerar phaseEndsAt autoritativo em startDesenhoTurnState e projetar serverNow
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Cronômetro sincronizado do turno (`MM:SS`) | `ExpressiveTimer` (`seconds={state.secondsRemaining}`) | `component.timer.bg.normal`, `component.timer.bg.critical`, `component.timer.radius.normal`, `component.timer.radius.critical`, `semantic.motion.spring.spatial` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes Unitários (`tests/unit/desenhoTimerSync.test.ts` [novo], `tests/unit/desenhoUseCases.test.ts`, `tests/unit/cloudflareRoomEngines.test.ts`)**:
  - Validar que `startDesenhoTurnState` e `MemoryMultiplayerRoomService.startDesenhoTurn` geram `phaseEndsAt` com `turnDurationSeconds` exatos a partir do relógio do servidor, ignorando atrasos prévios do cliente.
  - Validar emissão de `serverNow` nas projeções `projectDesenhoForViewer` / `projectDesenhoRoomForViewer`.
- **Testes de Hook da ViewModel (`tests/hooks/useDesenhoViewModel.test.ts`)**:
  - Reproduzir o cenário da sala `NB7J38` com 5 clientes com *clock skews* distintos (`-3 s` a `+6 s`) recebendo o mesmo snapshot → todos exibem `90 s` (`<= 1 s` de diferença), sem estourar para `93 s` nem cair para `83 s`.
  - Validar que abrir e fechar o modal de saída (`confirmingExit = true` por `5 s`) não atrasa o cronômetro em relação a `phaseEndsAt`.
  - Garantir que o teste existente *"não deve reiniciar o cronômetro de 1s quando novos traços são adicionados"* permaneça 100% verde.
