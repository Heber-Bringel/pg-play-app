# ✅ Lista de Tarefas (`tasks.md`): Padronização dos Modais de Saída, Indicador de Moderador e Tag Amigável de Modo nos Lobbies Multiplayer

- **Input:** `specs/075-ds-padronizar-lobbies-modais-saida/spec.md` e `specs/075-ds-padronizar-lobbies-modais-saida/plan.md`
- **Issue Vinculada:** `#202` (`Heber-Bringel/pg-play-app#202`)
- **Ordem de Execução Obrigatória:** Documentação DS → `view/components` → `view` (telas) → `tests` → `npm run check`
- **Receitas do Harness:** `/sincronizar-tema`, `/revisar-arquitetura`, `/commit-e-pr`

---

## Fase 1: Documentação do Sistema de Design (`design-system/`)
*Objetivo: Alinhar o Padrão 4 com os rótulos amigáveis da `#153` e com os componentes padronizados.*

- [ ] **T001** Atualizar o Padrão 4 em `design-system/05-padroes.md` substituindo os termos legados (`"Realtime Ativo"`, `"Modo Offline"`, `"Entrar na Sala Demo Offline"`) pelos rótulos amigáveis implementados (`"Online"`, `"Prática Local"`, `"Jogar Partida de Exemplo"`) e documentando a tag de modo na Sala de Espera, o indicador `crown` + `"Moderador"` e a redação unificada do modal de saída

---

## Fase 2: Componentes Reutilizáveis do Design System (`src/view/components/`)
*Objetivo: Centralizar a cópia canônica do modal de saída e padronizar indicador de Moderador + tag de modo nos 3 lobbies.*

- [ ] **T002** Exportar `MULTIPLAYER_EXIT_CONFIRM_PROPS` em `src/view/components/confirmModal.tsx` com título `"Deseja sair da sala?"`, descrição `"A partida continua para os demais jogadores da sala."`, botões `"Continuar Jogando"` / `"Confirmar Saída"` e ícone `'exit-to-app'`
- [ ] **T003** Padronizar `src/view/components/adedonhaLobbySection.tsx`, `src/view/components/cidadeDormeLobbySection.tsx` e `src/view/components/desenhoLobbySection.tsx` (extraindo subcomponente puro em `src/view/components/` se desejado) para receber `isRealtimeEnabled?: boolean`, exibir a `ExpressiveTag` `"Online"` / `"Prática Local"` no cabeçalho da Sala de Espera e renderizar o indicador de Moderador idêntico com `icon="crown"` e `label="Moderador"` (`tone="action"`)

---

## Fase 3: Telas Multiplayer (`src/view/`)
*Objetivo: Conectar `MULTIPLAYER_EXIT_CONFIRM_PROPS` e `state.isRealtimeEnabled` nas 3 arenas multiplayer.*

- [ ] **T004** Atualizar `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx` (incluindo `themeMode={state.isNightPhase ? 'dark' : 'light'}` no `ConfirmModal`) e `src/view/desenho.tsx` aplicando `MULTIPLAYER_EXIT_CONFIRM_PROPS` e passando `isRealtimeEnabled={state.isRealtimeEnabled}` para cada `*LobbySection`

---

## Fase 4: Testes de Renderização e Regressão (`tests/`)
*Objetivo: Validar nos 3 jogos a igualdade do modal de saída, do ícone de coroa e da tag de modo amigável.*

- [ ] **T005** Adicionar testes de renderização em `tests/components/multiplayerEntryAndLobby.test.tsx` validando nos 3 lobbies (`Adedonha`, `Cidade Dorme` e `Desenho`) o ícone `crown` do Moderador e a tag `"Online"` / `"Prática Local"` (sem `"Realtime Ativo"` / `"Modo Offline"`)
- [ ] **T006** Adicionar testes em `tests/mocks/adedonhaScreen.mock.test.tsx`, `tests/mocks/cidadeDormeScreen.mock.test.tsx` e `tests/mocks/desenhoScreen.mock.test.tsx` verificando a redação unificada do `ConfirmModal` quando `confirmingExit: true`

---

## Fase 5: Verificação Arquitetural e Pull Request
*Objetivo: Garantir 0 violações e 0 avisos no Harness MVVM e no Verificador do Design System.*

- [ ] **T007** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) confirmando **0 violações**
- [ ] **T008** Realizar commits convencionais (`docs(design-system): ...`, `style(view): ...`, `test(view): ...`) e abrir Pull Request vinculado a `Closes #202` seguindo `/commit-e-pr`
