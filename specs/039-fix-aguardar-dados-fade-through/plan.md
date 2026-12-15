# 🏗️ Plano de Implementação Técnica (`plan.md`): fix-aguardar-dados-fade-through

- **Branch:** `fix/039-aguardar-dados-fade-through`
- **Data:** 2026-12-01
- **Issue:** `#114`

## 1. Resumo Técnico

O `FadeThroughView` passa a controlar o carregamento da área de conteúdo: enquanto `ready` é `false`, ele não renderiza os filhos, fica com opacidade `0` e agenda (`setTimeout` de `motion.duration.medium`) a exibição do `fallback`. Quando `ready` vira `true`, dispara a mesma animação da spec 037. As três telas deixam de ter o retorno antecipado de `loading`: a estrutura `View` raiz + `FadeThroughView` + `ShortNavigationBar` fica montada desde o primeiro render. Nenhuma ViewModel muda.

## 2. Verificação Constitucional

- [x] **Artigo II (View só renderiza)**: o atraso do `fallback` é apresentação (sem regra de negócio); nenhuma tela importa `expo-router`, `usecase`, `infra` ou `di`.
- [x] **Design System**: atraso e duração em `motion.duration.medium`; sem cores literais; fundo `surface` herdado da tela.

## 3. Arquivos

```text
src/view/components/fadeThroughView.tsx
src/view/index.tsx
src/view/teams.tsx
src/view/scoreboard.tsx
tests/components/fadeThroughView.test.tsx
tests/mocks/hubScreen.mock.test.tsx
tests/mocks/teamsScreen.mock.test.tsx
tests/mocks/scoreboardScreen.mock.test.tsx
```
