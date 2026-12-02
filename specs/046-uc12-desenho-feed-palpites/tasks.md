# ✅ Lista de Tarefas (`tasks.md`): UC12 — Feed Dedicado de Palpites na Parte Inferior

- **Input:** `specs/046-uc12-desenho-feed-palpites/spec.md` e `specs/046-uc12-desenho-feed-palpites/plan.md`
- **Issue vinculada:** `#125`
- **Branch sugerida:** `feat/046-uc12-desenho-feed-palpites`
- **Ordem de Execução Obrigatória:** De dentro para fora (`design-system` → `theme` → `view/components` → `view` → `tests` → `check`)
- **Receitas do Harness:** `/sincronizar-tema`, `/nova-tela`, `/commit-e-pr`

> **⚠️ Human Checkpoint:** **Aguardar aprovação humana deste `tasks.md` e dos novos tokens do Design System antes de iniciar qualquer edição em `src/`.**

---

## Fase 0: Alinhamento do Design System (`design-system/` e `src/view/theme.ts`)
*Objetivo: Definir tokens de superfície, altura máxima, espaçamento, raio e variantes do feed.*

- [ ] **T001** Validar com o usuário e documentar em `design-system/02-tokens.md` e `design-system/04-componentes/tela-de-desenho.md` os tokens `component.guessFeed.*` (`maxHeight`, `bg`, `border`, `radius`, `padding`, `bubble.*`)
- [ ] **T002** Sincronizar os tokens `guessFeed` em `src/view/theme.ts` usando `/sincronizar-tema`

---

## Fases 1, 2 e 3: Domínio, Infraestrutura, Caso de Uso, DI e ViewModel (`src/model/`, `src/infra/`, `src/usecase/`, `src/di/`, `src/viewmodel/`)
*Justificativa (N/A):* Esta tarefa reorganiza exclusivamente a apresentação do feed de palpites; `DesenhoGuess`, `DesenhoRoom`, `DesenhoUseCases` e `useDesenhoViewModel` (`room.guesses`, `currentPlayerId`, `reduceMotion`) já entregam todos os dados necessários.

- [ ] **T003** *(N/A)* Confirmado que `src/model/`, `src/infra/`, `src/usecase/`, `src/di/` e `src/viewmodel/` não requerem alterações

---

## Fase 4: Testes de Tokens (`tests/`)
*Objetivo: Validar tokens do feed antes da criação do componente.*

- [ ] **T004** Atualizar `tests/tokens.test.ts` validando `component.guessFeed` nos modos claro e escuro

---

## Fase 5: Apresentação — `DesenhoGuessFeed` e `src/view/desenho.tsx` (`src/view/`)
*Objetivo: Criar o componente dedicado de feed e integrá-lo com KeyboardAvoidingView.*

- [ ] **T005** Criar `src/view/components/desenhoGuessFeed.tsx`:
  - Declarar `type DesenhoGuessFeedProps` (sem `interface` e sem `React.FC`, seguindo a Regra 12)
  - Renderizar `FlatList` com altura máxima `guessFeed.maxHeight`, `nestedScrollEnabled` e auto-scroll `scrollToEnd({ animated: !reduceMotion })` ao adicionar itens
  - Exibir estado vazio `"Nenhum palpite ainda. Seja o primeiro!"`
  - Alinhar palpites próprios (`playerId === currentPlayerId`) à direita com destaque e dos colegas à esquerda com apelido
  - Implementar variantes `comum`, `acerto` (cor `success` + ícone + texto `"acertou!"`, nunca revelando palavra) e `quase` (cor `warning` + ícone + texto, preparada para Issue `#126`), com `accessibilityLiveRegion="polite"` no último item
- [ ] **T006** Atualizar `src/view/desenho.tsx`:
  - Remover o bloco `room.guesses.slice(-6)`
  - Renderizar `<DesenhoGuessFeed />` logo acima do formulário de palpite dentro de `KeyboardAvoidingView` (com `keyboardShouldPersistTaps="handled"`) para adivinhadores, e abaixo do quadro para o desenhista *(manter `src/app/desenho.tsx` como rota fina de 2 linhas)*
- [ ] **T007** Criar `tests/components/desenhoGuessFeed.test.tsx` (estado vazio, alinhamento próprio vs colegas, acerto sem vazar palavra, variante `quase`, `scrollToEnd` com/sem `reduceMotion`, acessibilidade) e atualizar `tests/mocks/desenhoScreen.mock.test.tsx`

---

## Fase 6: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações antes de abrir PR.*

- [ ] **T008** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) e confirmar **0 violações**
- [ ] **T009** Realizar commits convencionais e abrir Pull Request vinculado a `Closes #125` seguindo `/commit-e-pr`
