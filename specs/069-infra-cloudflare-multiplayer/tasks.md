# ✅ Lista de Tarefas (`tasks.md`): Infraestrutura Multiplayer 100% Cloudflare

- **Input:** `specs/069-infra-cloudflare-multiplayer/spec.md` e `specs/069-infra-cloudflare-multiplayer/plan.md`
- **Issue vinculada:** `#183`
- **Ordem de Execução:** Backend Cloudflare → Infraestrutura (`src/infra/`) → DI & ViewModels (`src/di/`, `src/viewmodel/`) → Limpeza Supabase/Config → Testes → Verificação e PR

---

## Fase 1: Backend Cloudflare (`cloudflare/`)

- [x] **T001** Estruturar Worker Cloudflare com `MultiplayerRoomDO` (SQLite `new_sqlite_classes`, roteamento por `getByName(pin)`, Hibernatable WebSockets e `alarm()` de 6h)
- [x] **T002** Implementar ações e regras atômicas no Durable Object para **Adedonha Bíblica** (`UC08`), **Cidade Dorme** (`UC07` + sigilo `RNF11`) e **Desenho Relâmpago** (`UC12` + `secretWord` protegida e proximidade)
- [x] **T003** Validar typecheck do Worker (`tsc --noEmit` no pacote Cloudflare) e testes unitários do motor de sala

---

## Fase 2: Infraestrutura no App (`src/infra/services/`)

- [x] **T004** Implementar `CloudflareMultiplayerRoomService` (`implements IMultiplayerRoomService`) em `src/infra/services/cloudflareMultiplayerRoomService.ts` com HTTP + WebSocket e conversão de erros para mensagens amigáveis (`ValidationError`, `ConflictError`, `DataSourceError`)

---

## Fase 3: DI e ViewModels (`src/di/` e `src/viewmodel/`)

- [x] **T005** Atualizar `src/di/container.ts` para instanciar `CloudflareMultiplayerRoomService` via `EXPO_PUBLIC_CLOUDFLARE_MULTIPLAYER_URL` e exportar `isOnlineMultiplayerEnabled`
- [x] **T006** Atualizar `useAdedonhaViewModel.ts`, `useCidadeDormeViewModel.ts` e `useDesenhoViewModel.ts` para consumir `isOnlineMultiplayerEnabled`

---

## Fase 4: Remoção do Supabase e Atualização de Configuração/Docs

- [x] **T007** Remover `src/infra/services/supabaseMultiplayerRoomService.ts`, dependência `@supabase/supabase-js` de `package.json`, pasta `supabase/` e referências `EXPO_PUBLIC_SUPABASE_*` de `.env.example` (e docs de infra aplicáveis)

---

## Fase 5: Testes (`tests/`)

- [x] **T008** Criar `tests/unit/cloudflareMultiplayerRoomService.test.ts` e `tests/unit/cloudflareMultiplayerRoomService.desenho.test.ts`
- [x] **T009** Remover `tests/unit/supabaseMultiplayerRoomService*.test.ts` e atualizar `tests/unit/adedonhaUseCases.test.ts`, `tests/unit/friendlyErrorMessages.test.ts` e `tests/integration/desenho.integration.test.tsx`

---

## Fase 6: Verificação Final e Pull Request (`/commit-e-pr`)

- [x] **T010** Executar `npm run check` e confirmar 0 violações de arquitetura, 0 erros de Design System, 0 erros de TypeScript e 100% dos testes Jest passando
- [x] **T011** Realizar commits convencionais separados (Worker, `infra`, `di`/`viewmodel`, remoção Supabase, testes) e abrir PR para `develop` vinculando `Closes #183` e `specs/069-infra-cloudflare-multiplayer/`

---

## Fase 7: Correções da Revisão (segurança `RNF11`, sessão e encerramento de sala)

- [x] **T012** Identificar o jogador no Durable Object **somente** pelo `X-Player-Token` (HTTP) ou `token` (WebSocket), ignorando `viewerPlayerId`; sem token, a projeção é de convidado (nenhum papel, nenhuma `secretWord`) em vez da visão do moderador
- [x] **T013** Criar `cloudflare/realtime-signaling/src/roomAuth.ts` (`authorizeRoomAction`): token obrigatório nas ações, jogadas apenas em nome próprio e ações de moderação restritas ao `hostId`; remover tokens de jogadores que saíram
- [x] **T014** Recriar a tabela SQLite após `deleteAll()` (`ensureSchema`) e, ao encerrar a sala, avisar (`room_closed`) e fechar os WebSockets com código `4404`
- [x] **T015** Persistir a sessão (`playerId` + `playerToken`) por sala no `AsyncStorage` em `CloudflareMultiplayerRoomService`, parar a reconexão quando a sala for encerrada (`room_closed`, `4404` ou `404`) e aceitar URL vazia no `.env` com fallback em `src/di/container.ts`
- [x] **T016** Cobrir com testes: `tests/unit/cloudflareRoomSecurity.test.ts` e novos cenários em `tests/unit/cloudflareMultiplayerRoomService.test.ts`

---

## Fase 8: Limpeza para Refletir a Arquitetura Atual

- [x] **T017** Ignorar no `.gitignore` keystores (`*.jks`, `*.keystore`), `credentials*.json`, `credentials/` e pacotes `*.aab`/`*.apk`
- [x] **T018** Remover o cliente WebRTC sem uso (`cloudflareRealtimeChannelClient.ts`, `iRealtimeChannelService.ts` e teste) e o parâmetro `fallbackTransport` de `CloudflareMultiplayerRoomService`
- [x] **T019** Remover do Worker as rotas de sinalização WebRTC e o `RoomSignalingRegistry` (migration `v3` com `deleted_classes`) e regenerar o `package-lock.json` sem `@supabase/supabase-js`
- [x] **T020** Renomear e reescrever `docs/harness/05-infraestrutura-e-multiplayer.md` e atualizar README, harness, milestones, estratégia de testes e script de setup (specs antigas mantidas como registro histórico)
- [x] **T021** Atualizar a Política de Privacidade (v1.3) e os Termos de Uso (v1.2) do site para a Cloudflare, sem login e com exclusão automática das salas

---

## Fase 9: Integração com o `develop` (modularização multiplayer — spec 063-refactor)

- [x] **T022** Renumerar esta spec de `063` para `066` (o `develop` já usa `063-refactor-modularizar-multiplayer`) e depois para `069` (`066` passou a ser `066-ds-animacoes-spring-shape-morphing`)
- [x] **T023** Mesclar o `develop`: manter os contratos por jogo (`IAdedonhaRoomService`, `ICidadeDormeRoomService`, `IDesenhoRoomService`, compostos em `IMultiplayerRoomService`), atendidos pelo `CloudflareMultiplayerRoomService`; remover os serviços Supabase modulares (`supabaseAdedonha/CidadeDorme/DesenhoRoomService`, `supabaseMultiplayerSessionService`), o contrato `IMultiplayerSessionService` e os testes deles; trocar `isSupabaseMultiplayerEnabled` por `isOnlineMultiplayerEnabled` no `useCidadeDormeViewModel` modularizado
