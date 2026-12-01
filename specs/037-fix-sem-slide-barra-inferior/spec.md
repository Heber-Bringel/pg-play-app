# 📋 Especificação de Funcionalidade (`spec.md`): fix-sem-slide-barra-inferior

- **Branch da Feature:** `fix/037-sem-slide-barra-inferior`
- **Criado em:** 2026-11-30
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC01` (Hub), `UC02` (Equipes), `UC06` (Placar) — navegação pela `ShortNavigationBar`
- **Issue vinculada:** `#100`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Trocar de aba com "fade through" do M3 (Prioridade: P1)

Início, Equipes e Placar estão no mesmo nível da barra inferior. O slide de pilha padrão do `Stack` dava a impressão de "entrar" numa tela mais funda. Fade simples e slide no sentido da aba (como virar página) foram testados e rejeitados pelo usuário em 2026-12-01; a escolha final é o **fade through** do Material 3, indicado para destinos da barra de navegação.

1. **Dado** qualquer uma das três telas, **Quando** o usuário toca em outra aba da `ShortNavigationBar`, **Então** o conteúdo da nova tela aparece crescendo de 92% para 100% enquanto surge (`motion.duration.medium`, curva *emphasized decelerate*), sem slide lateral, e a barra inferior não se mexe.
2. **Dado** "Reduzir movimento" ativo (`RNF09`), **Quando** o usuário troca de aba, **Então** o conteúdo aparece direto, sem animação.
3. **Dado** o Início, **Quando** o usuário abre um jogo, **Então** a tela do jogo continua entrando com a transição padrão (slide).

---

## 2. Requisitos *(Obrigatório)*

- **`RF-01`**: `src/app/_layout.tsx` registra `index`, `teams` e `scoreboard` (`BOTTOM_NAV_ROUTES`) como `Stack.Screen` com `options={{ animation: 'none' }}`; as demais rotas seguem o padrão do `Stack`.
- **`RF-02`**: novo componente `src/view/components/fadeThroughView.tsx` (`FadeThroughView`) anima opacidade e escala (`FADE_THROUGH_INITIAL_SCALE = 0.92`) na montagem e respeita "Reduzir movimento"; `src/view/index.tsx`, `teams.tsx` e `scoreboard.tsx` envolvem o conteúdo rolável nele, deixando a `ShortNavigationBar` fora.
- **`RF-03`**: as ViewModels não mudam: a navegação continua nelas (`router.replace`/`router.push`).
- **`RF-04`**: testes em `tests/components/rootLayoutTransitions.test.tsx` e `tests/components/fadeThroughView.test.tsx`.

---

## 3. Critérios de Sucesso *(Obrigatório)*

- **`CS-01`**: `npm run check` com 0 violações.
