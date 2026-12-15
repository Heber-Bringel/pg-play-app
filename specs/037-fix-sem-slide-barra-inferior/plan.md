# 🏗️ Plano de Implementação Técnica (`plan.md`): fix-sem-slide-barra-inferior

- **Branch:** `fix/037-sem-slide-barra-inferior`
- **Data:** 2026-11-30
- **Issue:** `#100`

## 1. Resumo Técnico

O `Stack` nativo não oferece o *fade through* do M3. As três rotas da barra inferior passam a usar `animation: 'none'` no `_layout.tsx` (troca instantânea da pilha), e cada tela envolve seu conteúdo rolável no `FadeThroughView`, que anima opacidade `0 → 1` e escala `0,92 → 1` com `Animated` do React Native em `motion.duration.medium` (300 ms). A `ShortNavigationBar` fica fora do componente e permanece parada. Abrir um jogo continua com slide. Nenhuma ViewModel muda e nenhuma biblioteca nova é instalada.

## 2. Verificação Constitucional

- [x] **Artigo II (Rotas Finas)**: só `_layout.tsx`, que pode importar `expo-router`.
- [x] **Artigo II (Navegação na ViewModel)**: chamadas de `router` continuam nas ViewModels.
- [x] **Design System**: duração `motion.duration.medium`; sem cores literais.

## 3. Arquivos

```text
src/app/_layout.tsx
src/view/components/fadeThroughView.tsx
src/view/index.tsx
src/view/teams.tsx
src/view/scoreboard.tsx
tests/__mocks__/react-native.tsx (Easing)
tests/components/rootLayoutTransitions.test.tsx
tests/components/fadeThroughView.test.tsx
```
