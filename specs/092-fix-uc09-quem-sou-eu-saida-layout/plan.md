# 🏗️ Plano de Implementação Técnica (`plan.md`): Correção de Saída Segura e Alinhamento Visual no Quem Sou Eu? (`UC09`)

- **Branch:** `fix/230-uc09-quem-sou-eu-saida-layout`
- **Data:** 2026-12-15
- **Especificação de Origem:** `specs/092-fix-uc09-quem-sou-eu-saida-layout/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

Corrige o fechamento abrupto ao sair de uma partida em andamento de **Quem Sou Eu? (`UC09`)** e os desalinhamentos visuais identificados na Issue `#230`:
1. Na camada **`infra`**, `ExpoScreenOrientationService.unlock()` passa a restaurar `OrientationLock.PORTRAIT_UP` (alinhado ao padrão `"orientation": "portrait"` do `app.json`), com fallback seguro para `unlockAsync()`.
2. Na camada **`viewmodel`**, `useQuemSouEuViewModel` restringe `lockLandscape()` apenas às fases de testa (`handoff`, `countdown`, `playing`), mantém um estado interno de transição de saída (`isExiting`) que pausa timers/sensores imediatamente, fecha o `ConfirmModal`, aguarda `unlockOrientation()` com tratamento de erro e navega via `router.replace('/hub')` (eliminando `router.dismissTo`).
3. Na camada **`view`**, `quem-sou-eu.tsx` remove os `FeedbackBanner` duplicados, distribui metadados no `centerAccessory` do `ArenaTopBar` em paisagem sem quebra de linha, estrutura o `foreheadCard` em 3 faixas estáveis (topo reservado para tag/`FeedbackBurst`, palavra centralizada e placar do turno), impede colisão de 2 `<Modal>` nativos na contagem e ajusta o alinhamento de tags/textos em `setup`, `summary` e `finished`; `confirmModal.tsx` recebe suporte explícito a paisagem (`supportedOrientations` e ações em linha quando `width > height`).

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF11`, `RF32–RF34` e `UC09` (execução direta solicitada pelo usuário sem parada humana).
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `infra`, `viewmodel` e `view` (além de `tests/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/quem-sou-eu.tsx` permanece com 2 linhas e toda a navegação (`expo-router`) permanece exclusivamente em `src/viewmodel/useQuemSouEuViewModel.ts`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `DataSource` e `Service`).
- [x] **Artigo III (Design System)**: Todos os estilos usam exclusivamente tokens de `@/view/theme` via `useTheme()` e componentes de `@/view/components/`.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryScreenOrientationService` e `MemoryTiltSensorService` continuam cobrindo 100% dos fluxos offline e de testes.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/                                # Sem alterações (contratos e entidades já atendem ao domínio)
├─ infra/
│  └─ services/expoScreenOrientationService.ts  # Restaura PORTRAIT_UP com fallback para unlockAsync()
├─ usecase/                              # Sem alterações (lockLandscape / unlockOrientation já expostos)
├─ di/                                   # Sem alterações
├─ viewmodel/
│  └─ useQuemSouEuViewModel.ts           # Saída assíncrona segura com router.replace('/hub') e lock apenas em handoff/countdown/playing
├─ view/
│  ├─ components/confirmModal.tsx        # supportedOrientations={['portrait', 'landscape']} e layout compacto em paisagem
│  └─ quem-sou-eu.tsx                    # Remoção de banners duplicados, ArenaTopBar 3 slots, foreheadCard sem salto e alinhamentos
└─ app/
   └─ quem-sou-eu.tsx                    # Sem alterações (rota fina de 2 linhas existente)
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Cabeçalho da arena | `ArenaTopBar` (`exitSize`, `centerAccessory`, `rightSlot`) | `space.xs`, `space.sm`, `space.md`, `layout.maxContentWidth` |
| Metadados de rodada, equipe e pacote | `ExpressiveTag` (`align="start"` / `align="center"`) | `component.tag.*`, `font.tag` |
| Cronômetro do turno | `ExpressiveTimer` | `component.timer.*` |
| Carta na testa e feedback de gesto | `FeedbackBurst` (`emphasis="soft"`) + Card hero | `component.card.bg`, `component.banner.success.border`, `component.card.borderLeader`, `color.action`, `color.success`, `color.highlight`, `font.display`, `font.label`, `radius.xl`, `border.focus`, `space.sm`, `space.md`, `space.lg`, `space.xl`, `space['2xl']` |
| Avisos e erros inline | `FeedbackBanner` | `component.banner.*`, `space.md` |
| Controles e ações de partida | `ExpressiveButton` (`primaryJumbo`, `successJumbo`, `tonalJumbo`, `tonal`, `outlined`) e `ExpressiveChip` | `component.button.*`, `component.chip.*`, `space.sm`, `space.md` |
| Contagem regressiva e confirmação de saída | `TurnCountdownOverlay` e `ConfirmModal` | `layout.modalMaxWidth`, `component.card.*`, `space.xs`, `space.sm`, `space.md`, `elevation.floating` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Infraestrutura / Hook (`tests/hooks/useQuemSouEuViewModel.test.ts`)**:
  - Verificar que `lockLandscape()` atua apenas em `handoff`, `countdown` e `playing`, e `unlockOrientation()` restaura a orientação ao entrar em `summary`, `finished` e `setup`.
  - Verificar que `requestExit` (em `setup`/`finished`) e `confirmExit` (em `handoff`, `countdown`, `playing`, `summary`) fecham o modal, mantêm timers/sensores pausados, aguardam `unlockOrientation()` e chamam `router.replace('/hub')` (nunca `router.dismissTo`).
- **Testes de Tela com Mock de ViewModel (`tests/mocks/quemSouEuScreen.mock.test.tsx`)**:
  - Validar renderização sem duplicação de `FeedbackBanner` em `setup`, `playing` (incluindo `sensorError` + `error`) e `summary`.
  - Validar layout em retrato e paisagem (`useWindowDimensions`), estabilidade do `foreheadCard` com `FeedbackBurst`, não-sobreposição de `TurnCountdownOverlay` com `ConfirmModal` e alinhamento em `summary`/`finished`.
- **Testes de Componente e Integração (`tests/components.test.tsx` e `tests/integration/quemSouEu.integration.test.tsx`)**:
  - Validar `ConfirmModal` com `supportedOrientations` e modo paisagem compacto, além do fluxo integrado de saída segura no `QuemSouEuScreen`.
