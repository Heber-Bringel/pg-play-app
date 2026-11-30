# 🏗️ Plano de Implementação Técnica (`plan.md`): Quiz Relâmpago — Exibir modal/bottom sheet sobreposto com a resposta e explicação

- **Branch:** `feat/035-uc04-quiz-modal-resposta`
- **Data:** 2026-11-30
- **Especificação de Origem:** `specs/035-uc04-quiz-modal-resposta/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A melhoria atua nas camadas de **ViewModel** (`src/viewmodel/useQuizViewModel.ts`), **View / Componentes do Design System** (`src/view/components/quizAnswerModal.tsx` e `src/view/quiz.tsx`) e **Testes** (`tests/`), sem necessidade de alterar `model`, `infra`, `usecase`, `di` ou `app`. A `useQuizViewModel` passa a derivar e expor explicitamente `answerOutcome` (`'correct' | 'wrong' | 'timeout' | null`) e `correctOption` (`QuizOptionItem | null`), mantendo a View burra. Na camada visual, substituímos o `feedbackCard` estático e o `fixedFooter` condicional da fase `answered` em `src/view/quiz.tsx` pelo novo Bottom Sheet Expressivo sobreposto `QuizAnswerModal`, eliminando o deslocamento de layout em telas menores e garantindo foco total na resposta correta e na explicação bíblica/temática.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar marcados antes de gerar o `tasks.md` ou iniciar código.*

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com `UC04` (`RF10–RF14`, `RF26`, `RF31`), `RF-91.01–RF-91.06` e a Issue `#91`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem exclusivamente em `src/viewmodel/`, `src/view/components/`, `src/view/` e `tests/`.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/quiz.tsx` permanece com 2 linhas intactas; toda derivação de estado (`answerOutcome`, `correctOption`) e navegação (`expo-router`) ficam em `src/viewmodel/useQuizViewModel.ts`; `QuizAnswerModal` recebe dados/callbacks apenas por `props` (`type QuizAnswerModalProps`).
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, tipo, interface ou classe usa `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: 100% dos estilos usam `useTheme()` de `@/view/theme`, sem cores literais, sem números mágicos nas propriedades auditadas por `scripts/check-design-system.mjs` e com bordas de estado consumidas via tokens de componente (`component.banner.*`, `component.card.*`).
- [x] **Artigo IV (Testabilidade Offline)**: Os hooks, componentes e telas operam e são testados offline com `Memory*DataSource` e Jest.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

Arquivos criados ou alterados (ordem de dentro para fora):

```text
src/
├─ model/        # Sem alterações (QuizQuestion, QuizOptionItem e QuizOptionKey reutilizados intactos)
├─ infra/        # Sem alterações (MemoryGameCatalogDataSource e MemoryTeamDataSource intactos)
├─ usecase/      # Sem alterações (IPgPlayUseCases e IGameFeedbackUseCases intactos)
├─ di/           # Sem alterações (container.ts intacto)
├─ viewmodel/
│  └─ useQuizViewModel.ts             # Exporta QuizAnswerOutcome ('correct' | 'wrong' | 'timeout') e expõe answerOutcome e correctOption em QuizState
├─ view/
│  ├─ components/
│  │  └─ quizAnswerModal.tsx          # Novo Bottom Sheet Expressivo sobreposto (<Modal transparent>) com cabeçalho semântico, resposta correta, ScrollView de explicação e botão Jumbo
│  └─ quiz.tsx                        # Remove feedbackCard e fixedFooter da fase answered e renderiza <QuizAnswerModal /> sobreposto (visible={isAnswered && !state.confirmingExit})
└─ app/          # Sem alterações (src/app/quiz.tsx permanece rota fina de 2 linhas)
```

Arquivos de testes impactados:

```text
tests/
├─ components/
│  └─ quizAnswerModal.test.tsx        # Testes unitários do componente (acerto, erro, timeout, sem explanation, reduceMotion, última pergunta e acessibilidade)
├─ hooks/
│  └─ useQuizViewModel.test.ts        # Valida answerOutcome ('correct', 'wrong', 'timeout', reset em handleNextQuestion/handleStartTurn) e correctOption
└─ mocks/
   └─ quizScreen.mock.test.tsx        # Atualiza baseState e valida abertura do modal na fase answered, ausência de feedbackCard estático e disparo de handleNextQuestion
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Interface | Componente (`@/view/components/`) | Tokens (`@/view/theme`) |
| :--- | :--- | :--- |
| Fundo escurecido sobreposto (*Scrim*) | `<Modal transparent>` (`QuizAnswerModal`) | `semantic.color.scrim` (`justifyContent: 'flex-end'`) |
| Folha do Bottom Sheet Expressivo | `View` (`sheetCard`) | `component.card.bg`, `component.card.border`, `semantic.border.thin`, `semantic.radius.xl` (topo), `component.card.padding`, `semantic.space.md`, `semantic.elevation.floating` |
| Indicador visual superior (*Drag Handle* decorativo) | `View` (`sheetHandle`) | `semantic.space.xl` (`width: 32 dp`), `semantic.space.xs` (`height: 4 dp`), `semantic.radius.full`, `semantic.color.outline` |
| Cabeçalho de **Acerto** (`outcome === 'correct'`) | `View` + `MaterialCommunityIcons` (`trophy`) | `component.banner.success.bg`, `component.banner.success.border`, `component.banner.success.text`, `component.banner.radius` (`radius.lg`), `semantic.icon.lg`, `semantic.font.subtitle` |
| Cabeçalho de **Erro / Tempo Esgotado** (`wrong` / `timeout`) | `View` + `MaterialCommunityIcons` (`close-circle` / `timer-off-outline`) | `component.banner.error.bg`, `component.banner.error.border`, `component.banner.error.text`, `semantic.radius.md` (*shape morphing* de erro), `semantic.icon.lg`, `semantic.font.subtitle` |
| Destaque da alternativa correta | `View` + `ExpressiveTag` (`tone="success"`) | `component.banner.success.bg`, `component.banner.success.border`, `component.banner.success.text`, `semantic.radius.md`, `semantic.space.md`, `semantic.font.subtitle` |
| Corpo rolável e explicação contextual/bíblica | `ScrollView` + `Text` | `semantic.font.body`, `semantic.color.onSurface`, `semantic.space.sm`, `semantic.space.md`, `semantic.typography.maxScale` |
| Botão principal de avanço no rodapé do modal | `ExpressiveButton` (`variant="primaryJumbo"`) | `component.button.jumbo.height` (`64 dp`), `component.button.bg`, `component.button.label`, `component.button.radius` |

