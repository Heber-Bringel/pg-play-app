# ✅ Lista de Tarefas (`tasks.md`): Design System & Views — Padronização Unificada da Inscrição e Lobby nas Salas Multiplayer

- **Input:** `specs/048-ds-padronizar-lobby-multiplayer/spec.md` e `specs/048-ds-padronizar-lobby-multiplayer/plan.md`
- **Branch sugerida:** `feat/048-ds-padronizar-lobby-multiplayer` (criada a partir da `develop`)
- **Ordem de Execução Obrigatória:** De dentro para fora (`design-system` → `view/components` → `view` → `tests` → `check`)
- **Receitas do Harness:** `/speckit`, `/nova-tela`, `/revisar-arquitetura`, `/commit-e-pr`

> **⚠️ Human Checkpoint (Artigo I §2 da Constituição):** **Aguardar aprovação humana deste `tasks.md` antes de iniciar qualquer edição em `design-system/` ou `src/`.**

---

## Fase 0: Documentação do Padrão no Design System (`design-system/`)
*Objetivo: Registrar oficialmente o padrão de Inscrição e Lobby Multiplayer baseado na Adedonha.*

- [x] **T001** Atualizar `design-system/05-padroes.md` adicionando o **Padrão 4: Inscrição e Lobby em Sala Multiplayer** (estrutura da etapa `!state.room` com card único `"Identificação na Sala"` + abas `"Criar Sala"` / `"Entrar com PIN"`, e estrutura do `phase === 'lobby'` em 2 abas + estados de carregamento, erro, espera e sucesso)

---

## Fases 1, 2, 3 e 4: Domínio, Infraestrutura, Caso de Uso, DI e ViewModel (`src/model/`, `src/infra/`, `src/usecase/`, `src/di/`, `src/viewmodel/`)
*Justificativa (N/A):* A padronização é 100% visual e estrutural na camada `src/view/`; todos os dados, validações e ações de criar sala, entrar por PIN, abrir sala demo, configurar parâmetros, remover jogador e iniciar partida já são expostos pelas ViewModels existentes.

- [x] **T002** *(N/A)* Confirmar que `src/model/`, `src/infra/`, `src/usecase/`, `src/di/`, `src/viewmodel/` e `src/view/theme.ts` não requerem alterações

---

## Fase 5: Componentes Reutilizáveis e Telas Multiplayer (`src/view/components/` e `src/view/`)
*Objetivo: Unificar a inscrição em `MultiplayerEntrySection` e alinhar os 3 Lobbies ao modelo de 2 abas da Adedonha sem tocar nas fases pós-lobby.*

- [x] **T003** Criar `src/view/components/multiplayerEntrySection.tsx` (`export type MultiplayerEntrySectionProps` + `export const MultiplayerEntrySection`):
  - Barra superior com botão `"Voltar"` (`outlined`, `arrow-left`) e `ExpressiveTag` (`"Realtime Ativo"` com `cloud-check-outline` / `"Modo Offline"` com `lan`, `tone="action"`)
  - `GameCard` configurável (`gameTitle`, `gameDescription`, `playersTag`, `gameIcon`)
  - Banner de erro com ícone `alert-circle` + texto `font.body` (`accessibilityLiveRegion="assertive"`)
  - Card único `"Identificação na Sala"` (`card.padding`, `elevation.card`) com `"Seu Apelido"` (`account-outline`, `maxLength={20}`) e 2 abas `ExpressiveChip` (`role="tab"`, `flexGrow`): `"Criar Sala"` (`"Criar Sala (Moderador)"` / `"Conectando..."`) e `"Entrar com PIN"` (`"Código PIN da Sala"` `pound`, `maxLength={6}` + `"Entrar na Sala"` / `"Entrando..."`)
  - Rodapé condicional de sala demo offline (`!isRealtimeEnabled && onJoinDemoRoom`)
