# 🏗️ Plano de Implementação Técnica (`plan.md`): fix-quiz-progresso-no-card

- **Branch:** `fix/036-quiz-progresso-no-card`
- **Data:** 2026-11-30

## 1. Resumo Técnico

Só a View muda: o texto de progresso (`state.currentQuestionIndex + 1` / `state.totalQuestions`) passa do topo para o `playersTag` do `GameCard` da pergunta, substituindo `categoria · +10 pts`. Nenhum estado, regra ou token novo.

## 2. Verificação Constitucional

- [x] **Artigo II (View Burra)**: só `src/view/quiz.tsx`.
- [x] **Artigo III (Design System)**: reutiliza `GameCard` e `ExpressiveTag`.

## 3. Arquivos

```text
src/view/quiz.tsx
tests/mocks/quizScreen.mock.test.tsx
```
