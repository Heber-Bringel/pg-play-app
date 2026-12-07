# 📋 Especificação de Funcionalidade (`spec.md`): fix-forca-alinhamento-padronizacao

- **Branch da Feature:** `fix/172-forca-alinhamento-padronizacao`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC05` (`RF13–RF15`, `RNF04`, `RNF07`, `RNF08`, `RNF10`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#172`
- **Protótipo Figma (aprovado):** https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=164-538

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Centralização real do título no cabeçalho de arena (`ArenaTopBar`) (Prioridade: P1)

Como jogador ou líder do Pequeno Grupo visualizando uma arena (como `Jogo da Forca` ou `Equipe 1 / Rodada 1 de 1`), quero que o nome do jogo e o título da equipe fiquem centralizados no eixo real da tela, sem deslocamento lateral causado pela largura maior do botão `← Sair`.

**Por que esta prioridade:** A assimetria entre o botão `← Sair` à esquerda e o espaçador fixo de `48 dp` (ou botão de ícone `48 dp`) à direita desloca visualmente todos os títulos do `ArenaTopBar` para a direita.

**Como testar independentemente:** Renderizar `ArenaTopBar` com `title` sem `rightSlot` e com `rightSlot` compacto, simulando eventos de `onLayout` nos slots laterais e verificando a simetria de larguras sem uso de `position: 'absolute'`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o `ArenaTopBar` renderiza `← Sair` à esquerda (`108 dp`) e `title="Jogo da Forca"` sem `rightSlot`, **Quando** o layout mede o botão esquerdo, **Então** o espaçador direito não acessível assume largura igual (`108 dp`), mantendo o título centralizado no eixo real da tela sem sobreposição.
2. **Dado** que o `ArenaTopBar` renderiza `← Sair` (`108 dp`) e um `rightSlot` menor (`48 dp`) com `title="Equipe 1"`, **Quando** ambos os slots são medidos, **Então** ambos os slots recebem `minWidth: 108 dp` (até o teto `space['3xl'] * 2`), mantendo o centro equilibrado.

---

### História de Usuário 2 — Alinhamento centralizado de `ExpressiveTag` nos cards da Forca (Prioridade: P1)

Como participante da dinâmica `Passa-Celular` ou da partida ativa da Forca, quero que as tags informativas (`Passa-Celular · Rodada 1 de 1` e categoria da palavra) fiquem centralizadas dentro dos cards centralizados (`handoffCard` e `arenaCard`), em vez de ficarem encostadas à esquerda.

**Por que esta prioridade:** `ExpressiveTag` declarava `alignSelf: 'flex-start'` fixo, quebrando o alinhamento `alignItems: 'center'` dos cards centrados.

**Como testar independentemente:** Renderizar `ExpressiveTag` com `align="center"` e renderizar `ForcaScreen` nas fases `pass-turn` e `playing`, validando `alignSelf: 'center'`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** o card `handoffCard` na fase `pass-turn`, **Quando** a tela exibe o avatar da equipe e a tag `Passa-Celular · Rodada 1 de 1`, **Então** a tag é renderizada com `align="center"` (`alignSelf: 'center'`), alinhada ao centro com os demais elementos.
2. **Dado** o card `arenaCard` na fase `playing`, **Quando** a tela exibe a categoria da palavra secreta, **Então** a `ExpressiveTag` da categoria também respeita `align="center"`.

---

### História de Usuário 3 — Respiro da palavra, boneco compacto e resultado sem quebra de palavra (Prioridade: P1)

Como jogador do Jogo da Forca, quero que palavras médias/longas (como `"INDONÉSIA"`, 9 letras) tenham folga lateral nas lacunas durante o jogo, não deixem um vão vertical vazio com `0` erros e não quebrem no meio da palavra nem empurrem o botão Jumbo para fora da tela na fase de resultado.

**Por que esta prioridade:** Garante leitura rápida à distância (`RNF04`), ergonomia em telas padrão (`390×844`) e conformidade com os tokens de componente (`card.borderSuccess` e `card.borderError`).

**Como testar independentemente:** Renderizar `HangmanFigure` com `0` erros e `compact={true}`, além de `ForcaScreen` nas fases `playing` e `word-result` com palavra de 9 letras (`INDONÉSIA`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** `HangmanFigure` com `0` erros (`partsCount === 0`), **Quando** renderizado na fase `playing`, **Então** exibe apenas o pedestal em altura compacta (`28 dp`), eliminando o vão morto vertical.
2. **Dado** uma palavra de 8 ou 9 letras na fase `playing`, **Quando** `ForcaScreen` calcula o layout dos slots, **Então** ativa `isCompactWord` (`>= 8` letras) garantindo folga lateral dentro de `arenaCard`.
3. **Dado** a fase `word-result` com derrota em palavra de 7 a 10 letras (ex.: `"INDONÉSIA"`), **Quando** o card `resultHeroCardLoss` é exibido, **Então** usa `card.borderError`, `HangmanFigure` em modo `compact`, os tiles da palavra permanecem em 1 única linha (`flexWrap: 'nowrap'`) e o botão Jumbo inferior fica visível acima da dobra.

---

### Casos de Borda (Edge Cases)

- Quando `rightSlot` em outra tela é maior que `space['3xl'] * 2` (`128 dp`), a simetria automática é limitada para não comprimir o `centerSlot` nem causar truncamento excessivo.
- Quando uma palavra composta na fase `word-result` tem múltiplas palavras ou segmento maior que `10` caracteres, permite quebra apenas entre palavras ou em segmentos extremos sem cortar letras fora da largura útil.
- Quando `align` é omitido em `ExpressiveTag`, o comportamento padrão permanece `'start'` (`alignSelf: 'flex-start'`), preservando todas as demais telas do app.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais / Não Funcionais (`RF` / `RNF`)
- **`RF-13` / `RF-14` / `RF-15`**: Preservar integralmente a mecânica da Arena do Jogo da Forca (`pass-turn`, `playing`, `word-result`, `finished`).
- **`RNF-04` (Legibilidade à Distância)**: Palavra secreta em linha única sem divisão silábica acidental nos tiles de resultado.
- **`RNF-07` / `RNF-08` (Acessibilidade)**: Preservar alvos mínimos `>= 48 dp` (`64 dp` Jumbo), espaçador simétrico não acessível (`accessible={false}`) e `allowFontScaling`.
- **`RNF-10` (Design System)**: Zero cores literais fora de `src/view/theme.ts`, zero números mágicos em estilos e uso exclusivo de tokens de componente (`card.borderError`, `card.borderSuccess`).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Todos os alvos interativos respeitam o mínimo de `48 dp × 48 dp` (`64 dp` para ações Jumbo) e o `ArenaTopBar` não utiliza `position: 'absolute'`.
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs && check-design-system.mjs && tsc --noEmit && jest`) executa com **0 violações** e **0 erros**.
