# PG PLAY — Cloudflare Realtime SFU Signaling Worker

Worker responsável por intermediar a criação de sessões WebRTC e DataChannels na **Cloudflare Realtime SFU** (`https://rtc.live.cloudflare.com/v1`), mantendo o `CLOUDFLARE_REALTIME_API_TOKEN` seguro no servidor.

## Como rodar localmente

```bash
cd cloudflare/realtime-signaling
npm install
# Crie um arquivo .dev.vars com:
# CLOUDFLARE_REALTIME_API_TOKEN=seu_token_aqui
npm run dev
```

## Como publicar na Cloudflare

```bash
npx wrangler login
npx wrangler secret put CLOUDFLARE_REALTIME_API_TOKEN
npm run deploy
```

Depois de publicar, configure no `.env` do app Expo:

```env
EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL=https://pg-play-realtime-signaling.<seu-subdominio>.workers.dev
```
