# 🏗️ Plano de Implementação Técnica (`plan.md`): Nível de Dificuldade na Forca e no Quiz (`RF29`)

- **Branch:** `feat/042-rf29-nivel-dificuldade`
- **Data:** 2026-12-01
- **Especificação de Origem:** `specs/042-rf29-nivel-dificuldade/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

O domínio ganha `ContentDifficulty`/`DifficultyFilter` e o campo `difficulty` em `ForcaPuzzle`, `QuizQuestion`, `ForcaSettings` e `QuizSettings`. Os três geradores/fontes de conteúdo passam a classificar cada item (manual à mão, IBGE por regra, Wikidata pelo campo `nivel` da curadoria). O `PgPlayUseCases` filtra por nível e valida combinações vazias; as ViewModels da Forca e do Quiz expõem o nível e o persistem via `updateForcaSettings`/`updateQuizSettings`; as Views ganham uma fileira de `ExpressiveChip` em *Parâmetros da Partida*.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` vinculada a `RF28`/`RF29`/`UC04`/`UC05`.
- [x] **Artigo II (MVVM 7 Pastas)**: arquivos só em `model`, `infra`, `usecase`, `viewmodel`, `view` (+ geradores em `scripts/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: nenhuma rota nova; a View só renderiza chips e chama ações.
- [x] **Artigo II (Vocabulário)**: sem `Repository`/`Connector`.
- [x] **Artigo III (Design System)**: só `ExpressiveChip` e tokens já usados nas fileiras de parâmetros; protótipo no Figma antes da View.
- [x] **Artigo IV (Testabilidade Offline)**: todo conteúdo continua em `Memory*`; filtros testados com dados em memória.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
scripts/
├─ curadoria/pacotes-wikidata.mjs            # + `nivel` em conceitos da Forca e itens do Quiz (padrão: medio)
├─ curadoria/pacotes-wikidata-ampliacao.mjs  # + `nivel` (idem)
├─ importar-pacotes-wikidata.mjs             # emite `difficulty`; valida valores; ≥ 15 por nível
└─ importar-pacotes-ibge.mjs                 # emite `difficulty` (capitais/países conhecidos = facil; demais = dificil)

src/
├─ model/entities/difficulty.ts              # NOVO: ContentDifficulty, DifficultyFilter, DIFFICULTY_FILTER_OPTIONS
├─ model/entities/arenaChallenge.ts          # + difficulty em ForcaPuzzle e QuizQuestion
├─ model/entities/matchSettings.ts           # + difficulty em ForcaSettings/QuizSettings (padrão 'misto')
├─ infra/datasources/memoryGameCatalogDataSource.ts   # nível nos itens manuais
├─ infra/datasources/memoryOpenContentDataSource.ts   # GERADO (com difficulty)
├─ infra/datasources/memoryIbgeForcaDataSource.ts     # GERADO (com difficulty)
├─ usecase/iPgPlayUseCases.ts / pgPlayUseCases.ts     # filtro por nível + validação + settings
├─ viewmodel/useForcaViewModel.ts / useQuizViewModel.ts  # state.difficulty + handleSelectDifficulty
└─ view/forca.tsx / quiz.tsx                 # fileira "Nível de dificuldade"
```

### Decisões técnicas
- **Filtro no Use Case** (regra de negócio), com assinatura `listForcaPuzzles(categories?, difficulty?)` e `listQuizQuestions(categories?, difficulty?)`; `'misto'`/omitido = sem filtro. DataSources continuam devolvendo todos os níveis.
- **`difficulty` obrigatório** nas entidades: o `tsc` garante que nenhum item manual fique sem nível; o gerador garante o mesmo no conteúdo gerado.
- **Persistência**: `asyncStorageMatchSettingsDataSource` já mescla com `DEFAULT_MATCH_SETTINGS`; configurações antigas viram `'misto'` sem migração.

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Rótulo “Nível de dificuldade” | `Text` com o estilo `settingsLabel` já existente em cada tela | os mesmos de `settingsLabel` |
| Chips Fácil · Médio · Difícil · Misto | `ExpressiveChip` (`selected`, `icon="check"`) | herdados do `ExpressiveChip` |
| Aviso de combinação vazia | banner `categoryWarning` já existente | os mesmos do banner atual |

> Nenhum token ou componente novo. Protótipo da fileira no Figma (`pg-play-app`) antes de alterar `src/view/`.

---

## 5. Estratégia de Testes (`tests/`)

- **Use Case** (`tests/unit/pgPlayUseCases.forca.test.ts`, `...quiz.test.ts`): filtro por nível, `misto` sem filtro, nível inválido e combinação vazia → `ValidationError`, `updateForcaSettings/updateQuizSettings` com nível.
- **Persistência** (`asyncStorageMatchSettingsDataSource.test.ts`): configuração antiga sem nível → `'misto'`.
- **Snapshot** (`openContentSnapshot.test.ts`, `ibgeForcaSnapshot.test.ts`): todo item com nível válido; ≥ 15 itens por nível na Forca e no Quiz.
- **Hooks** (`useForcaViewModel.test.ts`, `useQuizViewModel.test.ts`): seleção de nível recarrega o baralho e persiste.
- **Componentes/mocks** (`forcaScreen.mock.test.tsx`, telas do Quiz): fileira renderizada, chip selecionado e `accessibilityLabel`.
