# 📋 Especificação de Funcionalidade (`spec.md`): Roleta da Adedonha como rolo de caça-níquel deitado

- **Branch da Feature:** `feat/209-adedonha-roleta-slot`
- **Criado em:** 2026-12-08
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC08` (`RF21`, `RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#209`
- **Protótipo (Figma):** [18 · Issue #209 · Adedonha · Roleta caça-níquel](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=224-3) (animado, 5,6 s)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Sorteio da letra com cara de roleta (Prioridade: P1)

Como **jogador da Adedonha Bíblica**, quero ver a letra da rodada sendo sorteada num **rolo de caça-níquel deitado** que percorre as letras, desacelera e trava na letra sorteada, para o sorteio ter emoção e ficar claro para todo o grupo.

**Por que esta prioridade:** hoje a "roleta" troca a letra 6 vezes em ~0,5 s (9 letras fixas) — rápido demais e sem cara de sorteio, contrariando o `UC08` ("a Roleta Expressiva do Alfabeto gira com física de mola e trava na letra da rodada").

**Como testar independentemente:** renderizar o rolo com as letras da rodada e uma letra final; verificar a sequência de peças, o deslocamento final centrado na letra sorteada, as molas usadas e o aviso de término.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador girou a roleta e a rodada entrou em preenchimento, **Quando** a tela da rodada aparece, **Então** abre por cima da tela um **modal** *"Sorteando a letra..."* (fundo escurecido) com um rolo horizontal das **letras disponíveis da rodada**.
2. **Dado** o rolo em movimento, **Quando** ele percorre as letras (2 voltas), **Então** desacelera (curva *emphasized decelerate*), passa um pouco do ponto e **trava na letra sorteada** com `motion.spring.spatial` (~3 s no total).
3. **Dado** o rolo travado, **Quando** a peça central pulsa, **Então** o modal fecha e a letra **"cai"** no selo **LETRA** do cabeçalho com mola.
4. **Dado** um jogador entrando no meio da rodada ou atualizando a tela, **Quando** a rodada já estava em andamento, **Então** a animação toca uma vez por rodada (mesma regra de hoje, por `rodada:letra`).

### História de Usuário 3 — Destaque e impacto da letra sorteada (Prioridade: P1)

1. **Dado** o rolo travado na letra sorteada, **Quando** a trava termina, **Então** a letra ganha destaque no centro, **salta** na tela (mola `spatial`), uma **onda de choque** se expande e **partículas** nas cores do tema **explodem** em volta, marcando o início da rodada; em seguida o modal fecha e a letra cai no selo.

### História de Usuário 4 — O cronômetro não corre durante a roleta (Prioridade: P1)

1. **Dado** que o Moderador girou a roleta, **Quando** o servidor abre o preenchimento, **Então** o prazo da rodada (`phaseEndsAt`) é marcado **5 s depois** (`ADEDONHA_LETTER_REVEAL_SECONDS`), o tempo da revelação.
2. **Dado** a revelação em andamento, **Quando** o jogador olha o cronômetro, **Então** ele fica parado na duração cheia e só começa a contar quando a letra cai no selo — igual para todos.

### História de Usuário 5 — Sons da roleta (Prioridade: P2)

1. **Dado** o rolo arrancando, **Quando** a animação começa, **Então** toca um único som de giro (`roleta-giro.wav`) com cliques espaçados no mesmo ritmo de desaceleração do rolo.
2. **Dado** o rolo travando, **Quando** ele para na letra, **Então** toca um "clac" com sino (e pulso leve, exceto com "Reduzir movimento").
3. **Dado** a letra saltando, **Quando** as partículas explodem, **Então** toca um "pop" com arpejo brilhante e o aparelho vibra; com o som desligado nas preferências, só vibra.

### História de Usuário 2 — Reduzir movimento (Prioridade: P1)

1. **Dado** "Reduzir movimento" ativo no aparelho, **Quando** a rodada começa, **Então** não há rolo nem queda: a letra aparece direto no selo (`RNF09`).

---

## 2. Requisitos

- **RF21:** o rolo para **exatamente** em `room.currentLetter` (a letra é sorteada aleatoriamente em `AdedonhaUseCases.spinRoulette` sobre as disponíveis, respeitando `usedLetters` e `excludeHardLetters`; a animação é só visual e igual para todos).
- **RNF09:** sem animação com "Reduzir movimento".
- **RNF (Design System):** apenas tokens de `@/view/theme` (`space.container` para a peça, `space.sm` entre peças, `radius.md`, `border.thin`/`border.focus`, `color.action`, `motion.spring.spatial`/`effects`, `motion.duration.*`).
