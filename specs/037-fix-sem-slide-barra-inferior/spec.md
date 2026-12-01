# 📋 Especificação de Funcionalidade (`spec.md`): fix-sem-slide-barra-inferior

- **Branch da Feature:** `fix/037-sem-slide-barra-inferior`
- **Criado em:** 2026-11-30
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC01` (Hub), `UC02` (Equipes), `UC06` (Placar) — navegação pela `ShortNavigationBar`
- **Issue vinculada:** `#100`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Trocar de aba sem slide lateral (Prioridade: P1)

Início, Equipes e Placar estão no mesmo nível da barra inferior. Hoje a troca entre elas usa o slide horizontal de pilha do `Stack`, que dá a impressão de "entrar" numa tela mais funda.

1. **Dado** qualquer uma das três telas, **Quando** o usuário toca em outra aba da `ShortNavigationBar`, **Então** a nova tela aparece com **fade**, sem slide lateral.
2. **Dado** o Início, **Quando** o usuário abre um jogo, **Então** a tela do jogo continua entrando com a transição padrão (slide).

---

## 2. Requisitos *(Obrigatório)*

- **`RF-01`**: `src/app/_layout.tsx` registra `index`, `teams` e `scoreboard` (`BOTTOM_NAV_ROUTES`) como `Stack.Screen` com `options={{ animation: 'fade' }}`; as demais rotas seguem o padrão do `Stack`.
- **`RF-02`**: as ViewModels (`useHubViewModel`, `useTeamsViewModel`, `useScoreboardViewModel`) não mudam: a navegação continua nelas (`router.replace`/`router.push`).
- **`RF-03`**: teste de regressão em `tests/components/rootLayoutTransitions.test.tsx`.

---

## 3. Critérios de Sucesso *(Obrigatório)*

- **`CS-01`**: `npm run check` com 0 violações.
