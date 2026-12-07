# PG PLAY — Cloudflare Multiplayer & Realtime Worker

Worker responsável por hospedar **100% da infraestrutura multiplayer** do PG PLAY na Cloudflare (sem Supabase):

1. **Salas Multiplayer com Durable Objects + SQLite (`MultiplayerRoomDO`):**
   - 1 instância isolada por código PIN (`env.MULTIPLAYER_ROOM.getByName(pin)`).
   - **Hibernatable WebSockets** (`/api/rooms/:gameType/:code/ws`) para sincronização em tempo real no Android, iOS e Web.
   - Sigilo de papéis (`RNF11` no Cidade Dorme), proteção de `secretWord` (Desenho Relâmpago) e atomicidade de jogadas (Adedonha Bíblica).
   - Identidade apenas pelo `playerToken` (`X-Player-Token` no HTTP, `?token=` no WebSocket): ações exigem token, jogadas só em nome próprio e ações de moderação só pelo moderador (`src/roomAuth.ts`). Sem token, o cliente recebe a visão de convidado.
   - Limpeza automática por inatividade (`alarm()` após 6 horas); ao encerrar a sala, os sockets recebem `room_closed` e são fechados com código `4404`.
2. **Sinalização WebRTC SFU (`RoomSignalingRegistry`):** mantida para compatibilidade de sessões WebRTC.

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
