# ✅ Lista de Tarefas (`tasks.md`): Padronização de Fluxos de Setup, Equipes Insuficientes e Entrada Multiplayer

- **Input:** `specs/058-ds-padronizar-setup-equipes-entrada-multiplayer/spec.md` e `specs/058-ds-padronizar-setup-equipes-entrada-multiplayer/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`viewmodel` → `view/components` → `view` → `tests` → `npm run check`)
- **Receitas do Harness:** `/revisar-arquitetura`, `/nova-tela`, `/commit-e-pr`

---

## Fase 1: ViewModel (`src/viewmodel/`)
*Objetivo: Garantir que toda ação de navegação do estado de equipes insuficientes esteja exposta pela ViewModel.*

- [x] **T001** Revisar `src/viewmodel/useQuizViewModel.ts` e expor/garantir ação `handleBackToGames` (ou uso consistente de `handleConfirmExit`) para o botão `"Voltar aos Jogos"` no estado `< 2 equipes`

---

## Fase 2: Componentes Reutilizáveis do Design System (`src/view/components/`)
*Objetivo: Corrigir a responsividade das abas da entrada multiplayer em `390 px`.*

- [x] **T002** Ajustar `src/view/components/multiplayerEntrySection.tsx` (e `src/view/components/expressiveChip.tsx`, se necessário) para que os chips `"Criar Sala"` e `"Entrar com PIN"` sejam exibidos em 1 linha sem quebra em `390 px`, mantendo alvo mínimo `>= 48 dp` e tokens de `@/view/theme`

---

## Fase 3: Padronização das Telas `1 Celular` (`src/view/`)
*Objetivo: Unificar fluxo Setup → Passa-Celular, ícone `check` em chips selecionados e estado `< 2 equipes`.*

- [x] **T003** Atualizar `src/view/quiz.tsx` removendo `fixedFooter` sobreposto no setup, movendo o botão `primaryJumbo` (`"Estou Pronto!"`) para o fim do fluxo rolável, adicionando `"Voltar aos Jogos"` quando `teams.length < 2` e padronizando `icon={selected ? 'check' : undefined}` nos chips
- [x] **T004** Revisar e padronizar `src/view/mimica.tsx` e `src/view/forca.tsx` quanto ao ícone `check` nos chips selecionados, posição do CTA `primaryJumbo` e estado `< 2 equipes`
- [x] **T005** Atualizar `src/view/versiculo.tsx` e `src/view/quem-sou-eu.tsx` alinhando o estado `< 2 equipes` (com saída clara `"Voltar aos Jogos"`), movendo o CTA `primaryJumbo` de `quem-sou-eu.tsx` para fora do card ao final do scroll e padronizando o ícone `check` nos chips selecionados

---

## Fase 4: Testes (`tests/`)
*Objetivo: Cobrir os fluxos padronizados de setup, equipes insuficientes e entrada multiplayer.*

- [x] **T006** Atualizar testes de componentes e telas em `tests/components/multiplayerEntryAndLobby.test.tsx` e nos testes das arenas (`tests/mocks/` / `tests/integration/`) cobrindo `"Voltar aos Jogos"` no Quiz e layout dos chips de entrada multiplayer

---

## Fase 5: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM Sofisticado antes do commit/PR.*

- [x] **T007** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest`) e confirmar **0 violações**
- [x] **T008** Realizar commits convencionais e abrir Pull Request vinculado à Issue `#139` seguindo `/commit-e-pr`
