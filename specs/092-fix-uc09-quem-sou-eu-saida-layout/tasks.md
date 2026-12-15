# ✅ Lista de Tarefas (`tasks.md`): Correção de Saída Segura e Alinhamento Visual no Quem Sou Eu? (`UC09`)

- **Input:** `specs/092-fix-uc09-quem-sou-eu-saida-layout/spec.md` e `specs/092-fix-uc09-quem-sou-eu-saida-layout/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`infra` → `viewmodel` → `view` → `tests` → `check`)
- **Receitas do Harness:** `/revisar-arquitetura`

---

## Fase 1: Infraestrutura de Orientação (`src/infra/`)
*Objetivo: Garantir restauração determinística da orientação retrato padrão do app ao desbloquear.*

- [x] **T001** Atualizar `ExpoScreenOrientationService.unlock()` em `src/infra/services/expoScreenOrientationService.ts` para restaurar `OrientationLock.PORTRAIT_UP` com fallback seguro para `unlockAsync()`

---

## Fase 2: ViewModel — Navegação Segura e Ciclo de Orientação (`src/viewmodel/`)
*Objetivo: Eliminar o fechamento abrupto ao sair da partida e restringir o modo paisagem às fases na testa.*

- [x] **T002** Atualizar o controle de orientação por fase em `src/viewmodel/useQuemSouEuViewModel.ts` para travar paisagem apenas em `handoff`, `countdown` e `playing`, desbloqueando em `setup`, `summary` e `finished`
- [x] **T003** Substituir `router.dismissTo('/hub')` por fluxo seguro com `router.replace('/hub')` em `src/viewmodel/useQuemSouEuViewModel.ts`, fechando `ConfirmModal`, mantendo timers/sensores suspensos (`isExiting`) e aguardando `unlockOrientation()` antes da navegação

---

## Fase 3: View e Componentes — Correção de Layout, Modais e Duplicações (`src/view/`)
*Objetivo: Remover banners duplicados, estabilizar o card da testa e o cabeçalho em paisagem e suportar paisagem no `ConfirmModal`.*

- [x] **T004** Atualizar `src/view/components/confirmModal.tsx` com `supportedOrientations={['portrait', 'landscape']}`, `maxHeight: '100%'` e organização compacta em modo paisagem (`width > height`)
- [x] **T005** Remover `FeedbackBanner` duplicados em `src/view/quem-sou-eu.tsx` nas fases `playing`, `setup` e `summary`, e evitar montagem simultânea de `TurnCountdownOverlay` e `ConfirmModal`
- [x] **T006** Reorganizar `ArenaTopBar`, `foreheadCard`, `compactStage` e alinhamento de tags/textos em `src/view/quem-sou-eu.tsx` para retrato e paisagem usando exclusivamente tokens de `@/view/theme`

---

## Fase 4: Testes de Regressão e Verificação (`tests/`)
*Objetivo: Cobrir todos os cenários da Issue `#230` em hook, componente, tela mockada e integração.*

- [x] **T007** Atualizar testes de hook em `tests/hooks/useQuemSouEuViewModel.test.ts` cobrindo saída segura em todas as fases com `router.replace('/hub')` e desbloqueio de orientação em `summary`/`finished`
- [x] **T008** Criar suíte `tests/mocks/quemSouEuScreen.mock.test.tsx` e atualizar `tests/components.test.tsx` e `tests/integration/quemSouEu.integration.test.tsx` cobrindo unicidade de banners, layout retrato/paisagem e `ConfirmModal` em paisagem
- [x] **T009** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) garantindo **0 violações e 0 erros**
