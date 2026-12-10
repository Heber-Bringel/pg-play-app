# 📋 Especificação de Funcionalidade (`spec.md`): Padronização dos Modais de Saída, Indicador de Moderador e Tag Amigável de Modo nos Lobbies Multiplayer

- **Branch da Feature:** `feat/202-ds-padronizar-lobbies-modais-saida`
- **Criado em:** 2026-12-08
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC07`, `UC08`, `UC12` (`RF11`, `RNF03`, `RNF05`, `RNF06`, `RNF07`, `RNF08`, `RNF10`) — Ref.: `design-system/05-padroes.md` (Padrão 4), `design-system/01-principios.md` (Princípio 1), `design-system/06-acessibilidade.md`, `specs/060-ux-remover-textos-tecnicos-interface/`
- **Issue vinculada:** `#202` (`Heber-Bringel/pg-play-app#202`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Redação única e acolhedora no modal de confirmação de saída dos 3 jogos multiplayer (Prioridade: P1)

Como **participante em uma sala multiplayer** (*Adedonha Bíblica*, *Cidade Dorme* ou *Desenho Relâmpago*), quando eu tocar em *"Sair"*, quero ler sempre a mesma confirmação clara e sem jargão técnico — informando que a partida continua para os demais jogadores da sala —, para entender com segurança o efeito da minha saída em qualquer modalidade.

**Por que esta prioridade:** Hoje cada jogo exibe um título e uma descrição diferentes: Adedonha diz *"A rodada continua para os outros jogadores da sala."*, Cidade Dorme diz *"A sessão continua para os demais jogadores da roda."* (e não aplica `themeMode` escuro na fase da Noite) e Desenho diz *"Você será desconectado desta partida multiplayer."* (omitindo que o jogo continua para os outros e usando o jargão *"multiplayer"*).

**Como testar independentemente:** Renderizar `AdedonhaScreen`, `CidadeDormeScreen` (dia e noite) e `DesenhoScreen` com `confirmingExit: true` e validar que os 3 modais exibem título, descrição e rótulos de botões 100% idênticos.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador está em uma sala ativa de *Adedonha Bíblica*, *Cidade Dorme* ou *Desenho Relâmpago*, **Quando** toca no botão *"Sair"* abrindo o `ConfirmModal`, **Então** os 3 jogos exibem exatamente o mesmo título (*"Deseja sair da sala?"*), a mesma descrição (*"A partida continua para os demais jogadores da sala."*) e os mesmos botões (*"Continuar Jogando"* e *"Confirmar Saída"*).
2. **Dado** que o jogador está na fase da Noite do *Cidade Dorme* (`state.isNightPhase === true`), **Quando** o `ConfirmModal` de saída é exibido, **Então** o modal respeita `themeMode="dark"` em harmonia cromática com a tela noturna.

---

### História de Usuário 2 — Indicador de Moderador padronizado com ícone de coroa (`crown`) nos 3 lobbies (Prioridade: P1)

Como **participante na Sala de Espera (`room.phase === 'lobby'`)** de qualquer jogo multiplayer, quero identificar imediatamente quem é o Moderador da sala por meio do mesmo indicador visual com ícone de coroa (`crown`) + rótulo `"Moderador"` (`tone="action"`) e ver meu próprio nome marcado com `" (Você)"`, com consistência visual entre Adedonha, Cidade Dorme e Desenho Relâmpago.

**Por que esta prioridade:** Hoje `AdedonhaLobbySection` e `CidadeDormeLobbySection` exibem uma tag de texto `"Moderador"` **sem** o ícone `crown` previsto no Design System, enquanto `DesenhoLobbySection` exibe apenas o ícone `crown` dentro de pílulas soltas **sem** o selo `"Moderador"` nem anúncio acessível explícito de moderação.

**Como testar independentemente:** Renderizar `AdedonhaLobbySection`, `CidadeDormeLobbySection` e `DesenhoLobbySection` com uma lista contendo um jogador `isHost: true` e convidados `isHost: false`; comprovar nos 3 lobbies a presença do ícone `crown`, do rótulo `"Moderador"` (`tone="action"`) e do sufixo `" (Você)"` para o jogador local.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a sala está em `phase === 'lobby'` em *Adedonha*, *Cidade Dorme* ou *Desenho Relâmpago*, **Quando** a lista *"Participantes na Sala"* é renderizada, **Então** o jogador com `isHost === true` exibe nos 3 jogos o mesmo indicador `ExpressiveTag` com `icon="crown"`, `label="Moderador"` e `tone="action"`, combinando cor + forma + ícone + texto (`WCAG 1.4.1` / `RNF06`).
2. **Dado** que há jogadores convidados (`isHost === false`) na Sala de Espera, **Quando** a lista é renderizada nos 3 lobbies, **Então** os convidados são identificados de forma consistente (`account` / numeração legível nos temas claro e escuro) e o jogador local exibe o sufixo `" (Você)"`.

---

### História de Usuário 3 — Tag amigável de modo (`"Online"` / `"Prática Local"`) visível nos lobbies e alinhada no Padrão 4 do Design System (Prioridade: P1)

Como **participante na Sala de Espera** e como **desenvolvedor/avaliador consultando `design-system/05-padroes.md`**, quero ver na Sala de Espera dos 3 jogos a mesma tag amigável de modo já adotada na tela de entrada (`"Online"` com `cloud-check-outline` ou `"Prática Local"` com `lan`) e encontrar essa nomenclatura fielmente documentada no Padrão 4, sem retorno dos jargões antigos (`"Realtime Ativo"` / `"Modo Offline"`).

