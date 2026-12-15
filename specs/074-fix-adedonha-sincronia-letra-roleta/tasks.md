# ✅ Lista de Tarefas (`tasks.md`): Sincronização Estrita e Ocultação da Letra Durante o Giro da Roleta na Adedonha

- **Input:** `specs/074-fix-adedonha-sincronia-letra-roleta/spec.md` e `specs/074-fix-adedonha-sincronia-letra-roleta/plan.md`
- **Issue Vinculada:** `#196` (`Heber-Bringel/pg-play-app#196`)
- **Ordem de Execução Obrigatória:** De dentro para fora (`viewmodel` → `view/components` → `tests` → `npm run check`)
- **Receitas do Harness:** `/revisar-arquitetura`, `/nova-tela`, `/commit-e-pr`

---

## Fase 1: ViewModel (`src/viewmodel/`)
*Objetivo: Garantir limpeza determinística das respostas entre rodadas e sincronia desde o broadcast de `'roulette'`.*

- [x] **T001** Atualizar `subscribeToRoom` em `src/viewmodel/useAdedonhaViewModel.ts` para limpar `setAnswers({})` em qualquer entrada em `phase === 'lobby'` (Rodadas `2+`) e tratar `phase === 'roulette'` junto com `phase === 'filling'` na detecção de nova `roundKey`

---

## Fase 2: Componentes Visuais da Arena (`src/view/components/`)
*Objetivo: Eliminar o flash de 1º frame, a dessincronia `roulette` → `filling` e o vazamento da letra nos campos do formulário.*

- [x] **T002** Atualizar `buildAdedonhaReelSequence` em `src/view/components/adedonhaLetterReel.tsx` adicionando fallback determinístico de letras de passagem quando `availableLetters` tiver `<= 1` item, mantendo `letters[targetIndex] === target` idêntico em todos os clientes
- [x] **T003** Refatorar o controle de revelação em `src/view/components/adedonhaFillingSection.tsx` usando `revealedRoundKey` síncrono para `room.phase === 'roulette' || room.phase === 'filling'`, ocultando a letra em `placeholder`, `helperText`, `errorText` e `accessibilityLabel` e mantendo `editable={false}` e botão `"ADEDONHA!"` desabilitado enquanto `isLetterConcealed === true`

---

## Fase 3: Testes de Regressão (`tests/`)
*Objetivo: Comprovar zero vazamento e sincronia multi-cliente entre Anfitrião e Convidados.*

- [x] **T004** Adicionar testes de regressão em `tests/hooks/useAdedonhaViewModel.test.ts` cobrindo limpeza de `answers` e ausência de `fieldErrors` residuais na transição da Rodada 1 para `lobby` e `roulette` da Rodada 2 em clientes convidados
- [x] **T005** Adicionar testes de regressão em `tests/components/adedonhaLetterReel.test.tsx` cobrindo ocultação total nos placeholders durante o giro, transição contínua `phase: 'roulette'` → `phase: 'filling'` sem flash nem duplo disparo e fallback determinístico na última letra disponível

---

## Fase 4: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM Sofisticado antes do commit/PR.*

- [x] **T006** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) confirmando **0 violações**
- [x] **T007** Realizar commits convencionais por camada/categoria de teste e abrir Pull Request vinculado a `Closes #196` seguindo `/commit-e-pr`
