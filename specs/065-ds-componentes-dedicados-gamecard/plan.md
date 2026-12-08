# 🏗️ Plano de Implementação Técnica (`plan.md`): ds-componentes-dedicados-gamecard

- **Branch:** `feat/065-ds-componentes-dedicados-gamecard`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/065-ds-componentes-dedicados-gamecard/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue vinculada:** `#140`
- **Protótipo no Figma:** Página `15 · Issue #140 · Componentes Dedicados (Protótipo)` (`node-id=177:44`)

---

## 1. Resumo Técnico

Criação de 4 componentes dedicados no Design System **PG Play Expressive** (`RankingTeamRow`, `EmptyStateCard`, `StatusBannerCard` e `QuizQuestionCard`) para eliminar todos os usos reciclados de `GameCard` em placar, estados vazios, equipes insuficientes, avisos/erros e enunciado do Quiz Relâmpago, além da prototipação comparativa no Figma.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md`, `plan.md` e `tasks.md` estruturados em `specs/065-ds-componentes-dedicados-gamecard/` vinculados à Issue `#140`.
- [x] **Artigo II (MVVM 7 Pastas)**: Alterações restritas à camada `src/view/` (`components/` e telas), `design-system/` e `tests/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: Zero lógica de negócio, `expo-router`, `try/catch` ou imports de `usecase`/`infra`/`di` em `src/view/`.
- [x] **Artigo II (Vocabulário)**: Nenhum uso de `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Zero cores literais fora de `src/view/theme.ts`, zero números mágicos (`DS-NUMERO-MAGICO`), `borderColor` sempre via `component.card.*` ou `component.banner.*`, uso exclusivo de `useTheme()`.
- [x] **Artigo IV (Testabilidade)**: Testes unitários de componentes em `tests/components.test.tsx` e testes de telas com mocks em `tests/mocks/`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
└─ view/
   ├─ components/
   │  ├─ rankingTeamRow.tsx         # Linha/card compacto de ranking para o Placar
   │  ├─ emptyStateCard.tsx         # Card dedicado para estados vazios e equipes insuficientes
   │  ├─ statusBannerCard.tsx       # Banner/card semântico para avisos, erros e resumos de fase
   │  ├─ quizQuestionCard.tsx       # Card limpo de enunciado para o Quiz Relâmpago
   │  ├─ forcaResultSection.tsx     # Substituir GameCard final por StatusBannerCard
   │  └─ desenhoLobbySection.tsx    # Substituir GameCard da sala por StatusBannerCard
   ├─ scoreboard.tsx                # RankingTeamRow + EmptyStateCard ("Escolher Jogo") + StatusBannerCard
   ├─ index.tsx                     # EmptyStateCard + StatusBannerCard (GameCard só nos minigames)
   ├─ teams.tsx                     # EmptyStateCard no estado vazio
   ├─ welcome.tsx                   # StatusBannerCard no estado de erro
   ├─ quiz.tsx                      # QuizQuestionCard + EmptyStateCard + StatusBannerCard
   ├─ mimica.tsx                    # EmptyStateCard + StatusBannerCard
   ├─ forca.tsx                     # EmptyStateCard + StatusBannerCard
   ├─ termometro.tsx                # StatusBannerCard para erro e etapas da dinâmica
   ├─ versiculo.tsx                 # EmptyStateCard para equipes insuficientes
   ├─ quem-sou-eu.tsx               # EmptyStateCard para equipes insuficientes
   └─ desenho.tsx                   # StatusBannerCard no resumo do turno

design-system/
└─ 04-componentes/card-de-jogo.md   # Restringir uso de GameCard a cards de minigames

tests/
├─ components.test.tsx              # Testes dos 4 novos componentes
├─ mocks/scoreboardScreen.mock.test.tsx
└─ mocks/quizScreen.mock.test.tsx
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Componente | Tokens Utilizados (`@/view/theme`) |
| :--- | :--- |
| `RankingTeamRow` | `component.card.{bg, bgHighlight, border, borderLeader}`, `semantic.color.{highlight, onHighlight, onHighlightContainer, surfaceVariant, onSurface}`, `semantic.font.{subtitle, label}`, `semantic.space.{xs, sm, md, xl, container}`, `semantic.radius.{lg, full}`, `semantic.border.thin`, `semantic.elevation.{none, card}` |
| `EmptyStateCard` | `component.card.{bg, border, radius, padding}`, `component.banner.warning.{bg, border, text}`, `semantic.color.{surfaceVariant, actionContainer, onActionContainer, onSurface, onSurfaceMuted}`, `semantic.font.{subtitle, body}`, `semantic.space.{xs, sm, container}`, `semantic.radius.full`, `semantic.border.thin`, `semantic.icon.lg` |
| `StatusBannerCard` | `component.banner.{info, success, warning, error}.{bg, border, text}`, `component.banner.radius`, `component.card.{bg, border}`, `semantic.font.{subtitle, body}`, `semantic.space.{xs, sm, md}`, `semantic.border.thin`, `semantic.icon.md` |
| `QuizQuestionCard` | `component.card.{bg, border, radius, padding}`, `semantic.color.onSurface`, `semantic.font.title`, `semantic.space.md`, `semantic.border.thin`, `semantic.elevation.card`, `semantic.typography.maxScale` |

---

## 5. Estratégia de Testes (`tests/`)

- **`tests/components.test.tsx`**: validar renderização, tokens, variantes claro/escuro e acessibilidade de `RankingTeamRow`, `EmptyStateCard`, `StatusBannerCard` e `QuizQuestionCard`.
- **`tests/mocks/scoreboardScreen.mock.test.tsx`**: validar placar vazio (`EmptyStateCard` + `"Escolher Jogo"`), erro (`StatusBannerCard`) e lista de 2 a 6 equipes (`RankingTeamRow`, zero `GameCard`).
- **`tests/mocks/quizScreen.mock.test.tsx`**: validar `QuizQuestionCard` na fase `playing`, zero `GameCard` na tela do Quiz e ausência de texto repetitivo.
