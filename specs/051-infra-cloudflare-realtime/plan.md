# Plano Técnico — Cloudflare Realtime SFU (`051-infra-cloudflare-realtime`)

## 1. Constitution Check (`.specify/memory/constitution.md`)

- **Artigo I (SDD):** `spec.md`, `plan.md` e `tasks.md` criados antes de qualquer alteração em `src/`.
- **Artigo II (MVVM 7 Camadas):**
  - `src/model/`: `IMultiplayerRoomService` preservado sem dependências externas.
  - `src/infra/`: `CloudflareRealtimeTransport` (ou `cloudflareRealtimeDataChannelClient.ts`) encapsula WebRTC + sinalização com o Worker; `SupabaseMultiplayerRoomService` aceita transporte realtime injetável opcional (ou fallback para canal Supabase).
  - `src/di/container.ts`: lê `EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL` e injeta o transporte Cloudflare quando configurado.
  - `src/usecase/`, `src/viewmodel/`, `src/view/`, `src/app/`: **intocados**.
- **Artigo III (Design System):** Sem impacto visual (nenhuma tela ou componente alterado).
- **Artigo IV (Tipagem e `npm run check`):** Sem `any`, sem imports relativos em `src/`, erros convertidos para `DataSourceError` quando aplicável, testes unitários em `tests/unit/`.

---

## 2. Arquitetura da Solução

```text
[App (Expo Web / Dev Client)]
  ├── WebRTC RTCPeerConnection + DataChannel (negociado via Cloudflare Realtime SFU)
  ├── HTTP Signaling ──▶ [Cloudflare Worker: cloudflare/realtime-signaling/]
  │                        ├── Guarda CLOUDFLARE_REALTIME_APP_ID + API_TOKEN (secret)
  │                        ├── Coordena sessões/canais ativos por roomId
  │                        └── Chama https://rtc.live.cloudflare.com/v1/apps/{appId}/...
  └── Persistência / RPCs ──▶ [Supabase Postgres] (mantido para consistência e estado inicial)
```

### Fluxo de Conexão por Sala (`roomId`)
1. Cliente inicia `RTCPeerConnection` local e cria oferta SDP (`createOffer`).
2. Cliente envia `POST /rooms/:roomId/connect` para o **Worker** com `{ playerId, sdpOffer }`.
3. O **Worker** cria uma sessão na Cloudflare Realtime (`POST /sessions/new`), aloca o DataChannel local (`location: "local"`, `dataChannelName: "room-events"`) e inscreve nos DataChannels remotos dos outros jogadores já na sala (`location: "remote"`).
4. O **Worker** devolve `{ sessionId, sdpAnswer, localChannelId, remoteChannels }` para o cliente.
5. O cliente aplica `setRemoteDescription(sdpAnswer)` e instancia `pc.createDataChannel('room-events', { negotiated: true, id: channelId })`.
6. Quando qualquer jogador realiza uma mutação via RPC no Supabase, envia em seguida `{ type: 'room_updated', roomId, game, updatedAt }` pelo DataChannel — os demais clientes recebem instantaneamente e atualizam o estado.

---

## 3. Mapeamento de Arquivos

| Camada / Pasta | Arquivo | Responsabilidade |
| :--- | :--- | :--- |
| `cloudflare/` | `cloudflare/realtime-signaling/wrangler.toml` | Configuração do Worker (vars `CLOUDFLARE_REALTIME_APP_ID`, secret `CLOUDFLARE_REALTIME_API_TOKEN`) |
| `cloudflare/` | `cloudflare/realtime-signaling/src/index.ts` | Endpoints de sinalização (`/rooms/:roomId/connect`, `/rooms/:roomId/peers`, `/rooms/:roomId/leave`) integrados à API `rtc.live.cloudflare.com/v1` |
| `src/infra/services/` | `cloudflareRealtimeChannelClient.ts` | Cliente WebRTC DataChannel (Web + `react-native-webrtc` dinâmico) com fallback seguro e reconexão |
| `src/infra/services/` | `supabaseMultiplayerRoomService.ts` | Integração opcional do `CloudflareRealtimeChannelClient` nas assinaturas e broadcast de `UC07`, `UC08` e `UC12` |
| `src/di/` | `container.ts` | Leitura de `EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL` e injeção no `SupabaseMultiplayerRoomService` |
| `tests/unit/` | `cloudflareRealtimeChannelClient.test.ts` | Testes unitários de conexão, publicação, assinatura, fallback e erros com mock de `RTCPeerConnection` e `fetch` |
| Raiz Expo | `package.json`, `app.json` | Instalação via `npx expo install react-native-webrtc @config-plugins/react-native-webrtc expo-dev-client` e registro do plugin em `app.json` |
