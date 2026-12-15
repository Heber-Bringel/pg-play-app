# 🏗️ Plano de Implementação Técnica (`plan.md`): 1º Lugar Só com o Número no Ranking

- **Branch:** `refactor/248-ranking-sem-coroa` (a partir da `develop`)
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/089-ds-ranking-sem-coroa/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#248`

---

## 1. Resumo Técnico

Mudança só na camada `view/` e na documentação. Nenhum Use Case, ViewModel ou entidade muda: `leaderTeam` e `awards.generalChampion` continuam sendo calculados e usados (destaque amarelo, banner de vitória e cabeçalho do pódio).

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` completo; implementação só após aprovação humana do `tasks.md`.
- [x] **Artigo II (MVVM)**: nenhuma pasta ou arquivo novo em `src/`; só componentes e uma tela.
- [x] **Artigo III (Design System)**: nenhum token novo; o círculo do 1º reaproveita `color.highlight` e `color.onHighlight`.
- [x] **Artigo IV (Qualidade)**: testes de componente atualizados antes do código.
- [x] **Artigo V (Governança)**: commits por camada e PR para `develop` com `Closes #248`.

---

## 3. Mapeamento de Arquivos

```text
src/view/
├─ scoreboard.tsx                          # resumo sem "Líder: [equipe]"
└─ components/
   ├─ rankingTeamRow.tsx                   # sempre "Nº"; sem coroa, sem ExpressiveTag "Líder"
   ├─ adedonhaSummarySection.tsx           # Classificação Final com rankPosBadge (como a Parcial)
   └─ desenhoPodiumSection.tsx             # Destaques da Sala sem "Campeão"

tests/
├─ components.test.tsx                     # RankingTeamRow: "1º" no lugar da coroa; sem "Líder"
├─ components/desenhoPodiumSection.test.tsx # sem "Campeão:"; card some sem Artista/Olho
├─ mocks/desenhoScreen.mock.test.tsx       # sem "Campeão: Ana"
├─ mocks/scoreboardScreen.mock.test.tsx   # resumo sem "Líder:"; "Empate na liderança" mantido
└─ components/adedonhaMoments.test.tsx     # Classificação Final com "1º" e só a coroa do banner

design-system/
├─ 05-padroes.md                           # novo Padrão 6: Ranking e Pódio (regra do 1º lugar)
├─ 04-componentes/card-de-jogo.md          # revisar a linha "Pódio Líder"
├─ 04-componentes/tag.md                   # tom highlight: "pontuação do 1º lugar"
├─ 07-teste-com-ia.md                      # nota após o código da Rodada 2 (registro histórico)
├─ README.md                               # versão 1.7.0 e Padrões 1–6
└─ CHANGELOG.md                            # 1.7.0
```

---

## 4. Inventário do Design System

| Item | Uso |
| :--- | :--- |
| `card.bgHighlight`, `card.borderLeader` | Fundo e borda do 1º (mantidos) |
| `color.highlight` + `color.onHighlight` | Círculo do `1º` no Placar (texto hoje usa `color.onSurface`) |
| `rankPosBadge` / `rankPosBadgeLeader` | Estilos já existentes na Adedonha, reaproveitados na Classificação Final |
| `ExpressiveTag` | Deixa de ser usada no `RankingTeamRow` |
| `MaterialCommunityIcons` | Sai do `RankingTeamRow` e da Classificação Final da Adedonha |

A linha deixa de crescer (sem a tag), então a animação existente do `AnimatedRankRow` e o `FadeThroughView` do Placar seguem iguais; não há componente novo que precise de mola.

---

## 5. Estratégia de Testes

- **`RankingTeamRow`:** 1º mostra `1º`, não tem ícone `crown` nem texto "Líder"; mantém `card.bgHighlight`/`card.borderLeader`; rótulo de acessibilidade igual.
- **Placar:** com líder, não há "Líder:"; com empate, há "Empate na liderança".
- **Adedonha:** Classificação Final mostra `1º`, `2º` e não tem `crown` nas linhas; "Campeão Geral" do banner continua.
- **Desenho:** sem "Campeão:"; sem Artista e Olho de Águia, "Destaques da Sala" não aparece.
- **Verificação final:** `npm run check`.

