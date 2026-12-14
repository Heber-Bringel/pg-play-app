# ✅ Lista de Tarefas (`tasks.md`): 1º Lugar Só com o Número no Ranking

- **Input:** `specs/089-ds-ranking-sem-coroa/spec.md` e `plan.md`
- **Ordem:** não há mudança em `model`, `infra`, `usecase`, `di` ou `viewmodel`; começa pelos testes e segue para `view/` e documentação.
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`
- **Issue:** `#248` · **Aprovação humana:** ✅ concedida em 2026-12-14

---

## Fase 1: Protótipo

- [x] **T001** Figma `pg-play-app`: atualizar Placar, Classificação Final da Adedonha e Destaques do Desenho sem coroa/"Líder"/"Campeão"

## Fase 2: Testes (devem falhar antes da Fase 3)

- [x] **T002** `tests/components.test.tsx`: `RankingTeamRow` do 1º com `1º`, sem `crown` e sem "Líder"
- [x] **T003** Placar: sem "Líder:" no resumo; "Empate na liderança" mantido
- [x] **T004** Adedonha: Classificação Final com círculos `1º`/`2º`, sem `crown` nas linhas; banner "Campeão Geral" mantido
- [x] **T005** Desenho: `desenhoPodiumSection.test.tsx` e `desenhoScreen.mock.test.tsx` sem "Campeão:"; card some sem Artista e Olho de Águia

## Fase 3: View (`src/view/`)

- [x] **T006** `rankingTeamRow.tsx`: sempre `Nº` (texto `color.onHighlight` no 1º); remover coroa e `ExpressiveTag`
- [x] **T007** `scoreboard.tsx`: remover a linha "Líder: [equipe]" do resumo
- [x] **T008** `adedonhaSummarySection.tsx`: Classificação Final com `rankPosBadge`, nome sem prefixo `Nº ·`
- [x] **T009** `desenhoPodiumSection.tsx`: remover a linha "Campeão" dos Destaques da Sala

## Fase 4: Design System

- [x] **T010** `05-padroes.md`: Padrão 6 (Ranking e Pódio) com a regra do 1º lugar
- [x] **T011** `card-de-jogo.md` (linha "Pódio Líder"), `tag.md` (tom `highlight`) e nota em `07-teste-com-ia.md` (o código da Rodada 2 é registro histórico e não foi reescrito)
- [x] **T012** `CHANGELOG.md`: versão 1.7.0

## Fase 5: Verificação e entrega

- [x] **T013** Conferir temas claro e escuro e rodar `npm run check` com 0 violações
- [ ] **T014** Commits convencionais por camada e PR para `develop` via `/commit-e-pr` (`Closes #248`)