**Por que esta prioridade:** A Issue `#153` (`specs/060-ux-remover-textos-tecnicos-interface`) substituiu `"Realtime Ativo"` / `"Modo Offline"` por `"Online"` / `"Prática Local"` em `MultiplayerEntrySection`, mas (a) `design-system/05-padroes.md` ficou desatualizado citando os termos antigos e (b) ao entrar na Sala de Espera (`room.phase === 'lobby'`), a tag de modo desaparece nos 3 jogos.

**Como testar independentemente:** Renderizar os 3 componentes de lobby com `isRealtimeEnabled={true}` e `isRealtimeEnabled={false}`, verificando a renderização de `"Online"` (`cloud-check-outline`) e `"Prática Local"` (`lan`) e a ausência total de `"Realtime Ativo"` / `"Modo Offline"`; inspecionar `design-system/05-padroes.md`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `state.isRealtimeEnabled === true`, **Quando** o jogador visualiza a Sala de Espera (`AdedonhaLobbySection`, `CidadeDormeLobbySection` ou `DesenhoLobbySection`), **Então** o cabeçalho do card da sala exibe `ExpressiveTag` com `label="Online"`, `icon="cloud-check-outline"`, `tone="action"` e `accessibilityLabel="Modo Multiplayer Online"`.
2. **Dado** que `state.isRealtimeEnabled === false`, **Quando** o jogador visualiza a Sala de Espera em qualquer um dos 3 jogos, **Então** o cabeçalho do card da sala exibe `ExpressiveTag` com `label="Prática Local"`, `icon="lan"`, `tone="action"` e `accessibilityLabel="Modo Prática Local"`.
3. **Dado** o documento `design-system/05-padroes.md` (Padrão 4), **Quando** revisado, **Então** prescreve exclusivamente os rótulos amigáveis `"Online"`, `"Prática Local"`, `"Jogar Partida de Exemplo"`, `"Sala de Espera"` e `"Regras da Partida"`, sem nenhuma instrução para exibir `"Realtime Ativo"` ou `"Modo Offline"`.

---

### Casos de Borda (Edge Cases)

- **Não regressão da Issue `#153` (`tests/unit/friendlyErrorMessages.test.ts`):** Nenhum arquivo de `src/view/` pode reintroduzir os termos proibidos `"Realtime Ativo"`, `"Modo Offline"`, `"Sala Demo Offline"` ou `"multiplayer"` visíveis ao usuário final (exceto `accessibilityLabel` já padronizado ou mantendo `"Modo Online"` / `"Modo Multiplayer Online"` compatível com `multiplayerEntryAndLobby.test.tsx`).
- **Telas estreitas (`360 dp`–`390 dp`) e `allowFontScaling`:** A tag `"Online"` / `"Prática Local"` na Sala de Espera fica posicionada no cabeçalho do card da sala (junto ao rótulo do código PIN / status da sala) para não comprimir a `ArenaTopBar`.
- **Contraste em Tema Claro e Escuro (`RNF05`):** Avatares e tags de participantes na lista unificada usam tokens semânticos (`color.actionContainer`/`color.onActionContainer` e `color.surfaceVariant`/`color.onSurface`) garantindo contraste WCAG AA nos dois temas.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (Fonte Única do Modal de Saída Multiplayer)**: Definir e exportar constante tipada `MULTIPLAYER_EXIT_CONFIRM_PROPS` em `src/view/components/confirmModal.tsx` e aplicá-la em `src/view/adedonha.tsx`, `src/view/cidade-dorme.tsx` (com `themeMode`) e `src/view/desenho.tsx`.
- **`RF-02` (Indicador Canônico de Moderador com Coroa)**: Padronizar a exibição de participantes nos 3 lobbies (`adedonhaLobbySection.tsx`, `cidadeDormeLobbySection.tsx`, `desenhoLobbySection.tsx` — opcionalmente extraindo subcomponente compartilhado em `src/view/components/`) exibindo `ExpressiveTag` com `icon="crown"`, `label="Moderador"` e `tone="action"` para `player.isHost`.
- **`RF-03` (Tag Amigável de Modo na Sala de Espera)**: Repassar `isRealtimeEnabled={state.isRealtimeEnabled}` das 3 telas multiplayer para suas respectivas `*LobbySection` e exibir `ExpressiveTag` (`"Online"` / `"Prática Local"`).
- **`RF-04` (Sincronização Documental do Padrão 4)**: Atualizar `design-system/05-padroes.md` alinhando os rótulos do Padrão 4 com `"Online"` / `"Prática Local"`, o indicador `crown` do Moderador e a cópia unificada de saída.

### Entidades e Props Envolvidas
- **`ConfirmModalProps`** e **`MULTIPLAYER_EXIT_CONFIRM_PROPS`** (`src/view/components/confirmModal.tsx`).
- **`AdedonhaLobbySectionProps`**, **`CidadeDormeLobbySectionProps`** e **`DesenhoLobbySectionProps`**: adição da prop `isRealtimeEnabled?: boolean`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Consistência Inter-Jogos)**: Mesma redação de `ConfirmModal`, mesmo indicador de Moderador (`crown` + `"Moderador"`) e mesma tag de modo (`"Online"` / `"Prática Local"`) nos 3 jogos multiplayer.
- **`CS-02` (IHC / Acessibilidade)**: Redundância visual (cor + forma + ícone `crown` / `cloud-check-outline` / `lan` + texto) e `accessibilityLabel` descritivo em todos os indicadores (`RNF06`, `RNF08`).
- **`CS-03` (Arquitetura MVVM & Verificador DS)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) executa com **0 violações e 0 avisos**.