> **Atenção às regras de `scripts/check-design-system.mjs`:**
> - Usar `useTheme()` em `quizAnswerModal.tsx` e `quiz.tsx` (`DS-USE-THEME`);
> - Declarar props com `export type QuizAnswerModalProps = { ... }` e `export const QuizAnswerModal = ...` (sem `interface`, sem `React.FC`, sem `export default function`);
> - Zero números literais em `padding*`, `margin*`, `gap`, `borderRadius*`, `borderWidth*`, `width`, `height`, `minWidth`, `minHeight`, `fontSize`, `lineHeight` (`DS-NUMERO-MAGICO`);
> - Bordas de acerto/erro sempre referenciando `activeTokens.component.banner.success.border` / `activeTokens.component.banner.error.border` (`design-system/03-fundamentos.md`).

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Hook (`tests/hooks/useQuizViewModel.test.ts`)**:
  - Verificar `answerOutcome === null` nas fases `'pass-turn'` e `'playing'`;
  - Verificar `answerOutcome === 'correct'` e `correctOption` preenchido ao acertar;
  - Verificar `answerOutcome === 'wrong'` ao escolher alternativa incorreta;
  - Verificar `answerOutcome === 'timeout'` quando `handleTick` zera o cronômetro sem seleção;
  - Verificar limpeza (`answerOutcome === null`) ao avançar para a próxima pergunta (`handleNextQuestion`).
- **Testes de Componente (`tests/components/quizAnswerModal.test.tsx`)**:
  - Renderizar variantes `'correct'`, `'wrong'` e `'timeout'` conferindo títulos, ícones, texto da alternativa correta e `explanation`;
  - Validar omissão limpa quando `explanation` é `undefined`;
  - Validar `animationType="none"` quando `reduceMotion={true}` e `"slide"` quando `reduceMotion={false}`;
  - Validar alternância do botão Jumbo entre `"Próxima Pergunta"` e `"Ver Resultado"` (`isLastQuestion`) e acionamento de `onNext`.
- **Testes de Tela com Mocks (`tests/mocks/quizScreen.mock.test.tsx`) e Integração (`tests/integration/quizRound.integration.test.tsx`)**:
  - Atualizar `baseState` com `answerOutcome` e `correctOption`;
  - Confirmar exibição do `QuizAnswerModal` na fase `'answered'`, ocultação quando `confirmingExit === true` e ausência do card estático antigo que empurrava o layout;
  - Executar `npm run check` garantindo **0 violações** de arquitetura, Design System, TypeScript e Jest.
