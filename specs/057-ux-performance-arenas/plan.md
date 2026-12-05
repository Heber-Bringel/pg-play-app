# Plan 057 — Arquitetura MVVM e Design System

- **Issue vinculada:** `#163`
- **Constitution Check:** Aprovado (7 camadas preservadas; `BackHandler` e `AppState` isolados em `src/view/components/`; zero cores literais; zero `any`, `React.FC`, `export default function` ou `interface Props`).

## Mapeamento por Camada
- **`src/viewmodel/`:**
  - `useMimicaViewModel.ts`, `useQuizViewModel.ts`, `useVersiculoViewModel.ts`, `useTermometroViewModel.ts`: correção de cronômetros (sem efeitos em updaters funcionais e sem reinício de `setInterval` por dependências voláteis).
- **`src/view/components/`:**
  - `useHardwareBackGuard.ts`: hook reutilizável para `BackHandler`.
  - `useAppBackgroundPause.ts`: hook reutilizável para `AppState`.
  - `letterKey.tsx`, `expressiveButton.tsx`, `expressiveChip.tsx`, `expressiveTag.tsx`, `gameCard.tsx`, `quizOption.tsx`, `versiculoOptionTile.tsx`, `selectableOptionItem.tsx`: otimização com `React.memo`.
  - `cidadeDormeCityPanel.tsx`, `cidadeDormeDaySection.tsx`: barras de progresso migradas para `transform: [{ scaleX }]` com `useNativeDriver: true`.
- **`src/view/`:**
  - Arenas (`mimica.tsx`, `quiz.tsx`, `forca.tsx`, `quem-sou-eu.tsx`, `versiculo.tsx`, `termometro.tsx`, `desenho.tsx`, `cidade-dorme.tsx`, `adedonha.tsx`): conexão de `useHardwareBackGuard` e `useAppBackgroundPause`.
  - `termometro.tsx` e `cidade-dorme.tsx`: unificação de `useReduceMotion`.
- **`tests/`:**
  - `tests/hooks/useHardwareBackGuard.test.ts` e `tests/hooks/useAppBackgroundPause.test.ts`.
  - Testes de cronômetro em `tests/hooks/` para `useMimicaViewModel`, `useQuizViewModel` e `useVersiculoViewModel`.
