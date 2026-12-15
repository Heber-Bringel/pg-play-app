# ✅ Lista de Tarefas (`tasks.md`): Pacote Bíblico da Mímica com Cenas Fáceis de Encenar

- **Input:** `specs/043-uc03-mimica-biblica-encenavel/spec.md` e `plan.md`
- **Issue vinculada:** `#119`
- **Ordem de Execução Obrigatória:** `infra` → `tests` → `docs` → verificação

---

## Fase 1: Infraestrutura (`src/infra/`)
- [x] **T001** Substituir as cartas `Bíblico` de `DEFAULT_MIMICA_CARDS` pelas 32 cartas da spec (ids `mimica-biblico-1` … `mimica-biblico-32`, `points: 20`).

## Fase 2: Testes (`tests/`)
- [x] **T002** `tests/unit/pgPlayUseCases.mimica.test.ts`: ≥ 30 cartas bíblicas, ≤ 5 palavras, sem dígitos, sem duplicatas.
- [x] **T003** `tests/hooks/useMimicaViewModel.test.ts`: atualizar as palavras esperadas das primeiras cartas.

## Fase 3: Documentação
- [x] **T004** `docs/jogos/mimica-expressiva.md`: novos exemplos do pacote Bíblico.

## Fase 4: Verificação e Pull Request
- [x] **T005** `npm run check` com **0 violações**.
- [x] **T006** Commits convencionais e PR para `develop` com `Closes #119` — **somente quando o usuário pedir**.
