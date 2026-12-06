# ✅ Lista de Tarefas (`tasks.md`): Remover Textos Técnicos, Jargões e Nomes Padrões da Interface

- **Input:** `specs/060-ux-remover-textos-tecnicos-interface/spec.md` e `specs/060-ux-remover-textos-tecnicos-interface/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `viewmodel` → `view/components` → `view` → `tests` → `npm run check`)
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Domínio Puro (`src/model/`)
*Objetivo: Estruturar códigos semânticos de erro sem expor detalhes técnicos de provedores.*

- [x] **T001** Atualizar `src/model/errors.ts` padronizando suporte opcional a código semântico de erro e `cause` técnica em `DomainError`, `ValidationError`, `AuthError`, `DataSourceError` e `ConflictError`

---

## Fase 2: Infraestrutura (`src/infra/`)
*Objetivo: Eliminar jargões de provedor, HTTP, armazenamento e memória nas mensagens de erro.*

- [x] **T002** Revisar `src/infra/services/supabaseMultiplayerRoomService.ts` removendo todas as menções a `Supabase`, `Cloudflare`, `RPC`, `sessão anônima` e `error.message`/`rpcError.message` crus (preservando detalhes técnicos apenas em `cause`/log de desenvolvimento se necessário)
- [x] **T003** Revisar `src/infra/services/memoryMultiplayerRoomService.ts` substituindo `'Submissão não encontrada...'` por `'Resposta não encontrada...'` e alinhando demais mensagens
- [x] **T004** Revisar `src/infra/datasources/helloAoVerseDataSource.ts`, `memoryVerseDataSource.ts`, `asyncStorageTeamDataSource.ts`, `asyncStorageSoundPreferenceDataSource.ts`, `asyncStorageThemePreferenceDataSource.ts` e `memoryGameCatalogDataSource.ts` removendo `API`, status HTTP, `em memória`, `armazenamento`, `banco de palavras/perguntas` e `err.message` técnico

---

## Fase 3: ViewModels (`src/viewmodel/`)
*Objetivo: Traduzir `DomainError` para mensagens humanas orientadas à ação e remover termos técnicos.*

- [x] **T005** Atualizar `src/viewmodel/useAdedonhaViewModel.ts`, `useCidadeDormeViewModel.ts`, `useDesenhoViewModel.ts` e `useQuizViewModel.ts` (e revisar demais ViewModels) garantindo mapeamento amigável de erros e substituição de `'sala de demonstração'` / `'banco de Quiz'`

---

## Fase 4: Apresentação — Componentes e Telas (`src/view/`)
*Objetivo: Remover jargões de UI, placeholders de autores/códigos fixos e unificar `Moderador`.*

- [x] **T006** Atualizar `src/view/components/multiplayerEntrySection.tsx` (badges `Online` / `Prática Local`, `accessibilityLabel` natural, textos de partida de exemplo e placeholders neutros `Ex.: Ana ou Lucas` / `Ex.: A1B2C3`)
- [x] **T007** Atualizar `src/view/components/adedonhaLobbySection.tsx`, `adedonhaSummarySection.tsx`, `cidadeDormeLobbySection.tsx`, `cidadeDormeDaySection.tsx`, `desenhoLobbySection.tsx`, `desenhoPodiumSection.tsx` e `arenaTopBar.tsx` substituindo `Hub`, `Lobby`, `Parâmetros` e unificando `Anfitrião` → `Moderador`
- [x] **T008** Atualizar `src/view/index.tsx`, `adedonha.tsx`, `cidade-dorme.tsx`, `desenho.tsx`, `mimica.tsx`, `quiz.tsx`, `quem-sou-eu.tsx`, `versiculo.tsx` e `termometro.tsx` removendo `Hub`, `Lobby`, `Parâmetros`, `Sala Demo Offline`, nomes de autores nos placeholders e unificando `Moderador`

---

## Fase 5: Testes (`tests/`)
*Objetivo: Atualizar asserções de texto e blindar contra regressão de termos técnicos em erros.*

- [x] **T009** Atualizar asserções em `tests/components/multiplayerEntryAndLobby.test.tsx`, `tests/integration/desenho.integration.test.tsx`, `tests/mocks/adedonhaScreen.mock.test.tsx`, `tests/mocks/cidadeDormeScreen.mock.test.tsx` e `tests/mocks/desenhoScreen.mock.test.tsx`
- [x] **T010** Adicionar/atualizar testes em `tests/unit/` e `tests/hooks/` verificando que nenhuma mensagem de erro exposta contém termos proibidos (`supabase`, `cloudflare`, `rpc`, `anon`, `api`, `em memória`, `armazenamento`, `stack`, status HTTP)

---

## Fase 6: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações no Harness MVVM Sofisticado antes do commit/PR.*

- [x] **T011** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest`) e confirmar **0 violações**
- [x] **T012** Realizar commits convencionais e abrir Pull Request vinculado à Issue `#153` seguindo `/commit-e-pr`
