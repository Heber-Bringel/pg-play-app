# 📋 Especificação de Funcionalidade (`spec.md`): Quiz Relâmpago — Exibir modal/bottom sheet sobreposto com a resposta e explicação

- **Branch da Feature:** `feat/035-uc04-quiz-modal-resposta`
- **Criado em:** 2026-11-30
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC04` (Arena de Quiz Relâmpago — `RF10`, `RF11`, `RF12`, `RF14`, `RF26`, `RF31`), `RNF04`, `RNF05`, `RNF06`, `RNF07`, `RNF08`, `RNF09` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `docs/jogos/quiz-relampago.md` e `design-system/`
- **Issue vinculada:** `#91`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Visualizar o resultado da pergunta em Bottom Sheet Expressivo sobreposto (Prioridade: P1)

Como **Jogador ou Equipe da Vez** no **Quiz Relâmpago (`UC04`)**, ao selecionar uma alternativa (`A`–`D`) ou quando o cronômetro zera (`00:00`), quero ver o resultado da jogada, a alternativa correta em destaque e a explicação bíblica/temática dentro de um **Bottom Sheet Expressivo sobreposto** (`Modal` ancorado na base com `scrim`), em vez de um card estático empurrando a lista de alternativas e escondendo o botão de avanço fora da área visível.

**Por que esta prioridade:** Resolve diretamente os dois problemas centrais de IHC descritos na **Issue #91**: elimina a rolagem forçada (*scroll*) para alcançar o botão de avanço após responder e dá foco visual imersivo à resposta correta e à explicação antes da passagem de turno.

**Como testar independentemente:** Renderizar `QuizScreen` em `tests/mocks/quizScreen.mock.test.tsx` nos estados `phase: 'playing'` e `phase: 'answered'` (acerto, erro e tempo esgotado), verificando que nenhum card estático `feedbackCard` nem rodapé fixo empurra a tela de fundo e que o modal sobreposto exibe o cabeçalho semântico (cor + forma + ícone + título), a alternativa correta, a explicação e o botão Jumbo de avanço.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** uma pergunta em andamento (`phase === 'playing'`), **Quando** a equipe seleciona a alternativa correta (`answerOutcome === 'correct'`), **Então** as alternativas ficam bloqueadas, o cronômetro para e abre-se o Bottom Sheet sobreposto com cabeçalho verde (`component.banner.success`: `color.successContainer`, `color.onSuccessContainer`, borda `component.banner.success.border`), ícone `trophy`, título `"Resposta Correta! (+10 pts)"`, destaque da alternativa correta (`"[Letra] · [Texto]"`) e explicação da pergunta.
2. **Dado** uma pergunta em andamento (`phase === 'playing'`), **Quando** a equipe seleciona uma alternativa incorreta (`answerOutcome === 'wrong'`), **Então** abre-se o Bottom Sheet sobreposto com cabeçalho vermelho (`component.banner.error`: `color.errorContainer`, `color.onErrorContainer`, borda `component.banner.error.border`), ícone `close-circle`, título `"Não foi dessa vez... (0 pts)"`, destaque claro da alternativa correta (`"[Letra] · [Texto]"`) e explicação da pergunta.
3. **Dado** uma pergunta em andamento (`phase === 'playing'`), **Quando** o cronômetro chega a `00:00` sem resposta (`answerOutcome === 'timeout'`, `RF26`), **Então** abre-se o Bottom Sheet sobreposto com cabeçalho de erro/tempo esgotado (`component.banner.error`), ícone `timer-off-outline`, título `"Tempo Esgotado! (0 pts)"`, revelando a alternativa correta e a explicação sem alterar a pontuação da equipe.

---

### História de Usuário 2 — Avançar de pergunta com ergonomia em telas menores e textos longos (Prioridade: P1)

Como **Representante da Equipe** jogando em um smartphone compacto ou com fonte do sistema ampliada (`allowFontScaling`), quero que todo o conteúdo do feedback seja legível e que o botão Jumbo de avanço permaneça sempre visível e acessível na base do Bottom Sheet sem quebrar o layout.

**Por que esta prioridade:** Em dinâmicas presenciais de Pequeno Grupo, o celular passa de mão em mão rapidamente; exigir rolagem da página inteira para encontrar o botão `"Próxima Pergunta"` atrasa a rodada e causa toques acidentais.

