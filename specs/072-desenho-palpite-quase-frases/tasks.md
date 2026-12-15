# Tarefas: 072 — Palpite do Desenho com "Quase" para Frases

> Aprovação: regra de correspondência e texto do "quase" decididos pelo usuário em 08/12/2026 ("Frase exata + quase amplo"; mensagem do "quase" inalterada).

- [x] **T001 (Figma)** Prototipar os três retornos do palpite (erro, quase, acerto) e o feed na página 20.
- [x] **T002 (usecase)** `evaluateDesenhoGuessProximity`: remover pontuação na normalização e detectar palavra principal acertada.
- [x] **T003 (Worker)** `roomTypes.ts`/`desenhoEngine.ts`: mesma regra e acerto compactado.
- [x] **T004 (infra)** `memoryMultiplayerRoomService.ts`: mesma regra e acerto compactado.
- [x] **T005 (tests)** Casos de frase compartilhados pelas três cópias da regra.
- [x] **T006 (tests)** Partida com frase no Worker e na memória (`tests/unit/desenhoPalpiteFrases.test.ts`); o fluxo de pontos, bônus e resumo já era coberto em `desenhoUseCases.test.ts`.
- [x] **T007 (viewmodel)** Texto do erro "Não é isso. Tente outro palpite!".
- [x] **T008 (view)** Ícone `close-circle-outline` para o erro.
- [x] **T009 (tests)** Atualizar testes da ViewModel e da tela.
- [x] **T010** `npm run check` com 0 erros.
- [x] **T011 (view)** Animação de mola M3 Expressive no retorno do palpite (`desenhoGuessFeedbackBanner.tsx`) e nas bolhas novas do feed, respeitando "Reduzir movimento"; movimento descrito nos componentes da página 20 do Figma.
- [x] **T012 (tests)** `tests/components/desenhoGuessFeedbackBanner.test.tsx` e entrada das bolhas em `desenhoGuessFeed.test.tsx`, com e sem "Reduzir movimento".

> Aprovação (09/12/2026): ignorar artigo no começo e vibrar no palpite.

- [x] **T013 (usecase/Worker/infra)** Ignorar artigo no começo do palpite e do segredo nas três cópias da regra (RF2).
- [x] **T014 (tests)** Casos de artigo no gabarito (caso de uso e Worker) e partida com "uma girafa" no serviço em memória.
- [x] **T015 (usecase)** `AnswerOutcome` ganha `close` (toque curto, sem som) em `gameFeedbackUseCases.ts`.
- [x] **T016 (viewmodel)** `handleSubmitGuess` chama `notifyAnswer` com `correct`, `close` ou `wrong` (RF5).
- [x] **T017 (tests)** Vibração do "quase" em `gameFeedbackUseCases.test.ts` e contagem de vibrações no teste da ViewModel; mock da integração corrigido para `notifyAnswer`.
