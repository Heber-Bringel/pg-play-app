# Plano Técnico: Melhorias de IHC, Dinâmica e Responsividade no Jogo da Forca (Proposta v2)

- **Feature ID:** `037-uc05-forca-melhorias-ihc`
- **Issue:** `#111`
- **Spec:** `specs/037-uc05-forca-melhorias-ihc/spec.md`

---

## 1. Constitution Check (Artigos I a V)

- [x] **Artigo I (SDD):** `spec.md`, `plan.md` e `tasks.md` criados antes de editar `src/`, com Human Checkpoint antes da implementação.
- [x] **Artigo II (MVVM 7 Camadas):** Alterações restritas às camadas `viewmodel` (`src/viewmodel/useForcaViewModel.ts`) e `view` (`src/view/forca.tsx` e `src/view/components/hangmanFigure.tsx`). Nenhuma nova pasta em `src/`, nenhuma lógica de navegação na View, nenhum import proibido.
- [x] **Artigo III (Design System PG Play Expressive):** Uso exclusivo de componentes oficiais (`ExpressiveButton`, `ExpressiveChip`, `ExpressiveTag`, `HangmanFigure`, `LetterKey`, `ConfirmModal`, `TurnCountdownOverlay`) e tokens semânticos/de componente de `@/view/theme`. Zero cores literais.
- [x] **Artigo IV (Qualidade e Verificação):** Sem `any`, sem `React.FC`, sem imports relativos; validação obrigatória com `npm run check` (`check-arquitetura` + `tsc --noEmit` + `jest`).
- [x] **Artigo V (Governança Git):** Commits convencionais por escopo (`viewmodel`, `view`, `tests`, `docs`) e rastreabilidade com Issue `#111`.

---

## 2. Mapeamento nas 7 Camadas de `src/`

| Camada | Arquivo | Alteração Planejada |
| :--- | :--- | :--- |
| `src/model/` | *(nenhuma alteração)* | Entidades `ForcaPuzzle`, `Team`, `MatchSettings` e `PreGameCountdownStep` já suportam tudo. |
| `src/infra/` | *(nenhuma alteração)* | DataSources e Services já existem e não mudam contrato. |
| `src/usecase/` | *(nenhuma alteração)* | `IPgPlayUseCases` e `IGameFeedbackUseCases` já oferecem todos os métodos necessários. |
| `src/di/` | *(nenhuma alteração)* | `container.ts` inalterado. |
| `src/viewmodel/` | `src/viewmodel/useForcaViewModel.ts` | 1) Adicionar fase `'setup'` em `ForcaPhase` (fase inicial `'setup'`); 2) Adicionar `handleStartMatch` (`'setup'` → `'pass-turn'`); 3) Adicionar estado e ações de troca justa (`confirmingSwap`, `remainingSwapsForCurrentTeam`, `canSwapWord`, `handleRequestSwapWord`, `handleCancelSwapWord`, `handleConfirmSwapWord`) com limite de 1 troca por equipe; 4) Expor `nextTeamName` e `isLastTurn` para o CTA do `word-result` e `sortedTeams` para o Placar Parcial. |
| `src/view/components/` | `src/view/components/hangmanFigure.tsx` | Atualizar `statusCaption` no estado normal para incluir tentativas restantes (`X/Y erros · Z restantes` / `1 restante`), mantendo o texto crítico WCAG 1.4.1 (`Última tentativa!` / `Últimas 2 tentativas!`) e o estado esgotado (`X/Y erros`). |
| `src/view/` | `src/view/forca.tsx` | Reestruturar a tela seguindo 100% a **Proposta v2** do Figma: telas `00 · setup`, `01 · pass-turn` (handoff limpo), `02/03/07 · playing` (TopBar sem pills + ícone `↻`, 1 tag de categoria, dica, `HangmanFigure`, slots adaptativos para palavras longas, teclado `LetterKey` ancorado embaixo), `04 · ConfirmModal` de troca de palavra, `05/06 · word-result` (card hero + Placar Parcial com `card.borderLeader` + CTA Jumbo com próxima equipe). |
| `src/app/` | `src/app/forca.tsx` | *(inalterado — rota fina de 2 linhas)* |

---

## 3. Componentes e Tokens do Design System (`@/view/theme`)

### Componentes Oficiais Utilizados
- `ExpressiveButton`: variantes `outlined` (`Sair`), `icon` (`refresh` 48 dp), `primaryJumbo` (`Começar Partida`, `Estou Pronto!`, `Passar para ...`), `successJumbo` (`Ir para o Placar Final`).
- `ExpressiveChip`: pacotes de conteúdo, tentativas (`5`, `6`, `8`) e rodadas (`1..5`), sempre com ícone `check` quando selecionado.
- `ExpressiveTag`: `action` (`Passa-Celular · Rodada X de Y`), `secondary` (categoria na fase `playing`), `success` (`Palavra Descoberta!`), `error` (`Tentativas Esgotadas`), `highlight` (`Líder`).
- `HangmanFigure`: ilustração oficial `130×110` com legenda unificada.
- `LetterKey`: teclado oficial A–Z com *shape morphing* (`hit` círculo verde, `miss` riscada em `errorContainer`).
- `ConfirmModal`: confirmação de saída e confirmação de troca de palavra (`icon="refresh"`, `confirmVariant="secondary"`).
- `TurnCountdownOverlay`: contagem `3, 2, 1, VAI!` preservada.

### Tokens Utilizados (`activeTokens`)
- `semantic.color`: `surface`, `surfaceVariant`, `onSurface`, `onSurfaceMuted`, `action`, `actionContainer`, `onActionContainer`, `highlightContainer`, `onHighlightContainer`, `highlightBorder`, `errorContainer`, `onErrorContainer`.
- `semantic.font`: `display`, `title`, `subtitle`, `body`, `label`, `caption`.
- `semantic.space`, `semantic.radius`, `semantic.border`.
- `component.card`: `bg`, `border`, `borderLeader`, `radius`, `padding`, `badgeSize`.
- `component.key`: `size`.
