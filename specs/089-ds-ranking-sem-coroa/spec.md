# 📋 Especificação de Funcionalidade (`spec.md`): 1º Lugar Só com o Número no Ranking

- **Branch:** `refactor/248-ranking-sem-coroa`
- **Criado em:** 2026-12-14
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC06` (Placar), `UC08` (Adedonha) e `UC12` (Desenho Relâmpago) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#248`
- **Protótipo:** Figma `pg-play-app`, página `24 · Issue #248 · Ranking · 1º lugar só com o número (Protótipo)` — https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=303-2

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Placar com a posição em todas as linhas (Prioridade: P1)

Como **Líder do PG**, quero que o 1º lugar do Placar mostre o número `1º` como as demais equipes, para ler o ranking de um jeito só, sem um card mais alto que os outros.

**Por que esta prioridade:** é a tela citada na revisão visual e a mais usada no encontro.

**Como testar independentemente:** pontuar duas equipes, abrir o Placar e comparar o 1º card com os demais.

**Cenários de Aceitação:**

1. **Dado** que uma equipe lidera, **Quando** o Líder abre o Placar, **Então** o 1º card mostra o círculo com `1º`, sem coroa e sem a etiqueta "Líder", e tem a mesma altura dos demais.
2. **Dado** que uma equipe lidera, **Quando** o Líder lê o card de resumo, **Então** vê só a contagem de equipes e pontos, sem a linha "Líder: [equipe]".
3. **Dado** que duas equipes empatam na liderança, **Quando** o Líder abre o Placar, **Então** o resumo continua mostrando "Empate na liderança".
4. **Dado** que nenhuma equipe pontuou, **Quando** o Líder abre o Placar, **Então** o resumo continua convidando a jogar uma dinâmica.
5. **Dado** que o leitor de tela está ativo, **Quando** foca o 1º card, **Então** ouve a posição, o nome e os pontos (ex.: "1º lugar, líder: Equipe A, 120 pontos").

### História de Usuário 2 — Classificação Final da Adedonha com o número (Prioridade: P1)

Como **jogador da Adedonha**, quero que a Classificação Final mostre a posição num círculo em todas as linhas, igual à Classificação Parcial.

**Cenários de Aceitação:**

1. **Dado** que a partida terminou, **Quando** o jogador vê a Classificação Final, **Então** cada linha tem um círculo com a posição, sem coroa, mão ou pessoa, e o nome aparece sem o prefixo `Nº ·`.
2. **Dado** que a partida terminou, **Quando** o jogador vê o banner de vitória, **Então** a etiqueta "Campeão Geral" com coroa continua lá.
3. **Dado** que um jogador ganhou "Mão Mais Rápida", **Quando** aparece na Classificação Final, **Então** o destaque continua no texto da linha.

### História de Usuário 3 — Destaques do Desenho sem repetir o campeão (Prioridade: P2)

Como **jogador do Desenho Relâmpago**, quero que os Destaques da Sala tragam só o que o pódio não mostra.

**Cenários de Aceitação:**

1. **Dado** que a partida terminou com Melhor Artista ou Olho de Águia, **Quando** o jogador vê os Destaques da Sala, **Então** não há a linha "Campeão: [nome]".
2. **Dado** que não há Melhor Artista nem Olho de Águia, **Quando** a partida termina, **Então** o card Destaques da Sala não aparece.

### História de Usuário 4 — Ranking lúdico em todas as telas com placar (Prioridade: P2)

Pedido do usuário na revisão do PR `#249` (2026-12-14): *"Deixa melhor, mais lúdico, seguindo o M3 Expressive"*, aplicado a **todas as telas que têm placar**, mantendo a barra de distância até o 1º.

Como **jogador ou Líder do PG**, quero que o ranking tenha formas, cores e movimento do M3 Expressive, para a classificação parecer parte do jogo e não uma tabela.

**Como testar independentemente:** pontuar quatro equipes, abrir o Placar e cada tela de resultado listada abaixo, com e sem "Reduzir movimento".

**Cenários de Aceitação:**

