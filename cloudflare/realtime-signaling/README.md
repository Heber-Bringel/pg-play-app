# PG PLAY — Cloudflare Multiplayer Worker

Worker que hospeda **100% da infraestrutura multiplayer** do PG PLAY na Cloudflare (Adedonha Bíblica, Cidade Dorme e Desenho Relâmpago).

## Salas com Durable Objects + SQLite (`MultiplayerRoomDO`)

- **1 instância isolada por código PIN** (`env.MULTIPLAYER_ROOM.idFromName(pin)`), que serializa as jogadas concorrentes (stop único da Adedonha, voto único na dúvida, avanço noturno único).
- **Hibernatable WebSockets** (`/api/rooms/:gameType/:code/ws`) para sincronização em tempo real no Android, iOS e Web.
- **Sigilo (`RNF11`)**: cada jogador recebe uma projeção própria da sala — papel secreto no Cidade Dorme e `secretWord` no Desenho Relâmpago só para quem pode ver.
- **Identidade apenas pelo `playerToken`** (`X-Player-Token` no HTTP, `?token=` no WebSocket), gerado com `crypto.randomUUID()` ao criar ou entrar na sala:
  - ações exigem token de um jogador presente na sala;
  - jogadas só em nome próprio;
  - ações de moderação só pelo moderador (`src/roomAuth.ts`);
  - sem token, o cliente recebe a visão de convidado (nenhum segredo).
- **Limpeza automática**: `alarm()` apaga a sala após 6 horas sem jogadas. Ao encerrar a sala (inatividade ou saída do último jogador), os sockets recebem `room_closed` e são fechados com código `4404`.

### Rotas

| Método | Rota | Uso |
| :--- | :--- | :--- |
| `POST` | `/api/rooms/:gameType/create` | Cria a sala e devolve `room`, `playerId` e `playerToken` |
| `POST` | `/api/rooms/:gameType/:code/join` | Entra na sala pelo PIN |
| `GET` | `/api/rooms/:gameType/:code` | Estado da sala projetado para o dono do token |
| `GET` | `/api/rooms/:gameType/:code/ws` | Assinatura em tempo real (WebSocket) |
| `POST` | `/api/rooms/:gameType/:code/actions/:action` | Jogadas e ações de moderação |
| `GET` | `/health` | Verificação de saúde |

`gameType`: `adedonha`, `cidade_dorme` ou `desenho`.

## Como rodar localmente

```bash
cd cloudflare/realtime-signaling
npm install
npm run dev
```

## Como publicar na Cloudflare

```bash
cd cloudflare/realtime-signaling
npx wrangler login
npm run deploy
```

Depois de publicar, configure no `.env` do app Expo:

```env
EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL=https://pg-play-realtime-signaling.<seu-subdominio>.workers.dev
```

> A migration `v3` do `wrangler.toml` apaga a antiga sinalização WebRTC (`RoomSignalingRegistry`). Se o Worker publicado ainda tiver o segredo `CLOUDFLARE_REALTIME_API_TOKEN`, ele pode ser removido com `npx wrangler secret delete CLOUDFLARE_REALTIME_API_TOKEN`.
