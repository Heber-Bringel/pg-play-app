# Especificação — Migração do Realtime Multiplayer para Cloudflare Realtime SFU

- **Spec:** `051-infra-cloudflare-realtime`
- **Issue:** `#146`
- **Branch:** `feat/051-infra-cloudflare-realtime`
- **Casos de Uso:** `UC07` (Cidade Dorme), `UC08` (Adedonha Bíblica), `UC12` (Desenho Relâmpago)
- **Camadas afetadas:** `infra`, `di`, `tests` (além de `cloudflare/` Worker de sinalização e `app.json`)

---

## 1. Problema e Motivação

O transporte atual de tempo real baseado em `Supabase Realtime` (`.channel(...)` em `src/infra/services/supabaseMultiplayerRoomService.ts`) apresenta latência elevada durante partidas multiplayer presenciais e remotas (`UC07`, `UC08`, `UC12`), atrasando a propagação de mudanças de fase, traços de desenho e palpites.

A equipe optou por migrar o barramento de sincronização em tempo real para o **Cloudflare Realtime SFU (WebRTC DataChannels)** (`https://rtc.live.cloudflare.com/v1`), mantendo:
1. A persistência transacional e RPCs existentes no Supabase (arquitetura híbrida segura).
2. O contrato de domínio `IMultiplayerRoomService` intacto (`src/model/services/iMultiplayerRoomService.ts`).
3. O funcionamento offline/testes via `MemoryMultiplayerRoomService`.

---

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### US01 — Sincronização de baixa latência via Cloudflare Realtime SFU
**Como** jogador em uma sala multiplayer (`UC07`, `UC08` ou `UC12`),  
**quero** que as atualizações de estado, turnos e traços de desenho cheguem pelos DataChannels da Cloudflare Realtime SFU,  
**para** jogar sem atrasos perceptíveis entre os aparelhos.

- **Cenário 1 (Broadcast de atualização de sala):**
  - **Dado** que dois ou mais jogadores estão conectados à mesma sala (`roomId`) e `EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL` está configurada,
  - **Quando** um jogador executa uma ação (ex.: enviar traço no Desenho, votar no Cidade Dorme, acionar STOP na Adedonha),
  - **Então** o app persiste a mutação via RPC e publica o evento no DataChannel da Cloudflare Realtime SFU, notificando os demais inscritos em baixa latência.

- **Cenário 2 (Segurança do API Token):**
  - **Dado** que variáveis `EXPO_PUBLIC_*` são públicas no bundle do app,
  - **Quando** o app cria uma sessão WebRTC ou registra DataChannels na Cloudflare Realtime SFU,
  - **Então** todas as chamadas autenticadas à Connection API (`rtc.live.cloudflare.com/v1`) passam por um **Cloudflare Worker de sinalização**, que mantém o `CLOUDFLARE_REALTIME_API_TOKEN` exclusivamente em segredo de servidor.

- **Cenário 3 (Fallback transparente):**
  - **Dado** que o ambiente não possui suporte nativo a WebRTC (ex.: Expo Go sem dev client) ou a variável `EXPO_PUBLIC_CLOUDFLARE_SIGNALING_URL` não está definida,
  - **Quando** o jogador entra em uma sala multiplayer,
  - **Então** o serviço utiliza automaticamente o transporte de fallback existente sem quebrar a partida nem vazar erros para a UI.

---

## 3. Requisitos Não-Funcionais e Restrições

- **RNF-01 (MVVM Sofisticado):** Nenhuma alteração em `src/usecase/`, `src/viewmodel/` ou `src/view/`. Toda a lógica de WebRTC/Cloudflare fica isolada em `src/infra/` e configurada em `src/di/container.ts`.
- **RNF-02 (Segurança):** O `API Token` da Cloudflare nunca pode ser salvo em código-fonte ou variáveis `EXPO_PUBLIC_*`.
- **RNF-03 (Expo / Nativo):** A inclusão de `react-native-webrtc` deve usar `npx expo install` e `@config-plugins/react-native-webrtc` em `app.json`, sem edição manual de `ios/` ou `android/`.
- **RNF-04 (Qualidade):** `npm run check` (`check-arquitetura`, `check-design-system`, `tsc --noEmit`, `jest`) deve passar com 0 violações.
