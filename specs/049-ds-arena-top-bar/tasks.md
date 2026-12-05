# ✅ Lista de Tarefas (`tasks.md`): ArenaTopBar e Auditoria do Design System

- **Input:** `specs/049-ds-arena-top-bar/spec.md` e `specs/049-ds-arena-top-bar/plan.md`
- **Receitas do Harness:** `/sincronizar-tema`, `/revisar-arquitetura`

---

## Fase 1: Novos Componentes do Design System (`src/view/components/`)

- [x] **T001** Criar `src/view/components/arenaTopBar.tsx` (`ArenaTopBar` + `ArenaTopBarProps`) com `flex: 1` / `flexShrink: 1` / `minWidth: 0` no bloco central, truncamento em 1 linha e zero `position: 'absolute'`.
- [x] **T002** Extrair `VersiculoOptionTile` de `src/view/versiculo.tsx` para `src/view/components/versiculoOptionTile.tsx`, eliminando o aviso `DS-COMPONENTE-PADRAO`.

---

## Fase 2: Aplicação da `ArenaTopBar` e Correções da Auditoria (`src/view/`)

- [x] **T003** Aplicar `ArenaTopBar` em `forca.tsx` (removendo estilos com `position: 'absolute'`), `mimica.tsx` (corrigindo `borderColor` com `banner.success.border` e `card.borderLeader`) e `quiz.tsx` (fases `pass-turn` e `playing`).
- [x] **T004** Aplicar `ArenaTopBar` em `versiculo.tsx` (usando `VersiculoOptionTile` e `space.md`), `quem-sou-eu.tsx` (fases normal e `playing`, corrigindo `borderColor` com tokens de componente) e `termometro.tsx`.
- [x] **T005** Aplicar `ArenaTopBar` nas telas multiplayer e entrada: `cidade-dorme.tsx`, `adedonha.tsx`, `desenho.tsx` e `src/view/components/multiplayerEntrySection.tsx`.
- [x] **T006** Unificar títulos de ranking para `"Ranking do Encontro"` em `welcome.tsx` e `encounterPodium.tsx`, padronizar `paddingHorizontal: space.md` em `index.tsx`, `teams.tsx`, `scoreboard.tsx` e `welcome.tsx`, e revisar `shortNavigationBar.tsx`.

---

## Fase 3: Testes e Verificação Obrigatória (`tests/` e `npm run check`)

- [x] **T007** Criar `tests/components/arenaTopBar.test.tsx`, ampliar `tests/mocks/forcaScreen.mock.test.tsx` (nome longo) e `tests/components/shortNavigationBar.test.tsx`, e atualizar `tests/components/encounterPodium.test.tsx` e `tests/mocks/welcomeScreen.mock.test.tsx`.
- [x] **T008** Executar `npm run check:ds` (0 erros e 0 avisos) e `npm run check` (`check-arquitetura.mjs` + `tsc --noEmit` + `jest`) com 0 violações.

---

## Fase 4: Refinamentos da Auditoria do PR #166

- [x] **T009** Refinar `ArenaTopBar` (`rightSlotFlexible` e `rightSpacer`), adicionar truncamento seguro em `ExpressiveTag` e `maxFontSizeMultiplier` em `VersiculoOptionTile`.
- [x] **T010** Unificar `ArenaTopBar` dentro do `ScrollView` em `versiculo.tsx` e nas fases roláveis de `quem-sou-eu.tsx`, e atualizar strings residuais de ranking em `scoreboard.tsx`.
- [x] **T011** Documentar Padrão 5 (`05-padroes.md`), `cabecalho-de-arena.md`, `opcao-versiculo.md`, atualização de `tag.md`, `README.md` (`v1.5.0`) e `CHANGELOG.md`, além de registrar decisões em `specs/049-ds-arena-top-bar/`.
- [x] **T012** Ampliar testes (`arenaTopBar.test.tsx`, `expressiveTag.test.tsx`, criar `versiculoOptionTile.test.tsx`, remover `as any` em `forcaScreen.mock.test.tsx`) e validar com `npm run check`.
