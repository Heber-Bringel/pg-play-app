# Linha de Ranking (RankingTeamRow, RankShapeBadge e RankProgressBar)

Origem no sistema base: Material 3 Expressive — *Shape Library* (formas Sunny, Cookie e Clover), *Linear Progress Indicator* e movimento por mola. Situação: **Novo** (`v1.7.0`, Issue `#248`). Motivo da criação: unificar as listas de classificação do Placar e dos jogos, que tinham cinco desenhos diferentes, e deixar o ranking lúdico sem trocar o número da posição por ícone ([Padrão 6](../05-padroes.md)).

## Quando usar

- `RankingTeamRow`: toda lista de classificação com pontos — Placar (`default`), Placar Parcial da Forca, Resultado do Complete a Frase, Placar da Sala e Classificação Completa do Desenho (`compact`).
- `RankShapeBadge`: número da posição em qualquer ranking ou pódio, inclusive nas linhas próprias da Adedonha e nas colunas dos pódios da tela inicial e do Desenho (`diameter` com `podium.firstBadgeSize`/`podium.badgeSize`).
- `RankProgressBar`: distância até o 1º dentro de uma linha de ranking.

## Quando não usar

- Para listas sem posição (ex.: equipes do Quem Sou Eu?, jogadores no lobby).
- Para identificar o Moderador (use [Tag](tag.md) com `icon="crown"`, Padrão 4).
- Para progresso de tarefa ou carregamento (use `ExpressiveLinearProgress`).

## Anatomia

1. **Forma da posição (`RankShapeBadge`):** `rankBadge.size` (`48 dp`) ou `rankBadge.sizeCompact` (`40 dp`). Contorno `r(θ) = R · (1 + amplitude · cos(lobos · θ))` desenhado com `react-native-svg`:

   | Posição | Forma (`rankBadge.shapes`) | Preenchimento | Número |
   | --- | --- | --- | --- |
   | 1º | Sunny — `8` lobos, `0,1` | `podium.firstBadgeBg` (`color.highlight`) | `podium.firstBadgeText` |
   | 2º | Cookie — `6` lobos, `0,07` | `podium.secondBadgeBg` (`color.action`) | `podium.secondBadgeText` |
   | 3º | Clover — `4` lobos, `0,12` | `podium.thirdBadgeBg` (`color.secondary`) | `podium.thirdBadgeText` |
   | 4º+ | Círculo | `rankBadge.otherBg` (`color.surface-variant`) | `rankBadge.otherText` |

   O número usa `font.label` e fica sempre visível.
2. **Nome e linha secundária:** nome em `font.subtitle` (`default`) ou `font.label` (`compact`), 1 linha com reticências; `subtitle` opcional em `font.caption`, `color.on-surface-muted`.
3. **Barra de distância (`RankProgressBar`):** trilha `rankBar.track`, altura `rankBar.height` (`8 dp`), `rankBar.radius`; preenchimento proporcional a `pontos / pontos do 1º` (limitado a `0–1`; vazio quando ninguém pontuou) na cor da posição (`rankBar.firstFill` … `rankBar.otherFill`). Aparece quando a linha recebe `maxScore`.
4. **Pontos:** número em `font.title` (`24 dp` no 1º da variante `default`, `18 dp` nos demais, `16 dp` na `compact`) com a unidade `pts` em `font.caption` abaixo. `scoreLabel` troca o texto do número (ex.: `+25` no Complete a Frase).
5. **Container:** `card.bg` + `card.border` com `radius.lg` (`20 dp`); o líder usa `card.bgHighlight` + `card.borderLeader` com `radius.xl` (`28 dp`) e `elevation.card`. Todas as linhas têm a mesma altura.

## Variantes e Estados

| Variante / Estado | Aparência (tokens) | Comportamento | Acessibilidade |
| --- | --- | --- | --- |
| `default` | Forma `48 dp`, `minHeight: space.container` | Placar do Encontro | `accessibilityRole="summary"` |
| `compact` | Forma `40 dp`, padding vertical `space.xs` | Listas dentro dos jogos | Igual |
| Líder (`isLeader`) | `card.bgHighlight`, `card.borderLeader`, `radius.xl` | 1º sem empate | Rótulo *"1º lugar, líder: …"* |
| Entrada | Forma: escala `rankBadge.entryScale` → `1` e giro `rankBadge.entryRotationDeg` → `0°` com `spring.spatial`, atraso `(posição − 1) × rankBadge.staggerStep`. Barra: `0 → razão` com `spring.effects` | De cima para baixo | — |
| Reduzir movimento | Forma e barra no estado final | Sem animação (`useReduceMotion` ou prop `reduceMotion`) | RNF09 |

## Acessibilidade

- **Rótulo único por linha:** `"<N>º lugar: <nome>, <pontos> pontos"` (ou `"<N>º lugar, líder: …"`). A forma (`importantForAccessibility="no-hide-descendants"`) e a barra são decorativas.
- **Não depende só da cor (WCAG 1.4.1):** a posição é sempre um número; forma e cor reforçam.
- **Contraste do número sobre a forma:** os mesmos pares do pódio (`on-highlight`/`highlight`, `on-action`/`action`, `on-secondary`/`secondary`) e `on-surface`/`surface-variant`.
- **Escala de fonte:** `allowFontScaling` e `maxFontSizeMultiplier={typography.maxScale}` no número, no nome e nos pontos.
