# ✅ Lista de Tarefas (`tasks.md`): 054-uc10-versiculo-telas-passagens

- **Input:** `specs/054-uc10-versiculo-telas-passagens/spec.md` e `specs/054-uc10-versiculo-telas-passagens/plan.md`
- **Issue:** `#151`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `tests` → `viewmodel` → `view`)

---

## Fase 1: Domínio Puro (`src/model/`)

- [x] **T001** Adicionar `VerseTranslationId` (`'por_onbv' | 'por_blj'`) e `translationId?: VerseTranslationId` em `VerseMatchConfig` (`src/model/entities/versePassage.ts`)
- [x] **T002** Atualizar `IVerseDataSource.listPassages(packs?, translationId?)` (`src/model/datasources/iVerseDataSource.ts`)

---

## Fase 2: Infraestrutura de Versículos (`src/infra/datasources/`)

- [x] **T003** Ampliar `MemoryVerseDataSource` (`src/infra/datasources/memoryVerseDataSource.ts`) com passagens bíblicas famosas curadas em todos os 4 pacotes e suporte a `translationId`
- [x] **T004** Refatorar `HelloAoVerseDataSource` (`src/infra/datasources/helloAoVerseDataSource.ts`) para consultar apenas referências famosas curadas (`CURATED_VERSE_REFS`) na tradução selecionada (`por_onbv` / `por_blj`) com seleção inteligente de lacunas e fallback offline

---

## Fase 3: Caso de Uso e Testes Unitários (`src/usecase/` e `tests/unit/`)

- [x] **T005** Validar e repassar `translationId` em `VersiculoUseCases.prepareMatch` (`src/usecase/versiculoUseCases.ts`)
- [x] **T006** Atualizar e ampliar `tests/unit/versiculoUseCases.test.ts` cobrindo traduções (`por_onbv`, `por_blj`), erro de validação, curadoria e fallback offline

---

## Fase 4: Apresentação — ViewModel, Componentes e Tela (`src/viewmodel/` e `src/view/`)

- [x] **T007** Adicionar `translationId` e `selectTranslation` em `useVersiculoViewModel` (`src/viewmodel/useVersiculoViewModel.ts`)
- [x] **T008** Corrigir contenção de texto (`maxWidth: '100%'`, `flexShrink: 1`) em `ExpressiveTag` (`src/view/components/expressiveTag.tsx`) e `ExpressiveChip` (`src/view/components/expressiveChip.tsx`)
- [x] **T009** Ajustar `VersiculoOptionTile` (`src/view/components/versiculoOptionTile.tsx`) para 1 coluna em largura total (`width: '100%'`) sem aperto de palavras
- [x] **T010** Melhorar as 5 fases de `src/view/versiculo.tsx` (`setup` com seleção de tradução e CTA `primaryJumbo`, `topBar` centralizada, destaque das palavras selecionadas nas lacunas, proteção contra estouro de bordas e `finished` ordenado)

---

## Fase 5: Testes de Componentes/Hook/Tela e Verificação (`tests/` e `npm run check`)

- [x] **T011** Atualizar `tests/components/expressiveTag.test.tsx`, `tests/components/versiculoOptionTile.test.tsx`, `tests/hooks/useVersiculoViewModel.test.ts` e `tests/mocks/versiculoScreen.mock.test.tsx`
- [x] **T012** Executar `npm run check` (`✅` aprovado com 0 violações) e realizar commits convencionais + abrir PR para `develop`
