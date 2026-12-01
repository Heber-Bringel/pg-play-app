# 📋 Especificação de Funcionalidade (`spec.md`): fix-aguardar-dados-fade-through

- **Branch da Feature:** `fix/039-aguardar-dados-fade-through` (criada sobre `fix/037-sem-slide-barra-inferior`, PR #115)
- **Criado em:** 2026-12-01
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC01` (Hub), `UC02` (Equipes), `UC06` (Placar), `RNF09` (Reduzir movimento)
- **Issue vinculada:** `#114`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Trocar de aba sem piscar (Prioridade: P1)

Ao trocar de aba, `router.replace` recria a tela e a ViewModel começa com `loading = true`. Hoje a tela inteira vira o estado "Carregando…" (sem cabeçalho nem barra inferior) por alguns milissegundos e só depois o conteúdo entra com o *fade through* (spec 037). Essa troca de layout no meio parece um piscar.

1. **Dado** qualquer uma das três telas, **Quando** o usuário toca em outra aba, **Então** a `ShortNavigationBar` continua visível e parada durante todo o carregamento, e a área de conteúdo fica vazia na cor `surface`.
2. **Dado** que os dados chegam, **Quando** `loading` vira `false`, **Então** o conteúdo entra com o *fade through* já preenchido (a animação só começa depois dos dados).
3. **Dado** que a leitura demora mais que `motion.duration.medium` (300 ms), **Quando** esse tempo passa, **Então** o texto "Carregando…" aparece na área de conteúdo, com a barra inferior ainda visível.
4. **Dado** "Reduzir movimento" ativo, **Quando** os dados chegam, **Então** o conteúdo aparece direto, sem animar.

---

## 2. Requisitos *(Obrigatório)*

- **`RF-01`**: `FadeThroughView` ganha `ready?: boolean` (padrão `true`) e `fallback?: React.ReactNode`. Com `ready = false` não renderiza os filhos e mantém o progresso em `0`; o `fallback` só aparece depois de `motion.duration.medium`. Quando `ready` vira `true`, executa o *fade through*.
- **`RF-02`**: `src/view/index.tsx`, `teams.tsx` e `scoreboard.tsx` removem o retorno antecipado de `loading` e passam `ready={!state.loading}` e o texto de carregamento como `fallback`, mantendo a `ShortNavigationBar` sempre montada. Os estados de erro não mudam.
- **`RF-03`**: as ViewModels não mudam.
- **`RF-04`**: testes de regressão em `tests/components/fadeThroughView.test.tsx` e nos testes de tela (`tests/mocks/*Screen.mock.test.tsx`).

---

## 3. Critérios de Sucesso *(Obrigatório)*

- **`CS-01`**: `npm run check` com 0 violações.
- **`CS-02`**: durante `loading`, as três telas renderizam a `ShortNavigationBar` e não mostram "Carregando…" antes de 300 ms.
