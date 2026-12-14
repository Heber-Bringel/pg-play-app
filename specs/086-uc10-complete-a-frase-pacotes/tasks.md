# ✅ Lista de Tarefas (`tasks.md`): Complete a Frase com pacote neutro

- **Input:** `specs/086-uc10-complete-a-frase-pacotes/spec.md` e `plan.md`
- **Receitas do Harness:** `/nova-funcionalidade`, `/nova-tela`, `/commit-e-pr`
- **Issue:** `#235` · **Aprovação humana:** ✅ concedida em 2026-12-14

---

## Fase 1: Domínio e Infraestrutura

- [x] **T001** `phraseChallenge.ts`, `iPhraseDataSource.ts` e rota em `minigame.ts`
- [x] **T002** Renomear as duas fontes bíblicas, sem mudar conteúdo nem tratamento de falha
- [x] **T003** `MemorySayingPhraseDataSource` com 40 ditados e teste de integridade
- [x] **T004** `CompositePhraseDataSource`, com testes
- [x] **T005** Catálogo: `id` e rota

## Fase 2: Use Case e DI

- [x] **T006** `FraseUseCases` com rodízio entre pacotes e textos neutros, com testes
- [x] **T007** Registro em `container.ts`

## Fase 3: ViewModel, View e rota

- [x] **T008** `useFraseViewModel`, com testes
- [x] **T009** `FraseOptionTile` e documentação do Design System
- [x] **T010** Tela `frase.tsx` com partes bíblicas condicionais, rota `/frase` e testes

## Fase 4: Verificação e entrega

- [x] **T011** `npm run check` com 0 violações
- [x] **T012** Commits por camada e PR para `develop` (`Closes #235`), com os três colegas como revisores