1. **Dado** um ranking com quatro ou mais posições, **Quando** a lista aparece, **Então** o número do 1º fica numa forma de sol dourada, o do 2º num biscoito (`action`), o do 3º num trevo (`secondary`) e os demais num círculo neutro, sempre com o número visível.
2. **Dado** uma lista de ranking, **Quando** aparece, **Então** cada linha tem uma barra fina com a proporção dos pontos em relação ao 1º; o 1º tem a barra cheia.
3. **Dado** que ninguém pontuou, **Quando** a lista aparece, **Então** todas as barras ficam vazias, sem divisão por zero.
4. **Dado** que "Reduzir movimento" está desligado, **Quando** a lista aparece, **Então** as formas entram com escala e giro curtos com mola (`spring.spatial`), de cima para baixo, e as barras crescem com `spring.effects`.
5. **Dado** que "Reduzir movimento" está ligado, **Quando** a lista aparece, **Então** formas e barras já aparecem no estado final.
6. **Dado** o leitor de tela, **Quando** foca uma linha, **Então** ouve posição, nome e pontos; a forma e a barra não são anunciadas separadamente.

**Telas:** Placar (`RankingTeamRow`), Adedonha (Classificação Parcial e Final), Forca (Placar Parcial), Complete a Frase (Resultado da Partida), Desenho (Placar da Sala e Classificação Completa) e as formas nos pódios da tela inicial e do Desenho.

### Casos de Borda

- **Empate:** o Placar já não marca líder quando há empate (`leaderTeam` nulo); nenhum card recebe o destaque amarelo.
- **Contraste:** o círculo do 1º usa `color.highlight` com texto `color.onHighlight`, nos temas claro e escuro.
- **Escala de fonte:** o `1º` segue `maxFontSizeMultiplier` como os demais números.

---

## 2. Requisitos da Funcionalidade

- **`RF-01`**: `RankingTeamRow` mostra `Nº` no círculo em todas as posições e não renderiza a etiqueta "Líder".
- **`RF-02`**: O 1º lugar mantém fundo `card.bgHighlight`, borda `card.borderLeader` e círculo `color.highlight`.
- **`RF-03`**: O rótulo de acessibilidade continua anunciando posição, nome e pontos.
- **`RF-04`**: O resumo do Placar perde só a linha "Líder: [equipe]".
- **`RF-05`**: A Classificação Final da Adedonha usa o mesmo círculo de posição da Classificação Parcial.
- **`RF-06`**: Os Destaques da Sala do Desenho perdem a linha "Campeão"; o card só aparece com Melhor Artista ou Olho de Águia.
- **`RF-07`**: O Design System registra a regra: ranking nunca troca o número da posição por ícone.
- **`RF-08`**: Novo componente `RankShapeBadge`: número da posição dentro de uma forma da *Shape Library* do M3 Expressive, com cor e forma por posição (tokens `rankBadge.*` + `podium.*BadgeBg`).
- **`RF-09`**: Novo componente `RankProgressBar`: barra decorativa de `8 dp` com a razão `pontos / pontos do 1º`, limitada a `0–1`.
- **`RF-10`**: `RankingTeamRow` passa a usar os dois componentes, com pontos em destaque, e ganha variante `compact`, `subtitle` e `scoreLabel` para servir às listas dos jogos.
- **`RF-11`**: Entrada com mola respeitando `useReduceMotion` (memória do projeto: componentes novos ou alterados usam `motion.spring`).

### Fora de escopo

- Coroa do **Moderador** nos lobbies e no aviso de troca de moderação.
- Etiqueta "Campeão Geral" do banner de vitória da Adedonha e frase "Campeão Geral: …" no cabeçalho do pódio do Desenho, que são o momento da comemoração.
- Fundo amarelo e borda do card do 1º lugar.
- Use Cases e ViewModels: `leaderTeam` e `awards.generalChampion` continuam no domínio.

---

## 3. Critérios de Sucesso

- **`CS-01`**: Nenhuma linha de ranking troca o número da posição por ícone.
- **`CS-02`**: No Placar, o card do 1º não tem a etiqueta "Líder".
- **`CS-03`**: Testes cobrem `1º` no círculo, ausência da coroa, ausência de "Líder:" no resumo e de "Campeão:" nos destaques.
- **`CS-04`**: Conferido nos temas claro e escuro.
- **`CS-05`**: `npm run check` com **0 violações**.