**Como testar independentemente:** Testar `QuizAnswerModal` / `QuizScreen` com perguntas com e sem `explanation`, nas perguntas intermediárias (`isLastQuestion: false`) e na última pergunta (`isLastQuestion: true`), validando o `ScrollView` interno do corpo e o disparo único de `handleNextQuestion`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** o Bottom Sheet de resposta aberto em uma pergunta intermediária (`isLastQuestion === false`), **Quando** o jogador toca no botão Jumbo `"Próxima Pergunta"` (`64 dp`, `icon="arrow-right"`), **Então** `handleNextQuestion` é acionado, o modal fecha sem loops de renderização e a tela avança para a passagem de turno (`phase === 'pass-turn'`) da próxima equipe.
2. **Dado** o Bottom Sheet de resposta aberto na última pergunta da partida (`isLastQuestion === true`), **Quando** o rodapé do modal é exibido, **Então** o botão Jumbo exibe `"Ver Resultado"` (`icon="flag-checkered"`), conduzindo ao resumo de encerramento (`phase === 'finished'`) com o botão `"Ir para o Placar Final"` (`RF12`, `RF31`).
3. **Dado** uma pergunta com explicação longa ou escala tipográfica ampliada (`RNF09`), **Quando** o Bottom Sheet é exibido em uma tela pequena, **Então** o painel respeita limite máximo de altura útil (`maxHeight: '85%'`), permitindo rolagem apenas no corpo textual interno enquanto o cabeçalho e o botão Jumbo do rodapé permanecem fixos e visíveis.

---

### História de Usuário 3 — Acessibilidade, redução de movimento e segurança entre modais (Prioridade: P2)

Como **Participante com recursos de acessibilidade ativos** (TalkBack/VoiceOver ou *Reduzir movimento*), quero que o Bottom Sheet anuncie o resultado automaticamente, respeite minha preferência vestibular e não entre em conflito com o modal de confirmação de saída.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `reduceMotion` está ativo no sistema operacional (`RNF09`), **Quando** o Bottom Sheet de resposta é aberto, **Então** a transição do `Modal` utiliza `animationType="none"` (em vez de `"slide"`), eliminando movimento brusco.
2. **Dado** o Bottom Sheet de resposta aberto, **Quando** um usuário toca acidentalmente no fundo escurecido (`scrim`), **Então** o modal **não** fecha sozinho (evitando pular a explicação sem querer), e o botão Voltar físico do Android (`onRequestClose`) avança de forma controlada via `handleNextQuestion`.
3. **Dado** a presença do `ConfirmModal` de saída (`confirmingExit`) na mesma tela, **Quando** `confirmingExit` for `true`, **Então** o Bottom Sheet de resposta permanece oculto (`visible={isAnswered && !state.confirmingExit}`), impedindo dois `<Modal>` nativos abertos simultaneamente.

---

### Casos de Borda (Edge Cases)

