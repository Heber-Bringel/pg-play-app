# 📋 Especificação de Funcionalidade (`spec.md`): Reconexão de sala, espera amigável e otimismo seguro

- **Branch da Feature:** `feat/093-fix-sessao-sala-espera-otimista`
- **Criado em:** 2026-12-28
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC07`, `UC08`, `UC12` (`RF18–RF23`, `RF41–RF44`) e `RNF03`, `RNF11` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#263` (relacionada também a `#185`, `#187`, `#191`, `#198`, `#207` — melhoria de sessão/espera/otimismo)

---

## 1. Cenários de Usuário & Testes de Aceitação

### História de Usuário 1 — Voltar à sala após recarregar a página ou reinstanciar o app (Prioridade: P1)

Como **Moderador ou participante** de uma sala de **Adedonha**, **Cidade Dorme** ou **Desenho Relâmpago**, ao recarregar a página (web) ou reabrir a tela do jogo, quero ser **reconectado automaticamente à minha sala** com o mesmo jogador, pontuação e papel de moderação, sem passar pelo formulário de entrada nem esbarrar em “apelido em uso”.

**Por que esta prioridade:** hoje o token fica salvo, mas não é usado para restaurar a sala; o jogador vê o formulário novamente, a aba abre em “Criar Sala” e o novo `/join` com o mesmo apelido é recusado como duplicado, fazendo parecer que foi “deslogado” (quando na verdade é uma sessão de sala não restaurada).

**Como testar independentemente:** criar uma sala em cada jogo, simular recarga (novo harness com o mesmo armazenamento de sessão/preferência) e confirmar que a tela volta direto ao lobby, mantendo `currentPlayerId` e `isCurrentPlayerHost`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador criou ou entrou em uma sala e o token foi persistido, **Quando** a tela do jogo é remontada (reload), **Então** o app mostra “Reconectando à sua sala...” e entra automaticamente na sala com o mesmo jogador, sem novo `join`.
2. **Dado** que a sala anterior foi encerrada ou o jogador foi expulso, **Quando** a tentativa de restauração falha, **Então** o PIN salvo é limpo, a tela volta à entrada com aviso amigável e o jogador pode criar/entrar em outra sala.
3. **Dado** que o jogador perde a conexão durante a restauração, **Quando** o servidor não responde, **Então** o PIN é mantido, a tela de entrada exibe aviso de conexão e o jogador pode tentar “Entrar na Sala” novamente; o `/join` com token válido **retoma o mesmo jogador** em vez de acusar apelido duplicado.
4. **Dado** que não há sessão salva, **Quando** a tela abre, **Então** o formulário de entrada aparece normalmente (e, se houver PIN salvo sem sessão ativa, a aba “Entrar com PIN” é a padrão).

---

### História de Usuário 2 — Espera lenta com controle e informação clara (Prioridade: P2)

Como jogador aguardando a criação/entrada de uma sala, quero entender o que está acontecendo e ter um botão **Cancelar** quando a conexão demorar, sem sair da tela nem deixar jogador fantasma na sala.

**Como testar independentemente:** iniciar criação/entrada, avançar o limiar de lentidão (4 s) e validar o aviso com texto por etapa e o botão “Cancelar”; ao cancelar, a requisição é abandonada e o jogador criado depois é removido do servidor.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que uma criação/entrada passou de 4 s, **Quando** o aviso de “Conexão lenta...” aparece, **Então** ele mostra uma mensagem específica da etapa (“criando sua sala” ou “entrando na sala”) e um botão “Cancelar” acessível (alvo ≥ 48 dp).
2. **Dado** que o jogador toca em “Cancelar”, **Quando** a requisição retorna depois, **Então** o app sai da sala recém-criada/entrada (compensação `leaveRoom`) e volta à entrada sem erro fantasma.
3. **Dado** que o jogador aguarda em uma sala de Cidade Dorme ou Desenho Relâmpago, **Quando** outro participante perde a conexão, **Então** a lista de jogadores indica “Desconectado” (cor + ícone + texto), como já acontece na Adedonha.

---

### História de Usuário 3 — Otimismo seguro em ações de baixo risco (Prioridade: P3)

