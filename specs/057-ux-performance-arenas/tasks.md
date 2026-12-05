# Tasks 057 — Lista Ordenada

- [x] Criar Issue `#163` (principal) e Issues `#164` / `#165` (backlog) no GitHub.
- [x] Criar branch `feat/ux-performance-arenas` e artefatos em `specs/057-ux-performance-arenas/`.
- [x] Implementar `useHardwareBackGuard.ts` e `useAppBackgroundPause.ts` em `src/view/components/`.
- [x] Corrigir cronômetros em `useMimicaViewModel.ts`, `useQuizViewModel.ts`, `useVersiculoViewModel.ts` e `useTermometroViewModel.ts`.
- [x] Conectar `useHardwareBackGuard` e `useAppBackgroundPause` nas telas de arena em `src/view/`.
- [x] Aplicar `memo` em 5 componentes puros (`ExpressiveButton`, `ExpressiveChip`, `QuizOption`, `VersiculoOptionTile`, `SelectableOptionItem`) e migrar barras de progresso para `useNativeDriver: true` em `cidadeDormeCityPanel.tsx` e `cidadeDormeDaySection.tsx`.
- [x] Unificar `useReduceMotion` em `termometro.tsx` e `cidade-dorme.tsx`.
- [x] Criar testes em `tests/hooks/` (`useHardwareBackGuard.test.ts` e `useAppBackgroundPause.test.ts`) e validar tudo com `npm run check`.
