# 📋 Especificação de Funcionalidade (`spec.md`): fix-quiz-progresso-no-card

- **Branch da Feature:** `fix/036-quiz-progresso-no-card`
- **Criado em:** 2026-11-30
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC04` (Quiz Relâmpago)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Progresso dentro do card da pergunta (Prioridade: P1)

Na fase `playing` do Quiz, o topo mostrava *"Pergunta 1/3"* e o card da pergunta mostrava a tag *"Bíblico · +10 pts"*. O grupo prefere ver o progresso junto da pergunta e não precisa da categoria nem da pontuação ali (os pontos já aparecem no botão e no modal de resposta).

1. **Dado** a fase `playing`, **Então** a tag do card da pergunta mostra *"Pergunta X/Y"*.
2. **Dado** a fase `playing`, **Então** o topo mostra só *Sair* e a equipe da vez, sem repetir o progresso.
3. **Dado** a fase `playing`, **Então** a tag *"[Categoria] · +10 pts"* não aparece mais.

---

## 2. Requisitos *(Obrigatório)*

- **`RF-01`**: `src/view/quiz.tsx` passa `Pergunta ${n}/${total}` ao `playersTag` do `GameCard` e remove a `ExpressiveTag` de progresso do topo.
- **`RF-02`**: teste em `tests/mocks/quizScreen.mock.test.tsx`.

---

## 3. Critérios de Sucesso *(Obrigatório)*

- **`CS-01`**: `npm run check` com 0 violações.
