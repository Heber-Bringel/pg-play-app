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

## 6. Riscos

1. **Figma desatualizado:** as páginas do Placar, Adedonha e Desenho no arquivo `pg-play-app` mostram a coroa. Atualizar junto (T001).
2. **Testes que procuram "Campeão Geral" por texto:** a busca precisa distinguir o banner (mantido) das linhas (removidas).