---

## 6. Parte 2 — Ranking lúdico (História 4)

### Novos arquivos e alterações

```text
src/view/
├─ theme.ts                                # component.rankBadge (tamanhos, formas, entrada) e component.rankBar
├─ components/
│  ├─ rankShapeBadge.tsx                   # NOVO: forma SVG + número, mola de entrada
│  ├─ rankProgressBar.tsx                  # NOVO: barra de distância até o 1º, mola na largura
│  ├─ rankingTeamRow.tsx                   # usa os dois; variante compact, subtitle, scoreLabel, maxScore
│  ├─ adedonhaSummarySection.tsx           # Parcial e Final com RankShapeBadge + RankProgressBar
│  ├─ forcaResultSection.tsx               # Placar Parcial com RankingTeamRow compact
│  ├─ desenhoPodiumSection.tsx             # Classificação Completa com RankingTeamRow compact; forma no pódio
│  └─ encounterPodium.tsx                  # forma no lugar do círculo do pódio
├─ frase.tsx                               # Resultado da Partida com RankingTeamRow compact
└─ desenho.tsx                             # Placar da Sala com RankingTeamRow compact

tests/
├─ components/rankShapeBadge.test.tsx      # NOVO: forma e cor por posição, mola e reduce motion
├─ components/rankProgressBar.test.tsx     # NOVO: razão, limites, maxScore 0, reduce motion
├─ tokens.test.ts                          # rankBadge e rankBar
└─ testes de tela afetados                 # textos "1º · Nome" viram linhas separadas

design-system/
├─ 02-tokens.md                            # rankBadge.*, rankBar.*
├─ 04-componentes/linha-de-ranking.md      # NOVO: RankingTeamRow, RankShapeBadge e RankProgressBar
├─ 05-padroes.md                           # Padrão 6 com formas, barra e movimento
├─ README.md e CHANGELOG.md                # 1.7.0
```

### Formas

`r(θ) = R · (1 + k · cos(nθ))`, desenhada como `Path` do `react-native-svg` (já instalado). `n` lobos e amplitude `k` vêm do tema: 1º Sunny (`n = 8`, `k = 0,1`), 2º Cookie (`n = 6`, `k = 0,07`), 3º Clover (`n = 4`, `k = 0,12`), 4º+ círculo.

### Cores

| Posição | Forma | Texto | Barra |
| :--- | :--- | :--- | :--- |
| 1º | `podium.firstBadgeBg` (`color.highlight`) | `podium.firstBadgeText` | `color.highlight-border` (contraste sobre `card.bgHighlight`) |
| 2º | `podium.secondBadgeBg` (`color.action`) | `podium.secondBadgeText` | `color.action` |
| 3º | `podium.thirdBadgeBg` (`color.secondary`) | `podium.thirdBadgeText` | `color.secondary` |
| 4º+ | `color.surface-variant` | `color.on-surface` | `color.outline` |

Trilha da barra: `color.surface-variant`. A barra é decorativa (`importantForAccessibility="no-hide-descendants"`); os pontos continuam no rótulo da linha.

### Movimento

- Forma: escala `rankBadge.entryScale` (`0,6`) → `1` e giro `rankBadge.entryRotation` (`-45°`) → `0` com `spring.spatial`, atraso `(posição − 1) × motion.duration.short / 2`.
- Barra: largura `0 → razão` com `spring.effects`.
- `useReduceMotion` (ou prop `reduceMotion`): valores finais sem animação.

## 7. Riscos

1. **Figma desatualizado:** as páginas do Placar, Adedonha e Desenho no arquivo `pg-play-app` mostram a coroa. Atualizar junto (T001).
2. **Testes que procuram "Campeão Geral" por texto:** a busca precisa distinguir o banner (mantido) das linhas (removidas).
