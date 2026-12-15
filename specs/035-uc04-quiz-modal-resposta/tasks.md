# ✅ Lista de Tarefas (`tasks.md`): Quiz Relâmpago — Exibir modal/bottom sheet sobreposto com a resposta e explicação

- **Input:** `specs/035-uc04-quiz-modal-resposta/spec.md` e `specs/035-uc04-quiz-modal-resposta/plan.md`
- **Issue vinculada:** `#91`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `di` → `viewmodel` → `view` → `tests` → verificação)
- **Receitas do Harness:** `/nova-tela`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fases 1 a 3: Domínio, Infraestrutura, Caso de Uso e DI (`src/model/`, `src/infra/`, `src/usecase/`, `src/di/`)
*Sem alterações necessárias — entidades (`QuizQuestion`, `QuizOptionItem`, `QuizOptionKey`), `Memory*DataSource` e `PgPlayUseCases` já fornecem todos os dados necessários.*

- [x] **T000** *(N/A)* Confirmar ausência de impacto em `src/model/`, `src/infra/`, `src/usecase/`, `src/di/` e `src/app/`

---

## Fase 4: ViewModel (`src/viewmodel/`)
*Objetivo: Expor o desfecho semântico da pergunta (`correct`, `wrong`, `timeout`) e a alternativa correta resolvida em `QuizState`, mantendo a View livre de regras de dedução.*

- [x] **T001** Exportar `type QuizAnswerOutcome = 'correct' | 'wrong' | 'timeout'` e incluir `answerOutcome: QuizAnswerOutcome | null` e `correctOption: QuizOptionItem | null` em `QuizState` dentro de `src/viewmodel/useQuizViewModel.ts`
- [x] **T002** Atualizar `handleSelectOption`, `handleTick`, `handleStartTurn` e `handleNextQuestion` em `src/viewmodel/useQuizViewModel.ts` para definir `'correct'`, `'wrong'` e `'timeout'` de forma determinística e resetar `answerOutcome` nas transições de turno

---

## Fase 5: Componente do Design System e View (`src/view/`)
*Objetivo: Criar o Bottom Sheet Expressivo sobreposto `QuizAnswerModal` e substituir o `feedbackCard` + `fixedFooter` estáticos da fase `answered` em `src/view/quiz.tsx`.*

- [x] **T003** Criar `src/view/components/quizAnswerModal.tsx` (`export type QuizAnswerModalProps`, `export const QuizAnswerModal`) com `<Modal transparent>`, `scrim`, `ScrollView` interno para telas pequenas, cabeçalho temático (`component.banner.success` / `component.banner.error`), destaque da alternativa correta, explicação opcional, suporte a `reduceMotion` (`animationType`) e botão `ExpressiveButton` `primaryJumbo` (`64 dp`)
- [x] **T004** Atualizar `src/view/quiz.tsx` removendo o bloco estático `feedbackCard`, o `fixedFooter` da fase `answered` e seus estilos órfãos, integrando `<QuizAnswerModal visible={isAnswered && !state.confirmingExit} ... />` sem empurrar as alternativas de `A` a `D`

---

## Fase 6: Testes Automatizados (`tests/`)
*Objetivo: Cobrir ViewModel, componente `QuizAnswerModal` e tela `QuizScreen` garantindo ausência de regressões.*

- [x] **T005** Atualizar `tests/hooks/useQuizViewModel.test.ts` validando `answerOutcome` nos cenários de acerto (`'correct'`), erro (`'wrong'`), tempo esgotado (`'timeout'`) e reset em `handleNextQuestion`, além de `correctOption`
- [x] **T006** Criar `tests/components/quizAnswerModal.test.tsx` testando renderização de acerto, erro, tempo esgotado, ausência de `explanation`, `reduceMotion`, última pergunta (`"Ver Resultado"`) e acessibilidade (`accessibilityViewIsModal`, `accessibilityLiveRegion`)
- [x] **T007** Atualizar `tests/mocks/quizScreen.mock.test.tsx` (e verificar `tests/integration/quizRound.integration.test.tsx`) para refletir os novos campos de `QuizState`, validar a exibição do modal sobreposto na fase `answered`, sua ocultação durante `confirmingExit` e o disparo de `handleNextQuestion`

---

## Fase 7: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM Sofisticado e no verificador do Design System antes do commit/PR.*

- [x] **T008** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) e confirmar **0 violações** e **0 erros**
- [x] **T009** Realizar commits convencionais e abrir Pull Request vinculado à Issue `#91` (`Closes #91`) e à pasta `specs/035-uc04-quiz-modal-resposta/` seguindo `/commit-e-pr`
