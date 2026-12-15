# 📋 Especificação de Funcionalidade (`spec.md`): Remoção de Código Obsoleto

- **Branch:** `refactor/251-remover-codigo-obsoleto`
- **Criado em:** 2026-12-15
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** nenhum comportamento novo; manutenção que afeta `UC01` (Hub), `UC04` (Quiz, fluxo E2E), `UC07` (Cidade Dorme), `UC12` (Desenho), `RF28` (pacotes) e os serviços de som e vibração — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#251`

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Código sem trechos que nada usa (Prioridade: P1)

Como **integrante da equipe**, quero que `src/` tenha só o código que o app executa, para não manter, revisar nem medir cobertura de trechos mortos.

**Por que esta prioridade:** é o objetivo da mudança. Uma varredura em 15/12/2026 achou 4 trechos sem nenhum uso em `src/` nem em `tests/`.

**Como testar independentemente:** buscar cada nome removido em `src/` e `tests/`, e rodar `npm run check`.

**Cenários de Aceitação:**

1. **Dado** o cabeçalho com os botões de tema e som, **Quando** `src/view/components/themeModeSwitcher.tsx` é removido, **Então** o app compila e o cabeçalho continua igual, porque ele usa outros componentes desde 25/11/2026 (commit `93c376b`).
2. **Dado** uma partida do Cidade Dorme, **Quando** `evaluateCidadeDormeWinner` sai de `cidadeDormeUseCases.ts`, **Então** a vitória continua sendo calculada pelo serviço da sala (`evaluateWinnerFromSecretRoles`), que é o único que conhece os papéis secretos.
3. **Dado** uma partida do Desenho, **Quando** a constante `DESENHO_THEME_REVEAL_SECONDS` é removida, **Então** os tempos da rodada não mudam, porque nada a lê.
4. **Dado** os pacotes de conteúdo, **Quando** o tipo `ContentPackCategory` sai de `contentPack.ts`, **Então** `ContentPackCategoryByGame` e `ContentPackGameId` continuam iguais.

### História de Usuário 2 — Hook do Hub só com o que a tela usa (Prioridade: P1)

Como **integrante da equipe**, quero que o `useHubViewModel` entregue só o que a tela do Hub mostra, para o Hub não ler o placar à toa e os testes não cobrirem campos mortos.

**Por que esta prioridade:** desde o PR `#240` (14/12/2026) o pódio fica na tela de boas-vindas (`/`), e a busca saiu do Hub em 17/11/2026 (commit `c2d6db8`). O hook continuou com esses dados.

**Cenários de Aceitação:**

1. **Dado** que o Líder abre o Hub, **Quando** o catálogo carrega, **Então** vê os 8 jogos e o hook não lê o placar.
2. **Dado** o Hub aberto, **Quando** o Líder troca a modalidade ou toca em "Limpar filtros", **Então** a lista filtra como antes.
3. **Dado** o Hub aberto, **Quando** o Líder usa a barra inferior, **Então** vai para Equipes ou Placar como antes (`handleSelectNav`).

### História de Usuário 3 — Fluxo E2E do Quiz com o texto atual (Prioridade: P1)

Como **integrante da equipe**, quero que o fluxo Maestro do Quiz procure o título que a tela mostra hoje, para a demonstração `maestro test e2e/` não falhar.

**Cenários de Aceitação:**

1. **Dado** o fluxo `e2e/flows/02-partida-quiz-ate-placar-steps.yaml`, **Quando** chega à tela de preparo do Quiz, **Então** procura "Regras da Partida" (o título mudou em 05/12/2026, commit `f33c7b0`).

### História de Usuário 4 — Comentários com os nomes atuais (Prioridade: P2)

Como **integrante da equipe**, quero que os comentários dos contratos de som e vibração usem o nome atual dos jogos.

**Cenários de Aceitação:**

1. **Dado** `src/model/services/iHapticService.ts` e `iSoundService.ts`, **Quando** alguém lê os comentários, **Então** encontra "Complete a Frase" no lugar de "Versículo".
2. **Dado** `tests/hooks/gameFeedback.viewmodels.test.ts`, **Quando** alguém lê o comentário da linha 35, **Então** encontra "Complete a Frase".

