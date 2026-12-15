# 📋 Especificação de Funcionalidade (`spec.md`): feat-fade-through-todas-telas

- **Branch da Feature:** `feat/040-fade-through-todas-telas` (criada sobre `fix/039-aguardar-dados-fade-through`, PR #116)
- **Criado em:** 2026-12-01
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC01`–`UC12` (todas as telas), `RNF09` (Reduzir movimento)
- **Issue vinculada:** `#117` (continuação de `#100` e `#114`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Uma só transição no app inteiro (Prioridade: P1)

As specs 037 e 039 deram às abas (Início, Equipes e Placar) o *fade through* do M3, mas os jogos e a boas-vindas ainda usavam o slide de pilha. O usuário pediu a mesma animação em todas as telas (decisões de 2026-12-01: *fade through* também ao abrir e sair dos jogos; manter o splash da boas-vindas).

1. **Dado** o Início, **Quando** o usuário abre qualquer jogo, **Então** a tela do jogo entra com o *fade through* (opacidade `0 → 1`, escala `0,92 → 1`, `motion.duration.medium`), sem slide.
2. **Dado** um jogo, **Quando** o usuário sai (para Início, Equipes ou Placar, ou pelo voltar), **Então** a troca também não usa slide.
3. **Dado** um jogo que carrega dados, **Quando** a tela abre, **Então** a área fica vazia até os dados chegarem e só então anima; o texto de carregamento aparece apenas se a leitura passar de 300 ms (mesma regra da spec 039).
4. **Dado** um jogo em andamento, **Quando** ele muda de fase (ex.: passar a vez → jogando → fim), **Então** o *fade through* **não** se repete: ele só acontece na entrada da tela.
5. **Dado** a boas-vindas, **Quando** o app abre, **Então** o splash de abertura continua igual e o conteúdo entra com o *fade through* depois que o splash termina.
6. **Dado** "Reduzir movimento" ativo, **Quando** qualquer tela abre, **Então** o conteúdo aparece direto.

---

## 2. Requisitos *(Obrigatório)*

- **`RF-01`**: `src/app/_layout.tsx` desliga a animação de pilha para todas as rotas (`screenOptions.animation = 'none'`) e deixa de sobrescrever rota a rota (`BOTTOM_NAV_ROUTES` removido).
- **`RF-02`**: cada `return` das telas `quiz`, `mimica`, `forca`, `versiculo`, `quem-sou-eu`, `adedonha`, `desenho`, `termometro` e `cidade-dorme` tem `FadeThroughView` como raiz. Como a raiz é sempre o mesmo componente, o React mantém a mesma instância entre as fases e a animação roda uma vez por entrada na tela.
- **`RF-03`**: o `return` de carregamento dessas telas vira `<FadeThroughView ready={false} fallback={…} />`.
- **`RF-04`**: `welcome.tsx` envolve o conteúdo em `FadeThroughView` com `ready={!state.splashVisible && !state.loading}`.
- **`RF-05`**: `FadeThroughView.children` passa a ser opcional (permite o `return` de carregamento sem filhos).
- **`RF-06`**: nenhuma ViewModel muda.

---

## 3. Critérios de Sucesso *(Obrigatório)*

- **`CS-01`**: `npm run check` com 0 violações.
- **`CS-02`**: nenhuma rota usa slide de pilha; todas as telas usam `FadeThroughView`.
