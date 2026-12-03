# 🏗️ Plano de Implementação Técnica (`plan.md`): Design System & Views — Padronização Unificada da Inscrição e Lobby nas Salas Multiplayer

- **Branch:** `feat/048-ds-padronizar-lobby-multiplayer`
- **Data:** 2026-12-02
- **Status:** Implementado
- **Especificação de Origem:** `specs/048-ds-padronizar-lobby-multiplayer/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Milestone:** `v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`

---

## 1. Resumo Técnico

Refatoração estritamente na camada de apresentação (`src/view/` e documentação `design-system/`) para unificar a experiência de **Inscrição Pré-Sala (`!state.room`)** e **Lobby da Sala (`room.phase === 'lobby'`)** nos três minigames multiplayer (`Adedonha Bíblica`, `Cidade Dorme` e `Desenho Relâmpago`), adotando a **Adedonha Bíblica** como modelo canônico:
- **Inscrição unificada (`MultiplayerEntrySection`):** extrai `src/view/components/multiplayerEntrySection.tsx` (substituindo `adedonhaEntrySection.tsx`, `cidadeDormeEntrySection.tsx` e o JSX inline de `!state.room` em `src/view/desenho.tsx`), garantindo barra superior (`"Voltar"` + tag `"Realtime Ativo"` / `"Modo Offline"`), `GameCard`, banner de erro com `alert-circle`, card único `"Identificação na Sala"`, campo `"Seu Apelido"`, abas `"Criar Sala"` / `"Entrar com PIN"` (`ExpressiveChip` `role="tab"`), estado `loading` nos botões `primaryJumbo` sem desmontar o formulário e rodapé condicional de sala demo offline.
- **Lobby unificado em 2 abas (`room.phase === 'lobby'`):** extrai `src/view/components/desenhoLobbySection.tsx` no padrão de 2 abas da Adedonha (`"Jogar & Sala"` | `"Pacotes & Regras"`), alinha a ordem e contraste de participantes em `src/view/components/cidadeDormeLobbySection.tsx` (`"Participantes na Sala"` abrindo a Aba 1 com ícones `crown`/`account`, sufixo `"(Você)"` e botão `danger` de remoção do anfitrião), e expõe leitura dos parâmetros na Aba 2 para convidados nos 3 jogos.
- **Zero impacto pós-lobby e nas camadas internas:** `src/model/`, `src/infra/`, `src/usecase/`, `src/di/`, `src/viewmodel/`, `src/app/` e todas as fases ativas de jogo permanecem intocados.

---

## 2. Verificação Constitucional (*Constitution Check*)

*GATE OBRIGATÓRIO: Todos os itens abaixo devem estar verificados antes de iniciar `/speckit.implement`.*

- [x] **Artigo I (SDD)**: `spec.md`, `plan.md` e `tasks.md` revisados e aprovados pelo usuário antes de editar `src/` ou `design-system/`.
- [x] **Artigo II (MVVM 7 Pastas)**: Alterações restritas a `src/view/components/` e `src/view/*.tsx`. Componentes em `src/view/components/` recebem dados/callbacks exclusivamente via `props` (`export type ...Props`), sem importar `viewmodel`, `expo-router`, `usecase`, `infra` ou `di`.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/adedonha.tsx`, `src/app/cidade-dorme.tsx` e `src/app/desenho.tsx` permanecem rotas finas de 2 linhas; toda navegação continua nas ViewModels existentes.
- [x] **Artigo II (Vocabulário & TypeScript)**: Zero `any`, `React.FC`, `export default` em `components/` ou `interface` para `Props`.
- [x] **Artigo III (Design System)**: Reutiliza 100% dos tokens existentes em `src/view/theme.ts` via `useTheme()` (`card.*`, `banner.*`, `space.*`, `font.*`, `radius.*`, `border.thin`, `elevation.card`), sem adicionar valores literais.
- [x] **Artigo IV (Testabilidade Offline)**: Cobertura via RNTL/Mocks para `MultiplayerEntrySection`, `DesenhoLobbySection`, `AdedonhaScreen`, `CidadeDormeScreen`, `DesenhoScreen` e teste de integração `desenho.integration.test.tsx`.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

Ordem estrita de dentro para fora:

```text
design-system/
└─ 05-padroes.md                                    # [ALTERAR] Documentar Padrão 4: Inscrição e Lobby em Sala Multiplayer

src/
├─ model/                                           # [INALTERADO]
├─ infra/                                           # [INALTERADO]
├─ usecase/                                         # [INALTERADO]
├─ di/                                              # [INALTERADO]
├─ viewmodel/                                       # [INALTERADO]
├─ view/
│  ├─ components/
│  │  ├─ multiplayerEntrySection.tsx                # [CRIAR] Seção compartilhada de inscrição (!room) seguindo modelo da Adedonha
│  │  ├─ desenhoLobbySection.tsx                    # [CRIAR] Lobby do Desenho Relâmpago em 2 abas seguindo AdedonhaLobbySection
│  │  ├─ adedonhaLobbySection.tsx                   # [ALTERAR] Exibir Parâmetros da Partida em modo leitura + aviso informativo para convidados na Aba 2
│  │  ├─ cidadeDormeLobbySection.tsx                # [ALTERAR] Alinhar título/contagem do GameCard, posicionar Participantes na Sala como 1º card da Aba 1 com ícones crown/account + "(Você)" e corrigir contraste nos itens com remoção
│  │  ├─ adedonhaEntrySection.tsx                   # [REMOVER] Substituído por multiplayerEntrySection.tsx
│  │  └─ cidadeDormeEntrySection.tsx                # [REMOVER] Substituído por multiplayerEntrySection.tsx
│  ├─ adedonha.tsx                                  # [ALTERAR] Consumir MultiplayerEntrySection em !state.room
│  ├─ cidade-dorme.tsx                              # [ALTERAR] Consumir MultiplayerEntrySection em !state.room
│  └─ desenho.tsx                                   # [ALTERAR] Usar loading && room na tela cheia, KeyboardAvoidingView + MultiplayerEntrySection em !state.room, tag única no topBar, alert-circle no errorBanner e DesenhoLobbySection em phase === 'lobby'
└─ app/
   ├─ adedonha.tsx                                  # [INALTERADO] Rota fina de 2 linhas
   ├─ cidade-dorme.tsx                              # [INALTERADO] Rota fina de 2 linhas
   └─ desenho.tsx                                   # [INALTERADO] Rota fina de 2 linhas
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos / Componente (`@/view/theme`) |
| :--- | :--- | :--- |
| Barra superior de Inscrição (`!room`) | `ExpressiveButton` (`outlined`, `arrow-left`) + `ExpressiveTag` (`tone="action"`) | `space.sm`, `icon.sm` (`cloud-check-outline` / `lan`) |
| Hero do Jogo e Cabeçalho do Lobby | `GameCard` | `card.bg`, `card.border`, `card.radius`, `card.padding`, `elevation.card` |
| Card `"Identificação na Sala"` e Cards do Lobby | Container `View` estilizado (`cardBox` / `entryCard`) | `card.bg`, `card.border`, `border.thin`, `card.radius`, `card.padding`, `elevation.card`, `space.md` |
| Seletor `"Criar Sala"` / `"Entrar com PIN"` e Abas do Lobby | `ExpressiveChip` (`role="tab"`, `flexGrow`) | `chip.bg.*`, `chip.border.*`, `chip.minHeight`, `space.sm` |
| Campos `"Seu Apelido"` e `"Código PIN da Sala"` | `ExpressiveTextField` (`account-outline`, `pound`) | `input.*`, `space.md` |
| Ação Principal de Criar / Entrar / Iniciar Partida | `ExpressiveButton` (`variant="primaryJumbo"`) | `button.jumbo.height` (`64 dp`), `color.action`, `color.onAction` |
| Lista de Participantes na Sala | `ExpressiveTag` (`crown` / `account`) + `ExpressiveButton` (`variant="icon"`, `tone="danger"` no Cidade Dorme) | `tag.action.*`, `tag.neutral.*`, `space.sm`, `color.surface`, `radius.md` |
| Aviso de Espera do Convidado e Aviso Somente Leitura | Banner informativo inline + `MaterialCommunityIcons` (`clock-outline`, `information-outline`) | `banner.info.bg`, `banner.info.text`, `banner.radius`, `space.md`, `font.body`, `font.label`, `font.caption` |
| Banner de Erro / Alerta de Pacote | Banner de erro inline + `MaterialCommunityIcons` (`alert-circle`) | `banner.error.bg`, `banner.error.border`, `banner.error.text`, `radius.md`, `border.thin`, `space.md` |

---

## 5. Estratégia de Testes (`tests/`)

- **Componentes (`tests/components/multiplayerEntryAndLobby.test.tsx` — CRIAR):**
  - `MultiplayerEntrySection`: alternância entre abas `"Criar Sala"` e `"Entrar com PIN"`, preservação do apelido digitado, desabilitação e rótulos `"Conectando..."` / `"Entrando..."` em `loading=true`, exibição do banner de erro com `alert-circle`, exibição condicional do botão de sala demo apenas quando `!isRealtimeEnabled && onJoinDemoRoom`.
  - `DesenhoLobbySection`: alternância entre Aba 1 (`"Jogar & Sala"`) e Aba 2 (`"Pacotes & Regras"`), tags de participantes com `crown`/`account` e `"(Você)"`, `waitingCard` para convidado, parâmetros em modo leitura para convidado e editáveis para anfitrião.
  - `CidadeDormeLobbySection` e `AdedonhaLobbySection`: presença de `"Participantes na Sala"` abrindo a Aba 1 com `"(Você)"`, remoção de jogador pelo anfitrião no Cidade Dorme e leitura de parâmetros na Aba 2 para convidados.
- **Mocks de Tela (`tests/mocks/adedonhaScreen.mock.test.tsx`, `tests/mocks/cidadeDormeScreen.mock.test.tsx`, `tests/mocks/desenhoScreen.mock.test.tsx` — ATUALIZAR):**
  - Validar que `AdedonhaScreen`, `CidadeDormeScreen` e `DesenhoScreen` preservam todos os fluxos existentes e adotam os novos rótulos/abas padronizados em `!state.room` e `room.phase === 'lobby'`.
- **Integração Real (`tests/integration/desenho.integration.test.tsx` — ATUALIZAR):**
  - Atualizar a entrada na sala demo (`"Entrar na Sala Demo Offline (DR2026)"`) e a verificação do título padronizado do Lobby (`"Sala DR2026 · Lobby Multiplayer"`), mantendo intacto todo o restante do fluxo real de partida.