### Casos de Borda

- **Exportado, mas usado no próprio arquivo ou em testes:** constantes como `DESENHO_MIN_PLAYERS` e helpers como `buildMaskedWord` **ficam**. Elas têm uso real.
- **Coroas restantes:** as coroas do Moderador e do "Campeão Geral" ficam (spec `089`, seção Fora de escopo).
- **Termo de busca `'versiculo'`** em `memoryGameCatalogDataSource.ts`: fica, para quem ainda procura o jogo pelo nome antigo.
- **Imagens `@2x`/`@3x`:** ficam, porque o React Native escolhe a densidade sozinho.
- **Busca no Use Case:** `listMinigames(query, modality)` continua aceitando texto. Só o hook deixa de expor a busca.
- **`leaderTeam` do Placar:** fica, porque o `useScoreboardViewModel` usa para o resumo e o destaque do 1º lugar.
- **Nomes de equipe nos dados de teste** ("Tribo de Judá" e outros): ficam. São só dados.
- **Specs antigas** (`023`, `027`) citam `themeModeSwitcher.tsx` e não são editadas (histórico).

---

## 2. Requisitos da Funcionalidade

- **`RF-01`**: Remover o arquivo `src/view/components/themeModeSwitcher.tsx` (`ThemeModeToggleButton`, `SoundToggleButton`, `ThemeModePanel` e seus tipos de props).
- **`RF-02`**: Remover a função `evaluateCidadeDormeWinner` de `src/usecase/cidadeDormeUseCases.ts`, além de imports que fiquem sem uso.
- **`RF-03`**: Remover a constante `DESENHO_THEME_REVEAL_SECONDS` de `src/usecase/desenhoUseCases.ts`.
- **`RF-04`**: Remover o tipo `ContentPackCategory` de `src/model/entities/contentPack.ts`.
- **`RF-05`**: Trocar "Versículo" por "Complete a Frase" nos 4 comentários de `iHapticService.ts` e `iSoundService.ts`.
- **`RF-06`**: Remover de `useHubViewModel` os campos `leaderTeam`, `totalTeams`, `allGamesCount` e `searchQuery`, as ações `setSearchQuery`, `handleOpenTeams` e `handleOpenScoreboard`, e a leitura do placar na carga.
- **`RF-07`**: Ajustar `tests/hooks/useHubViewModel.test.ts` e `tests/mocks/hubScreen.mock.test.tsx` ao novo formato, mantendo os casos de carga, modalidade, limpar filtros, navegação, erro e `filterError`.
- **`RF-08`**: Trocar "Parâmetros da Partida" por "Regras da Partida" no fluxo Maestro do Quiz.
- **`RF-09`**: Nenhuma tela, token ou regra de negócio muda.

### Fora de escopo

- Deixar de exportar símbolos que só o próprio arquivo usa.
- Mudanças no Cloudflare Worker, no site e no `design-system/`.

---

## 3. Critérios de Sucesso

- **`CS-01`**: A busca por `themeModeSwitcher`, `ThemeModeToggleButton`, `SoundToggleButton`, `ThemeModePanel`, `evaluateCidadeDormeWinner`, `DESENHO_THEME_REVEAL_SECONDS` e `ContentPackCategory\b` em `src/` e `tests/` não retorna nada.
- **`CS-02`**: A busca por `Versículo` em `src/model/services/` e em `tests/hooks/gameFeedback.viewmodels.test.ts` não retorna nada.
- **`CS-04`**: `useHubViewModel.ts` não cita `getScoreboard`, `leaderTeam`, `totalTeams`, `allGamesCount`, `searchQuery`, `handleOpenTeams` nem `handleOpenScoreboard`.
- **`CS-05`**: A busca por "Parâmetros da Partida" em `e2e/` não retorna nada.
- **`CS-03`**: `npm run check` executa com **0 violações** e todos os testes passam.
