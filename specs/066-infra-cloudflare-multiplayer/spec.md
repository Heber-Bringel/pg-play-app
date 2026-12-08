# 📋 Especificação de Funcionalidade (`spec.md`): Infraestrutura Multiplayer 100% Cloudflare

- **Branch da Feature:** `feat/183-infra-cloudflare-multiplayer`
- **Criado em:** 2026-12-07
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC07`, `UC08`, `UC12` (`RF18–RF23`, `RNF11`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#183`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Salas Multiplayer 100% na Cloudflare (Prioridade: P1)

Como Moderador ou Participante do Pequeno Grupo nos jogos multiplayer (**Adedonha Bíblica**, **Cidade Dorme** e **Desenho Relâmpago**), quero criar e entrar em salas por código PIN e sincronizar toda a partida em tempo real usando exclusivamente a infraestrutura **Cloudflare** (sem dependência do Supabase), tanto no Android/iOS quanto na Web.

**Por que esta prioridade:** Elimina a dependência dupla (Supabase + Cloudflare), centraliza estado, consistência e push em tempo real na Cloudflare com menor latência e remove `@supabase/supabase-js` e `supabase/migrations/` do aplicativo.

**Como testar independentemente:** Configurar o Worker Cloudflare com Durable Objects (ou testar o motor de sala + `CloudflareMultiplayerRoomService` com mock HTTP/WebSocket), criar salas nas 3 modalidades, conectar múltiplos jogadores por PIN, executar jogadas e verificar sincronização imediata sem qualquer chamada ao Supabase.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o aplicativo está configurado com a URL do Worker Cloudflare (`EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL`), **Quando** o Moderador cria uma sala de Adedonha, Cidade Dorme ou Desenho, **Então** o Worker instancia/roteia o Durable Object exclusivo daquele PIN e retorna a sala criada com `playerId` e `playerToken` de sessão.
2. **Dado** que outro jogador informa o código PIN e apelido, **Quando** solicita entrada na sala, **Então** o Durable Object valida duplicidade/limites e transmite a atualização imediatamente via WebSocket para todos os participantes conectados.
3. **Dado** que a migração está concluída, **Quando** o código-fonte e dependências do app são inspecionados, **Então** não há nenhuma referência a `@supabase/supabase-js`, `SupabaseMultiplayerRoomService` ou `EXPO_PUBLIC_SUPABASE_*`.

---

### História de Usuário 2 — Atomicidade e Sigilo de Papéis no Durable Object (`RNF11`) (Prioridade: P1)

Como jogador de **Cidade Dorme**, **Adedonha Bíblica** ou **Desenho Relâmpago**, quero que operações concorrentes sejam executadas de forma atômica no Durable Object da sala e que informações secretas nunca vazem para outros participantes.

**Por que esta prioridade:** Garante integridade das regras competitivas (apenas 1 vencedor no *"ADEDONHA!"*, voto único em *"Levantar Dúvida"*, avanço noturno único) e sigilo estrito (`RNF11`).

**Como testar independentemente:** Enviar requisições/eventos concorrentes para o motor do Durable Object e verificar projeções retornadas para cada `playerId`/`playerToken` autenticado via HTTP e WebSocket.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** uma sala de **Cidade Dorme** em fase noturna ou de revelação, **Quando** o estado é enviado por HTTP ou WebSocket para um jogador autenticado com `X-Player-Token`, **Então** cada cliente recebe apenas o próprio papel secreto (`role`), mantendo os papéis dos demais ocultos até a eliminação/revelação oficial (`RNF11`).
2. **Dado** uma sala de **Adedonha Bíblica** em preenchimento, **Quando** dois jogadores clicam em *"ADEDONHA!"* simultaneamente ou votam em *"Levantar Dúvida"*, **Então** o Durable Object serializa as mutações de forma transacional, garantindo único vencedor do stop e voto único por jogador na dúvida.
3. **Dado** uma sala de **Desenho Relâmpago** em turno ativo, **Quando** o desenhista envia traços e os demais enviam palpites, **Então** `secretWord` permanece oculta para adivinhadores até o fim do turno, palpites exatos/próximos (*"quase"*) são avaliados no servidor e a saída do desenhista encerra o turno com segurança.

---

### História de Usuário 3 — Fallback Offline e Limpeza Automática de Salas (Prioridade: P2)

Como usuário sem conexão ou desenvolvedor em testes locais, quero que o aplicativo continue funcionando em modo offline com `MemoryMultiplayerRoomService` quando nenhuma URL Cloudflare estiver configurada, e que salas abandonadas no servidor sejam limpas automaticamente.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que `EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL` (e fallback configurado) está vazia, **Quando** o container DI inicializa, **Então** injeta `MemoryMultiplayerRoomService` e `isOnlineMultiplayerEnabled` é `false`.
2. **Dado** uma sala criada no Durable Object sem atividade por `6 horas`, **Quando** o alarme agendado (`alarm()`) dispara, **Então** o Durable Object limpa todo o seu armazenamento (`deleteAll()`).

---

## 2. Casos de Borda & Restrições

- **Erros amigáveis:** falhas HTTP/WebSocket na camada `CloudflareMultiplayerRoomService` devem ser convertidas em `ValidationError`, `ConflictError` ou `DataSourceError` sem jargões técnicos (*"Cloudflare"*, *"Durable Object"*, *"Supabase"*, *"HTTP 500"*).
- **Segurança de sessão:** `create` e `join` emitem `playerToken` via `crypto.randomUUID()`, exigido nas mutações e na assinatura WebSocket do respectivo `playerId`.
- **Compatibilidade Web + Nativo:** WebSocket nativo do runtime (`globalThis.WebSocket`) funciona tanto no React Native (Android/iOS) quanto no navegador (Expo Web).
- **Contrato de domínio preservado:** `IMultiplayerRoomService` em `src/model/services/iMultiplayerRoomService.ts` permanece intacto.