- **Pergunta sem `explanation` cadastrada (`explanation === undefined`):** o Bottom Sheet omite o parágrafo explicativo sem deixar espaçamento quebrado, mantendo o cabeçalho de acerto/erro/tempo e o card de destaque da alternativa correta.
- **Tempo esgotado (`00:00`) vs. resposta incorreta:** `useQuizViewModel` diferencia explicitamente `answerOutcome = 'timeout'` (`selectedOptionKey === null`) de `answerOutcome = 'wrong'` (`selectedOptionKey !== null`), exibindo título e ícone coerentes com o que ocorreu na rodada.
- **Toques rápidos repetidos na alternativa ou no botão de avanço:** `handleSelectOption` continua bloqueando múltiplos toques após a primeira escolha, e `handleNextQuestion` limpa `selectedOptionKey`, `isCorrect` e `answerOutcome` em uma única transição atômica para `'pass-turn'` ou `'finished'`.
- **Modo offline (`MemoryGameCatalogDataSource` / `MemoryTeamDataSource`):** toda a exibição funciona 100% offline sem qualquer dependência externa de rede.
- **Alternância entre Tema Claro e Tema Escuro (`useTheme()`):** todas as cores do Bottom Sheet (`scrim`, `card.bg`, `banner.success`, `banner.error`, `surfaceVariant`) adaptam-se automaticamente mantendo contraste WCAG 2.1 AA (`>= 4,5:1`, `RNF05`).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-91.01` (Estado derivado na ViewModel)**: Atualizar `src/viewmodel/useQuizViewModel.ts` para expor em `QuizState` o resultado semântico da jogada (`answerOutcome: QuizAnswerOutcome | null`, onde `QuizAnswerOutcome = 'correct' | 'wrong' | 'timeout'`) e a alternativa correta resolvida (`correctOption: QuizOptionItem | null`), mantendo a `View` livre de lógica de dedução.
- **`RF-91.02` (Componente Bottom Sheet do Design System)**: Criar o componente reutilizável e puramente apresentacional `QuizAnswerModal` em `src/view/components/quizAnswerModal.tsx` (recebendo tudo via `props`, sem importar ViewModel ou `expo-router`), renderizado com `<Modal transparent>` ancorado na base no estilo *Bottom Sheet* do Material 3 Expressive (`radius.xl` nos cantos superiores, `elevation.floating`, `color.scrim`).
- **`RF-91.03` (Anatomia e Independência de Cor — `RNF06`)**: Estruturar o `QuizAnswerModal` em três zonas:
  1. **Cabeçalho temático**: emblema circular/arredondado + ícone (`trophy` no acerto, `close-circle` no erro, `timer-off-outline` no tempo esgotado) + título enfático (`"Resposta Correta! (+10 pts)"`, `"Não foi dessa vez... (0 pts)"` ou `"Tempo Esgotado! (0 pts)"`) usando `component.banner.success` e `component.banner.error`;
  2. **Corpo rolável (`ScrollView`)**: bloco de destaque da alternativa correta (`"[Letra] · [Texto]"` com `component.banner.success` / `ExpressiveTag`) seguido de `explanation` (quando presente) em `font.body`;
  3. **Rodapé fixo**: `ExpressiveButton` `variant="primaryJumbo"` (`64 dp`) com rótulo `"Próxima Pergunta"` (`!isLastQuestion`) ou `"Ver Resultado"` (`isLastQuestion`).
- **`RF-91.04` (Remoção do empurrão de layout em `quiz.tsx`)**: Remover o bloco estático `feedbackCard` e o `fixedFooter` condicional da fase `answered` em `src/view/quiz.tsx`, substituindo-os por `<QuizAnswerModal />` sobreposto sem deslocar o enunciado nem as 4 opções `QuizOption` ao fundo.
- **`RF-91.05` (Acessibilidade e Movimento — `RNF08`, `RNF09`)**: Configurar `accessibilityViewIsModal`, `accessibilityLiveRegion="polite"`, `allowFontScaling` e `animationType={reduceMotion ? 'none' : 'slide'}` no `QuizAnswerModal`, garantindo que `visible` seja `false` caso `confirmingExit` esteja ativo.
- **`RF-91.06` (Testes Automatizados)**: Atualizar `tests/mocks/quizScreen.mock.test.tsx` e `tests/hooks/useQuizViewModel.test.ts` (e adicionar testes dedicados do componente se aplicável) cobrindo acerto, erro, tempo esgotado, ausência de `explanation`, `reduceMotion`, última pergunta e ausência de `feedbackCard` empurrando o layout.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`QuizQuestion` / `QuizOptionItem` / `QuizOptionKey`** (`src/model/entities/arenaChallenge.ts`): reutilizadas intactas (`type` puro sem dependências externas).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Fim da quebra de layout)**: Ao responder uma pergunta (certa, errada ou por tempo esgotado), o feedback aparece em Bottom Sheet sobreposto sem deslocar as alternativas da tela de fundo e mantendo o botão Jumbo de avanço imediatamente visível sem necessidade de rolar a tela principal.
- **`CS-02` (Acessibilidade WCAG 2.1 AA)**: Alvo de toque principal com `64 dp` (`primaryJumbo`), independência de cor garantida por **cor + forma + ícone + texto** (`RNF06`), suporte a `allowFontScaling` + `ScrollView` interno em telas compactas e respeito a `reduceMotion` (`RNF09`).
- **`CS-03` (Conformidade com Design System)**: Zero cores literais, zero números mágicos e zero bordas de estado fora de tokens de componente (`npm run check:ds` com **0 violações**).
- **`CS-04` (Arquitetura MVVM & Portão de Qualidade)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executando com **0 violações** e **0 falhas**.
