# ✅ Lista de Tarefas (`tasks.md`): Pacotes de conteúdo com um só mecanismo

- **Input:** `specs/087-rf28-pacotes-unificados/spec.md` e `plan.md`
- **Receitas do Harness:** `/nova-funcionalidade`, `/revisar-arquitetura`, `/commit-e-pr`
- **Issue:** `#236` · **Aprovação humana:** ✅ concedida em 2026-12-14

---

## Fase 1: Domínio e Infraestrutura

- [x] **T001** `contentPack.ts`: 7 jogos, categorias por jogo e `CONTENT_PACKS`, com o Bíblico no fim
- [x] **T002** `MemoryGameCatalogDataSource` usa `CONTENT_PACKS`
- [x] **T003** Lista vazia de pacotes devolve lista vazia nos dois DataSources, com testes

## Fase 2: Use Cases e DI

- [x] **T004** `IContentPackUseCases` e `ContentPackUseCases`, com testes dos 7 jogos
- [x] **T005** `PgPlayUseCases` e `DesenhoUseCases` usam a validação comum
- [x] **T006** `AdedonhaUseCases` usa a regra comum em `togglePack`
- [x] **T007** `QuemSouEuUseCases` e `FraseUseCases` usam a validação comum
- [x] **T008** Registro em `container.ts`
- [x] **T009** Testes de integridade dos bancos e de conteúdo bíblico desmarcado

## Fase 3: ViewModels e Views

- [x] **T010** Mímica, Quiz e Forca
- [x] **T011** Desenho e Adedonha
- [x] **T012** Quem Sou Eu? e Complete a Frase: último pacote protegido, legenda e rótulo acessível
- [x] **T013** Testes de ViewModel e de tela atualizados

## Fase 4: Verificação e entrega

- [x] **T014** `npm run check` com 0 violações
- [x] **T015** Commits por camada e PR para `develop` (`Closes #236`)
