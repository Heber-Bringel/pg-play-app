# Tarefas — Cloudflare Realtime SFU (`051-infra-cloudflare-realtime`)

> **Ponto de Parada:** Aguardando aprovação do plano e das tarefas antes de iniciar a implementação.

## Fase 1 — Infraestrutura Cloudflare (Worker de Sinalização)
- [ ] **T1:** Criar estrutura `cloudflare/realtime-signaling/` com `package.json`, `tsconfig.json` e `wrangler.toml` (configurando `CLOUDFLARE_REALTIME_APP_ID = "97b16fc8264435fc47cf27c41b555957"` e documentando o secret `CLOUDFLARE_REALTIME_API_TOKEN`).
- [ ] **T2:** Implementar Worker em `cloudflare/realtime-signaling/src/index.ts` com endpoints CORS para criar sessão SFU (`POST /apps/:appId/sessions/new`), publicar DataChannel local, assinar DataChannels remotos dos pares na mesma sala e remover peer ao sair.

## Fase 2 — Dependências Expo / WebRTC
- [ ] **T3:** Instalar `react-native-webrtc`, `@config-plugins/react-native-webrtc` e `expo-dev-client` com `npx expo install` e registrar `@config-plugins/react-native-webrtc` em `app.json`.

## Fase 3 — Camada `infra` e `di` (MVVM Sofisticado)
- [ ] **T4:** Criar `src/infra/services/cloudflareRealtimeChannelClient.ts` implementando conexão WebRTC (compatível com Web e `react-native-webrtc` via carregamento seguro sem quebrar Expo Go/Jest), troca de sinalização com o Worker, envio/recebimento de eventos JSON no DataChannel e encerramento limpo.
- [ ] **T5:** Integrar `CloudflareRealtimeChannelClient` como transporte realtime opcional em `src/infra/services/supabaseMultiplayerRoomService.ts` (para `subscribeToRoom`, `subscribeToCidadeDormeRoom`, `subscribeToDesenhoRoom` e emissão de eventos após mutações), mantendo fallback para o canal Supabase se indisponível.
- [ ] **T6:** Atualizar `src/di/container.ts` para ler `EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL` e conectar o transporte Cloudflare quando configurado.

## Fase 4 — Testes e Verificação
- [ ] **T7:** Criar testes unitários em `tests/unit/cloudflareRealtimeChannelClient.test.ts` e atualizar `tests/unit/supabaseMultiplayerRoomService.test.ts` cobrindo o fluxo Cloudflare + fallback.
- [ ] **T8:** Executar `npm run check` (`check-arquitetura`, `check-design-system`, `tsc --noEmit`, `jest`) e garantir 0 violações.
