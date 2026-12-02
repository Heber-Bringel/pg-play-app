# 🏗️ Plano de Implementação Técnica (`plan.md`): feat-fade-through-todas-telas

- **Branch:** `feat/040-fade-through-todas-telas`
- **Data:** 2026-12-01
- **Issue:** `#117` (continuação de `#100` e `#114`)

## 1. Resumo Técnico

Padroniza o *fade through* (specs 037/039) em todas as telas. O `Stack` passa a usar `animation: 'none'` globalmente. Nas telas de jogo, em vez de reestruturar cada tela (várias têm retornos por fase), cada `return` ganha `FadeThroughView` como raiz: o React reconcilia o mesmo tipo de componente na mesma posição, então a instância (e a animação) é reaproveitada entre as fases e o *fade through* roda só na montagem. O `return` de carregamento vira `ready={false}` + `fallback`, reaproveitando a regra da spec 039. Na boas-vindas, o conteúdo espera o splash terminar.

## 2. Verificação Constitucional

- [x] **Artigo II (Rotas Finas)**: só `_layout.tsx` muda em `src/app/`, importando apenas `expo-router` e o que já importava.
- [x] **Artigo II (View só renderiza)**: telas importam apenas `@/view/components/fadeThroughView`; sem `expo-router`, `usecase`, `infra` ou `di`.
- [x] **Design System**: `motion.duration.medium`; sem cores literais.

## 3. Arquivos

```text
src/app/_layout.tsx
src/view/components/fadeThroughView.tsx
src/view/welcome.tsx
src/view/{quiz,mimica,forca,versiculo,quem-sou-eu,adedonha,desenho,termometro,cidade-dorme}.tsx
tests/components/rootLayoutTransitions.test.tsx
tests/mocks/{welcome,quiz,mimica,forca,adedonha,desenho,termometro,cidadeDorme}Screen.mock.test.tsx
```