Como jogador, quero ver minha ação refletida imediatamente na tela quando ela é previsível, com reversão limpa se o servidor rejeitar, sem sobrescrever atualizações mais novas de outros jogadores.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador remove um participante no lobby do Cidade Dorme, **Quando** confirma a remoção, **Então** o jogador some da lista imediatamente; se o servidor rejeitar, a lista é restaurada sem sobrescrever um snapshot mais novo vindo por WebSocket.
2. **Dado** que um adivinhador envia um palpite no Desenho, **Quando** envia, **Então** o palpite aparece na hora no feed como mensagem própria; ao receber a resposta, é confirmado/substituído pelo resultado oficial e, em erro, removido com aviso.
3. **Dado** que qualquer mutação otimista falha, **Quando** já existe um snapshot do servidor mais recente que o anterior à ação, **Então** o rollback não regride esse snapshot (usa atualização funcional + guarda de versão).

---

### Casos de Borda

- Sem `EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL` (modo `Memory*` offline): a restauração funciona dentro da mesma instância em memória; após reinício real do app o armazenamento em memória se perde e a entrada aparece normalmente.
- Restauração de sala encerrada (404), jogador expulso (`player_kicked`) ou PIN de outro jogo (`wrong_game`): limpar PIN salvo e mostrar aviso sem jargão técnico.
- Sala ainda existente com jogador removido do array de `players`: limpar sessão/PIN e voltar à entrada.
- Duplo clique em “Entrar na Sala” com token válido: `/join` idempotente devolve a mesma sala/jogador.
- Toque em “Cancelar” durante a espera lenta e depois nova tentativa: sem bloqueio de `pending` e sem jogador fantasma.
- WebSocket cai e volta: presença (`isConnected`) é recalculada para as três salas e refletida na UI.

---

## 2. Requisitos da Funcionalidade

### Requisitos Funcionais (`RF`)

- **`RF-01`**: A `ViewModel` de cada jogo multiplayer deve tentar restaurar a sessão ao montar, usando o PIN salvo (`MultiplayerEntryPreference`) + `getLocalPlayerId(roomId)` + `getRoom(roomId)`; em sucesso, aplicar o snapshot e assinar o tempo real sem novo `join`.
- **`RF-02`**: Serviço Cloudflare deve **persistir a sessão antes de resolver** `create*Room`/`join*Room` e enviar `X-Player-Token` também nos `/join*`; o Worker deve retomar o jogador existente quando o token for válido (mesmo apelido não gera `duplicate_nickname`).
- **`RF-03`**: `IMultiplayerEntryPreferenceUseCases` deve oferecer `clearRoomPin(gameKey)` para limpar PIN quando a sala fecha, o jogador é expulso ou a restauração detecta sala inexistente.
- **`RF-04`**: `ServerWaitBanner` deve aceitar ação opcional de cancelar no card de lentidão; `MultiplayerEntrySection` deve exibi-la apenas quando `isSlow && loading && onCancelRequest` e usar mensagem de lentidão por etapa (criar/entrar/demo).
- **`RF-05`**: O Worker deve projetar `isConnected` para jogadores de Cidade Dorme e Desenho (além da Adedonha) e rebroadcast de presença em conexão/desconexão de WebSocket.
- **`RF-06`**: Ações otimistas de baixo risco (remover jogador no Cidade Dorme e enviar palpite no Desenho) devem atualizar a UI imediatamente e reverter com segurança em erro; rollbacks existentes não podem sobrescrever snapshot mais novo.
- **`RF-07`**: A entrada multiplayer deve abrir na aba “Entrar com PIN” quando houver PIN salvo carregado (sem sobrescrever escolha manual do usuário).
- **`RF-08`**: Mensagens visíveis continuam sem jargão técnico (`Cloudflare`, `API`, códigos HTTP, stack etc.), mantendo `FeedbackBanner`/`ServerWaitBanner`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)

- **`MultiplayerEntryPreference`**: preferências locais `lastNickname` e `lastPinByGame` (inalterado; ganha limpeza via Use Case).
- **`CidadeDormePlayer`** e **`DesenhoPlayer`**: ganham `isConnected?: boolean` (informativo, projetado pelo servidor; ausente no modo offline significa conectado).

---

## 3. Critérios de Sucesso e Acessibilidade

- **`CS-01` (IHC / Acessibilidade)**: Botão “Cancelar” dentro do `ServerWaitBanner` usa `ExpressiveButton` com alvo ≥ 48 dp, ícone + rótulo; “Desconectado” usa `ExpressiveTag` com ícone `wifi-off` + texto (não depende só de cor).
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc` + `jest`) executa com **0 violações**.
- **`CS-03` (Design System)**: nenhuma cor literal fora de `src/view/theme.ts`; telas usam apenas componentes de `@/view/components/` e tokens de `@/view/theme`.
