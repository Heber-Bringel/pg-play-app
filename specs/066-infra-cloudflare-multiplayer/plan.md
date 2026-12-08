# 🏗️ Plano de Implementação Técnica (`plan.md`): Infraestrutura Multiplayer 100% Cloudflare

- **Branch:** `feat/183-infra-cloudflare-multiplayer`
- **Data:** 2026-12-07
- **Especificação de Origem:** `specs/066-infra-cloudflare-multiplayer/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

Substituir integralmente a infraestrutura Supabase multiplayer por um backend **Cloudflare Workers + Durable Objects (SQLite)** com **Hibernatable WebSockets**, roteando cada sala deterministicamente por `PIN` (`getByName(pin)`), com projeção sanitizada por `playerId`/`playerToken` (`RNF11`) e limpeza automática por `alarm()` após 6h de inatividade. No app Expo, criar `CloudflareMultiplayerRoomService` implementando `IMultiplayerRoomService`, atualizar `src/di/container.ts` e as ViewModels para `isOnlineMultiplayerEnabled`, e remover `@supabase/supabase-js`, `SupabaseMultiplayerRoomService` e `supabase/`.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: Especificação `spec.md` completa com cenários *Dado/Quando/Então* para `UC07`, `UC08`, `UC12` e `RNF11`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todo o código de app permanece nas 7 pastas canônicas de `src/` (backend Cloudflare isolado em `cloudflare/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: Nenhuma tela em `src/view/` ou rota em `src/app/` é alterada ou acoplada à infraestrutura.
- [x] **Artigo II (Vocabulário)**: Nomenclatura estrita com `*Service` (`CloudflareMultiplayerRoomService`, `IMultiplayerRoomService`).
- [x] **Artigo III (Design System)**: Não altera componentes visuais nem tokens.
- [x] **Artigo IV (Testabilidade Offline)**: `MemoryMultiplayerRoomService` preservado para execução offline e testes; `CloudflareMultiplayerRoomService` testado com mocks de `fetch` e `WebSocket`.

---

## 3. Arquitetura Cloudflare & Mapeamento de Arquivos

### Backend Cloudflare (`cloudflare/multiplayer-worker/` ou evolução de `cloudflare/realtime-signaling/`)
- **1 Durable Object por sala/PIN** (`MultiplayerRoomDO` com `new_sqlite_classes` em `wrangler.toml`):
  - Armazena estado transacional da sala (`room_json`, `tokens_json`, `updated_at`) em SQLite storage do DO.
  - **Hibernatable WebSockets** (`this.ctx.acceptWebSocket(server, [playerId])`): quando o estado muda, envia para cada socket conectado a projeção sanitizada do respectivo `playerId` (`RNF11` no Cidade Dorme e `secretWord` oculta para adivinhadores no Desenho).
  - **Segurança por sessão:** `create` e `join` geram `playerToken` via `crypto.randomUUID()`, validado via `X-Player-Token` (HTTP) ou query string `token` (WebSocket).
  - **TTL automático:** `setAlarm(Date.now() + 6 * 60 * 60 * 1000)` em toda escrita; `alarm()` executa `deleteAll()`.

### Camadas MVVM do App (`src/`)
```text
src/
├─ model/
│  └─ services/iMultiplayerRoomService.ts        # INALTERADO (contrato preservado 100%)
├─ infra/
│  └─ services/
│     ├─ cloudflareMultiplayerRoomService.ts     # NOVO: implements IMultiplayerRoomService (HTTP + WebSocket + erros amigáveis)
│     ├─ memoryMultiplayerRoomService.ts         # MANTIDO: offline e testes
│     └─ [REMOVER] supabaseMultiplayerRoomService.ts
├─ di/
│  └─ container.ts                               # Troca Supabase por CloudflareMultiplayerRoomService; exporta isOnlineMultiplayerEnabled
└─ viewmodel/
   ├─ useAdedonhaViewModel.ts                    # Atualiza isSupabaseMultiplayerEnabled -> isOnlineMultiplayerEnabled
   ├─ useCidadeDormeViewModel.ts                 # Atualiza isSupabaseMultiplayerEnabled -> isOnlineMultiplayerEnabled
   └─ useDesenhoViewModel.ts                     # Atualiza isSupabaseMultiplayerEnabled -> isOnlineMultiplayerEnabled
```

### Configuração, Remoções e Testes
- Remover `@supabase/supabase-js` de `package.json` e pasta `supabase/`.
- Atualizar `.env.example` para `EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL=`.
- Criar testes em `tests/unit/cloudflareMultiplayerRoomService.test.ts` e `tests/unit/cloudflareMultiplayerRoomService.desenho.test.ts` (e testes do motor de sala do Worker).
- Remover `tests/unit/supabaseMultiplayerRoomService*.test.ts` e atualizar `tests/unit/adedonhaUseCases.test.ts`, `tests/unit/friendlyErrorMessages.test.ts` e `tests/integration/desenho.integration.test.tsx`.

---

## 4. Inventário do Design System (`PG Play Expressive`)

Não aplicável — esta entrega atua nas camadas `infra`, `di`, `viewmodel` (apenas flag de habilitação online) e backend `cloudflare/`, sem alterações visuais.

---

## 5. Estratégia de Testes (`tests/`)

- **Motor de sala Cloudflare:** testar criação, entrada por PIN, sigilo `RNF11` (Cidade Dorme), atomicidade do stop/dúvida (Adedonha) e desenho/palpites (Desenho).
- **Cliente `CloudflareMultiplayerRoomService`:** testar todos os métodos de `IMultiplayerRoomService`, assinatura WebSocket com fallback/reconexão e conversão de erros técnicos para mensagens amigáveis.
- **Integração e regressão:** rodar `npm run check` (`check-arquitetura`, `check-design-system`, `tsc --noEmit`, `jest`) com 0 violações.
