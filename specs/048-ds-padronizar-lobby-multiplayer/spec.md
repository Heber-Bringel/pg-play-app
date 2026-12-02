# 📋 Especificação de Funcionalidade (`spec.md`): Design System & Views — Padronização Unificada da Inscrição e Lobby nas Salas Multiplayer

- **Branch da Feature:** `feat/048-ds-padronizar-lobby-multiplayer`
- **Criado em:** 2026-12-02
- **Status:** Implementado
- **Caso(s) de Uso / Requisito(s):** `UC07`, `UC08`, `UC12` (`RF18`–`RF21`, `RF44`, `RNF01`, `RNF03`–`RNF07`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `design-system/05-padroes.md` e `docs/harness/04-views-e-design-system.md`
- **Milestone:** `v1.0.0 — Jogos em Sala Multiplayer (UC07–UC08)`
- **Modelo Canônico de Referência:** `Adedonha Bíblica` (`src/view/adedonha.tsx`, `src/view/components/adedonhaEntrySection.tsx` e `src/view/components/adedonhaLobbySection.tsx`)

---

## 1. Contexto & Diagnóstico de Inconsistências Atuais

Nos três minigames em **Sala Multiplayer** do **PG PLAY** (`Adedonha Bíblica`, `Cidade Dorme` e `Desenho Relâmpago`), o fluxo de entrada/inscrição (`!state.room`) e a sala de espera antes do início da partida (`room.phase === 'lobby'`) apresentam divergências visuais, ergonômicas e estruturais em relação ao modelo de referência da **Adedonha Bíblica**:

1. **Inscrição Pré-Sala (`!state.room`)**:
   - **Desenho Relâmpago (`src/view/desenho.tsx`):**
     - Renderiza toda a inscrição inline na tela (sem componente dedicado e sem `KeyboardAvoidingView` / `automaticallyAdjustKeyboardInsets`).
     - Usa `if (state.loading)` global, desmontando todo o formulário ao tocar em criar/entrar, enquanto `Adedonha` e `Cidade Dorme` usam `if (state.loading && state.room)` mantendo o formulário visível com botão desabilitado (`"Conectando..."` / `"Entrando..."`).
     - Botão de retorno rotulado `"Sair"` (em vez de `"Voltar"`), tag de conexão sem ícone e com texto divergente (`"Multiplayer Online"` / `"Multiplayer Local"` em vez de `"Realtime Ativo"` com `cloud-check-outline` / `"Modo Offline"` com `lan`).
     - Divide o formulário em **dois cards separados** exibidos simultaneamente (*"Seu Apelido na Sala"* + *"Criar Nova Sala"* e *"Entrar com Código PIN"* + *"Entrar na Sala"* secundário), sem abas segmentadas (`Criar Sala` | `Entrar com PIN`), sem ícones/textos auxiliares nos campos, `maxLength={10}` no PIN (em vez de `6`), banner de erro sem ícone `alert-circle` e botão de sala demo exibido mesmo quando `isRealtimeEnabled === true`.
   - **Cidade Dorme (`src/view/components/cidadeDormeEntrySection.tsx`):**
     - Duplica quase integralmente o código de `AdedonhaEntrySection`, porém diverge no rótulo/ícone offline (`"Sem Conexão Realtime"` / `cloud-off-outline`) e adiciona um bloco interno extra com `ActivityIndicator` fora do padrão de botão em carregamento da Adedonha.

2. **Lobby de Espera da Sala (`room.phase === 'lobby'`)**:
   - **Desenho Relâmpago (`src/view/desenho.tsx`):**
     - Cabeçalho da sala usa duas tags separadas sem ícone (`PIN ...` + `Rodada ...`) em vez de uma única `ExpressiveTag` com ícone `access-point` (`PIN ${code} · ...`).
     - Não possui a navegação em **2 abas (`ExpressiveChip` com `role="tab"` e `flexGrow`)** do modelo da Adedonha, empilhando jogadores, 10 chips de pacotes, 3 chips de tempo, 5 chips de rodadas e botão de início em uma única coluna longa.
     - Tags de participantes usam `(Anfitrião)` sem sufixo `(Você)`, sem ícones `crown`/`account`, e aplicam `tone="action"` no jogador local em vez do Moderador/Anfitrião.
     - Convidados (`!isCurrentPlayerHost`) não conseguem consultar os pacotes/parâmetros configurados na sala, e o aviso de espera não usa o layout `waitingCard` (`banner.info.bg` + ícone `clock-outline` + `font.body`).
   - **Cidade Dorme (`src/view/components/cidadeDormeLobbySection.tsx`):**
     - Posiciona o card de voz antes do card de participantes (invertendo a ordem da Adedonha, onde `"Participantes na Sala"` abre a aba principal).
     - Nas linhas numeradas de participantes, aplica `backgroundColor: color.surfaceVariant` com texto `color.onActionContainer` nos avatares de não-anfitriões, prejudicando consistência cromática entre claro/escuro e divergindo da identificação por ícone `crown` (Moderador) / `account` (Jogador) + sufixo `(Você)`.
   - **Adedonha Bíblica (`src/view/components/adedonhaLobbySection.tsx`):**
     - Na aba de configuração, oculta o card `"Parâmetros da Partida"` (tempo e rodadas) para convidados em vez de exibi-lo em modo somente leitura com aviso informativo como no Cidade Dorme.

---

## 2. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Fluxo unificado de Inscrição na Sala (`!state.room`) nos 3 jogos multiplayer (Prioridade: P1)

Como **Participante ou Líder do PG**, quero encontrar exatamente a mesma estrutura visual, rótulos, ícones e abas (*Criar Sala* / *Entrar com PIN*) ao abrir qualquer jogo em Sala Multiplayer (`Adedonha Bíblica`, `Cidade Dorme` ou `Desenho Relâmpago`), para entrar rapidamente sem reaprender a tela a cada jogo (`RNF03`, `RNF04`, `RNF07`).

**Por que esta prioridade:** É a porta de entrada de todos os jogos multiplayer; elimina confusão sobre onde digitar o apelido ao entrar por PIN e respeita o Princípio 4 do Design System (no máximo um botão primário visível por vez).

**Como testar independentemente:** Renderizar `AdedonhaScreen`, `CidadeDormeScreen` e `DesenhoScreen` com `state.room = null` e validar barra superior (`"Voltar"` + tag `"Realtime Ativo"` / `"Modo Offline"`), `GameCard` hero, banner de erro com `alert-circle`, card único `"Identificação na Sala"`, campo `"Seu Apelido"`, abas `"Criar Sala"` / `"Entrar com PIN"`, estados `loading` nos botões Jumbo e rodapé condicional de sala demo offline.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador abre `Adedonha Bíblica`, `Cidade Dorme` ou `Desenho Relâmpago` ainda fora de uma sala (`!state.room`), **Quando** a tela renderiza, **Então** exibe o componente compartilhado `MultiplayerEntrySection` dentro de `KeyboardAvoidingView` + `ScrollView` (`automaticallyAdjustKeyboardInsets`), contendo:
   - Barra superior com botão `"Voltar"` (`outlined`, `arrow-left`) e `ExpressiveTag` (`"Realtime Ativo"` com `cloud-check-outline` quando `isRealtimeEnabled === true`, ou `"Modo Offline"` com `lan` quando `false`);
   - `GameCard` apresentando título, descrição, faixa de jogadores e ícone do respectivo minigame;
   - Card único `"Identificação na Sala"` (`card.padding`, `elevation.card`) com campo `"Seu Apelido"` (`icon="account-outline"`, `maxLength={20}`) e 2 abas `ExpressiveChip` (`role="tab"`, `flexGrow`): `"Criar Sala"` (selecionada por padrão, exibindo `"Criar Sala (Moderador)"` `primaryJumbo`) e `"Entrar com PIN"` (exibindo `"Código PIN da Sala"` `icon="pound"`, `maxLength={6}` e `"Entrar na Sala"` `primaryJumbo`).
2. **Dado** que o jogador toca em `"Criar Sala (Moderador)"` ou `"Entrar na Sala"` e `state.loading` fica `true` enquanto `state.room` ainda é `null`, **Quando** aguarda resposta, **Então** o formulário **não é desmontado**: o botão primário ativo fica `disabled` exibindo `"Conectando..."` (modo criar) ou `"Entrando..."` (modo PIN).
3. **Dado** que ocorre um erro de validação ou conexão (`state.error !== null`), **Quando** exibido na tela de inscrição ou na sala, **Então** renderiza o banner semântico `banner.error.*` combinando cor + borda + ícone `alert-circle` + texto (`RNF06`) com `accessibilityLiveRegion="assertive"`.
4. **Dado** que `isRealtimeEnabled === false` e o jogo oferece sala de demonstração (`onJoinDemoRoom` fornecido em `Adedonha` e `Desenho Relâmpago`), **Quando** a inscrição é exibida, **Então** mostra o rodapé de demonstração com botão `outlined` (`play-circle-outline`); quando `isRealtimeEnabled === true` ou `onJoinDemoRoom` não é fornecido (`Cidade Dorme`), o rodapé de demonstração **não** é exibido.

---

### História de Usuário 2 — Estrutura unificada do Lobby de Espera (`room.phase === 'lobby'`) em 2 abas (Prioridade: P1)

Como **Moderador ou Convidado conectado a uma Sala Multiplayer**, quero visualizar o Lobby organizado no mesmo padrão de 2 abas da Adedonha (*Aba 1: Sala, Participantes e Ação de Início* · *Aba 2: Parâmetros e Conteúdo da Partida*), sem alterar nenhuma fase posterior dos jogos (`filling`, `role_reveal`, `night_*`, `day_*`, `drawing`, `turn_summary`, `finished`).

**Por que esta prioridade:** Elimina a rolagem excessiva no Lobby do Desenho Relâmpago, permite que convidados consultem as regras configuradas e padroniza a identificação de Moderador (`crown`) e jogador local (`(Você)`) nos três jogos.

**Como testar independentemente:** Renderizar cada um dos 3 jogos em `room.phase === 'lobby'` nos papéis de Moderador (`isCurrentPlayerHost = true`) e Convidado (`isCurrentPlayerHost = false`), alternar entre as 2 abas e verificar participantes, controles de início, card de espera (`clock-outline`) e parâmetros em modo editável (Moderador) vs somente leitura (Convidado).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `room.phase === 'lobby'` em qualquer um dos 3 jogos multiplayer, **Quando** o Lobby é renderizado, **Então** apresenta:
   - Barra superior da sala com botão `"Sair"` (`outlined`, `arrow-left` acionando `ConfirmModal`) e **uma única** `ExpressiveTag` (`tone="action"`) identificando o `PIN` da sala e o status/rodada com ícone;
   - `GameCard` com título `"Sala [PIN] · Lobby ..."`, descrição contextualizada para Moderador vs Convidado e `playersTag` com total de jogadores;
   - Linha de **2 abas** (`ExpressiveChip` com `role="tab"`, `flexGrow`): **Aba 1** focada na roda de participantes e início da partida, e **Aba 2** focada nos parâmetros/conteúdos da sala (`icon="tune-variant"`).
2. **Dado** que o usuário está na **Aba 1** do Lobby, **Quando** visualiza os participantes, **Então** o primeiro card lista os jogadores identificando o Moderador/Anfitrião com ícone `crown` e destaque `action`, os demais com ícone `account`, e o próprio aparelho com o sufixo `" (Você)"` (preservando no `Cidade Dorme` o botão `icon` `danger` `"Remover participante [Nome]"` exclusivo para o Moderador remover convidados no Lobby).
3. **Dado** que o usuário é Convidado (`isCurrentPlayerHost === false`), **Quando** está na **Aba 1**, **Então** vê o `waitingCard` padronizado (`banner.info.bg` + ícone `clock-outline` + mensagem de espera); **Quando** alterna para a **Aba 2**, **Então** visualiza o aviso informativo (`information-outline`: *"Somente o moderador altera os parâmetros da sala."*) e os parâmetros/pacotes/colunas em modo somente leitura (`disabled`).
4. **Dado** que a partida avança para qualquer fase após `lobby` (`roulette`, `filling`, `tally`, `round_summary`, `role_reveal`, `night_*`, `day_*`, `drawing`, `turn_summary`, `finished`), **Quando** renderizada, **Então** seu comportamento e layout permanecem **100% inalterados**.

---

### Casos de Borda (Edge Cases)

- **Submissão em andamento na inscrição (`loading === true` e `room === null`):** preserva o texto já digitado em `nicknameInput` e `roomCodeInput` sem desmontar `MultiplayerEntrySection`.
- **Remoção de participantes no Cidade Dorme:** continua disponível apenas no Lobby do `Cidade Dorme` (`isCurrentPlayerHost && !player.isHost`), com alvo mínimo de `48 dp × 48 dp` (`ExpressiveButton` `variant="icon"` `tone="danger"`).
- **Bloqueio de pacote único no Desenho Relâmpago:** tentar desmarcar a última categoria na Aba 2 exibe `categoryWarning` em banner semântico com ícone `alert-circle` e `accessibilityLiveRegion="polite"`.
- **Mínimo de jogadores para iniciar:** botão `primaryJumbo` na Aba 1 permanece `disabled` enquanto `players.length < 2` (`Desenho`) ou `players.length < 5` (`Cidade Dorme`).

---

## 3. Escopo e Fronteiras

### Dentro do Escopo
- Extrair `src/view/components/multiplayerEntrySection.tsx` unificando a etapa `!state.room` de `Adedonha`, `Cidade Dorme` e `Desenho Relâmpago` (removendo os duplicados `adedonhaEntrySection.tsx` e `cidadeDormeEntrySection.tsx`).
- Extrair `src/view/components/desenhoLobbySection.tsx` no padrão de 2 abas da Adedonha e alinhar `adedonhaLobbySection.tsx`, `cidadeDormeLobbySection.tsx` e o cabeçalho/loading de `src/view/desenho.tsx`.
- Documentar o **Padrão 4: Inscrição e Lobby em Sala Multiplayer** em `design-system/05-padroes.md`.
- Atualizar e expandir os testes de componentes, mocks de tela e integração afetados pelos rótulos/abas padronizados.

### Fora do Escopo *(Proibido alterar nesta Spec)*
- Qualquer tela ou fase pós-lobby (`drawing`, `turn_summary`, `filling`, `tally`, `role_reveal`, `night_*`, `day_*`, `finished`).
- Qualquer regra de negócio, contrato ou implementação em `src/model/`, `src/infra/`, `src/usecase/`, `src/di/` ou `src/viewmodel/`.
- Criação de novos tokens em `src/view/theme.ts` (reutilizar 100% dos tokens semânticos e de componente já existentes).

---

## 4. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais e Não Funcionais
- **`RF-01` (`RNF03`, `RNF04`)**: Unificar a inscrição pré-sala (`!state.room`) dos três jogos multiplayer em um único componente reutilizável `MultiplayerEntrySection` seguindo fielmente a estrutura da Adedonha (card único `"Identificação na Sala"`, campo `"Seu Apelido"` e abas `"Criar Sala"` / `"Entrar com PIN"`).
- **`RF-02` (`RF18`–`RF21`, `RF44`)**: Padronizar o Lobby (`room.phase === 'lobby'`) dos três jogos multiplayer com `GameCard`, 2 abas `ExpressiveChip` (`role="tab"`, `flexGrow`), card `"Participantes na Sala"` (`crown` / `account` + `"(Você)"`), card de início do Moderador / `waitingCard` (`clock-outline`) do Convidado e visualização somente leitura dos parâmetros na Aba 2 para convidados.
- **`RF-03` (`RNF01`, `RNF06`, `RNF07`)**: Utilizar exclusivamente tokens existentes em `src/view/theme.ts` e componentes de `src/view/components/`, garantindo alvos mínimos `>= 48 dp` (`64 dp` Jumbo) e redundância visual (cor + forma + ícone + texto) em todos os banners e estados.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- Nenhuma entidade alterada; consome apenas via `import type` os tipos existentes `AdedonhaRoom`, `CidadeDormeRoom` e `DesenhoRoom` em `src/model/entities/multiplayerSession.ts`.

---

## 5. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Padronização Visual e Ergonômica)**: `Adedonha`, `Cidade Dorme` e `Desenho Relâmpago` compartilham exatamente o mesmo fluxo de inscrição (`MultiplayerEntrySection`) e a mesma arquitetura de Lobby em 2 abas, sem qualquer alteração nas fases de jogo posteriores.
- **`CS-02` (Acessibilidade WCAG 2.1 AA)**: Abas com `role="tab"` e `accessibilityState={{ selected }}`, banners com `accessibilityLiveRegion` + ícone explícito, e zero problemas de contraste nos modos Claro e Escuro.
- **`CS-03` (Arquitetura MVVM & Design System)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) executa com **0 violações**.