- [x] **T004** Criar `src/view/components/desenhoLobbySection.tsx` (`export type DesenhoLobbySectionProps` + `export const DesenhoLobbySection`) espelhando `AdedonhaLobbySection`:
  - `GameCard` (`"Sala ${room.code} · Lobby Multiplayer"`, descrição dinâmica Moderador vs Convidado, `playersTag="${room.players.length} jogador(es)"`, `icon="palette"`)
  - 2 abas `ExpressiveChip` (`role="tab"`, `flexGrow`): `"Jogar & Sala"` (`play-circle-outline`) e `"Pacotes & Regras (${room.config.categories.length})"` (`tune-variant`)
  - Aba 1: card `"Participantes na Sala"` (`ExpressiveTag` com `crown` / `account` + sufixo `" (Você)"`) + card de início do Moderador (`"Começar Partida!"` `primaryJumbo`, `disabled={room.players.length < 2}`) ou `waitingCard` (`clock-outline`) para Convidado
  - Aba 2: aviso informativo para convidados (`information-outline`), card `"Parâmetros da Partida"` (tempo `60s`/`90s`/`120s` e `1`–`5` rodadas) e card `"Pacotes Desenháveis"` (10 categorias + banner `categoryWarning` com `alert-circle`), em modo editável para Moderador e somente leitura (`disabled`) para Convidado
- [x] **T005** Alinhar `src/view/components/adedonhaLobbySection.tsx` e `src/view/components/cidadeDormeLobbySection.tsx`:
  - Em `adedonhaLobbySection.tsx`: exibir `"Parâmetros da Partida"` em modo somente leitura (`disabled={!isCurrentPlayerHost}`) + aviso informativo com `information-outline` para convidados na Aba 2
  - Em `cidadeDormeLobbySection.tsx`: alinhar `GameCard` (`"Sala ${room.code} · Lobby Multiplayer"`, `"${room.players.length} jogador(es)"`), posicionar `"Participantes na Sala"` como 1º card da Aba 1 usando `ExpressiveTag` (`crown` / `account` + `" (Você)"`) combinado ao botão `icon` `danger` `"Remover participante ..."` do Moderador (eliminando o avatar sem contraste em `surfaceVariant` + `onActionContainer`), seguido dos cards de Voz do Narrador e Início / `waitingCard`
- [x] **T006** Integrar nas telas `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx` e `src/view/desenho.tsx` (e remover `src/view/components/adedonhaEntrySection.tsx` e `src/view/components/cidadeDormeEntrySection.tsx`):
  - Em `adedonha.tsx` e `cidade-dorme.tsx`: substituir `AdedonhaEntrySection` e `CidadeDormeEntrySection` por `MultiplayerEntrySection`
  - Em `desenho.tsx`: ajustar guarda de tela cheia para `if (state.loading && state.room)`, envolver `!state.room` em `KeyboardAvoidingView` + `ScrollView` (`automaticallyAdjustKeyboardInsets`) renderizando `MultiplayerEntrySection` (`demoButtonLabel="Entrar na Sala Demo Offline (DR2026)"`), unificar a `ExpressiveTag` da barra superior da sala (`icon="access-point"`), adicionar `alert-circle` ao `errorBanner` e renderizar `DesenhoLobbySection` em `room.phase === 'lobby'`, mantendo **intactas** as fases `drawing`, `turn_summary` e `finished` e as rotas finas em `src/app/`

---

## Fase 6: Testes Automatizados e Verificação Arquitetural (`tests/`)
*Objetivo: Cobrir os novos componentes unificados, atualizar suítes existentes e garantir 0 violações no `npm run check`.*

- [x] **T007** Criar `tests/components/multiplayerEntryAndLobby.test.tsx` testando `MultiplayerEntrySection`, `DesenhoLobbySection`, `AdedonhaLobbySection` e `CidadeDormeLobbySection` (modos criar/PIN, loading sem desmontar, erro com `alert-circle`, demo condicional, abas `play`/`config`, visão Moderador vs Convidado e acessibilidade)
- [x] **T008** Atualizar `tests/mocks/adedonhaScreen.mock.test.tsx`, `tests/mocks/cidadeDormeScreen.mock.test.tsx`, `tests/mocks/desenhoScreen.mock.test.tsx` e `tests/integration/desenho.integration.test.tsx` para refletir a inscrição unificada e o Lobby padronizado
- [x] **T009** Executar `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) e confirmar **0 violações**
- [x] **T010** Realizar commits convencionais por escopo (`docs`, `view`, `tests`) e abrir Pull Request para `develop` seguindo `/commit-e-pr`
