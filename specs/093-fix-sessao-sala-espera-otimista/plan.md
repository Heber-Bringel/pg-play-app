# 🏗️ Plano de Implementação Técnica (`plan.md`): Reconexão de sala, espera amigável e otimismo seguro

- **Branch:** `feat/093-fix-sessao-sala-espera-otimista`
- **Data:** 2026-12-28
- **Especificação de Origem:** `specs/093-fix-sessao-sala-espera-otimista/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A sessão de sala já persiste `playerId`/`playerToken`, mas não é restaurada na UI. O plano reaproveita os contratos existentes (`getLocalPlayerId` + `getRoom` + `subscribeToRoom`): cada ViewModel lê o PIN salvo, valida a sessão e reaplica o snapshot com a sessão real, limpando o PIN quando a sala não existe mais. No Worker, `/join` passa a retomar o jogador quando recebe `X-Player-Token` válido, a persistência de sessão passa a ser aguardada e todas as salas projetam presença (`isConnected`). Na UI, `ServerWaitBanner` ganha cancelamento opcional e a entrada usa mensagens por etapa; por fim, duas mutações de baixo risco ganham otimismo e os rollbacks passam a respeitar snapshots mais novos.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` preenchido com histórias P1–P3, critérios Dado/Quando/Então e vínculo `UC07/UC08/UC12`.
- [x] **Artigo II (MVVM 7 Pastas)**: arquivos alterados residem somente em `model`, `infra`, `usecase`, `viewmodel`, `view` e no Worker em `cloudflare/realtime-signaling/` (fora de `src/`).
- [x] **Artigo II (Rotas Finas e View Burra)**: nenhuma rota em `src/app/` é alterada; ViewModels continuam concentrando estado/ações e as Views apenas renderizam estado/ações via `state`/`actions`.
- [x] **Artigo II (Vocabulário)**: nenhum `Repository`/`Connector`; contratos permanecem `interface` e entidades `type`.
- [x] **Artigo III (Design System)**: botão/cancelar usa `ExpressiveButton`; desconexão usa `ExpressiveTag`; demais estilos só com tokens de `@/view/theme`. Não há protótipo Figma necessário porque a alteração reutiliza componentes e padrões já homologados do DS.
- [x] **Artigo IV (Testabilidade Offline)**: modo `Memory*` mantido; `MemoryMultiplayerRoomService` passa a resolver sala por código e ID para permitir testes de restauração sem rede.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/
│  └─ entities/multiplayerSession.ts                  # isConnected?: boolean em CidadeDormePlayer e DesenhoPlayer
├─ infra/
│  ├─ services/cloudflareMultiplayerRoomService.ts    # await persistSession; X-Player-Token no join; clearSession await
│  └─ services/memoryMultiplayerRoomService.ts        # resolve por código/ID e getLocalPlayerId por código (paridade)
├─ usecase/
│  ├─ iMultiplayerEntryPreferenceUseCases.ts          # clearRoomPin(gameKey)
│  └─ multiplayerEntryPreferenceUseCases.ts           # remove PIN salvo do jogo e persiste preferência
├─ viewmodel/
│  ├─ useAdedonhaViewModel.ts                         # isRestoringSession + auto-restore + clearRoomPin + rollback guard
│  ├─ useCidadeDormeViewModel.ts                      # isRestoringSession + auto-restore + limpeza de PIN
│  ├─ useCidadeDormeLobbyViewModel.ts                 # remoção otimista de jogador
│  ├─ useCidadeDormeRoomSyncViewModel.ts              # rollback seguro de config/snapshot + limpeza de sessão
│  └─ useDesenhoViewModel.ts                          # isRestoringSession + auto-restore + palpite otimista + rollback guard
├─ view/
│  ├─ adedonha.tsx / cidade-dorme.tsx / desenho.tsx   # estado visual de reconexão + onCancelRequest na entrada
│  ├─ components/serverWaitBanner.tsx                 # ação opcional Cancelar no card lento (ExpressiveButton)
│  ├─ components/multiplayerEntrySection.tsx          # aba join automática com PIN salvo + cancelar + mensagem por etapa
│  ├─ components/cidadeDormeLobbySection.tsx          # indicador Desconectado (ExpressiveTag)
│  └─ components/desenhoLobbySection.tsx              # indicador Desconectado (ExpressiveTag)
└─ app/                                               # sem alterações (rotas finas)

cloudflare/realtime-signaling/src/
├─ multiplayerRoomDO.ts                               # /join idempotente por token; presença nas 3 salas; broadcast de reconexão
└─ roomTypes.ts                                       # isConnected opcional nos tipos de jogador do Worker
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Botão “Cancelar” no aviso de lentidão | `ExpressiveButton` (`variant="outlined"`, `icon="close"`) | `component.banner.warning.text`, `space.md`, `semantic.icon.sm` |
| Aviso de espera com etapa | `ServerWaitBanner` (`variant="card"`, `onCancel`) | `banner.warning.bg/text`, `radius.xl`, `semantic.motion.spring.*` |
| Indicação “Desconectado” no lobby | `ExpressiveTag` (`icon="wifi-off"`, `tone="neutral"`) | `component.tag.neutral.*`, `semantic.icon.sm`, `space.xs` |
| Tela de reconexão automática | `FadeThroughView` + `Text` + `ArenaTopBar` | `semantic.color.onSurface`, `semantic.typography.*`, `semantic.space.lg` |

---

## 5. Estratégia de Testes (`tests/`)

- **Use Case (`tests/unit/multiplayerEntryPreference.test.ts`)**: `clearRoomPin` remove apenas o PIN do jogo informado e preserva apelido/outros jogos.
- **Serviço Cloudflare (`tests/unit/cloudflareMultiplayerRoomService.test.ts`)**: `create` grava sessão antes de resolver; `join` reenvia `X-Player-Token` e aceita retomada; `leave` limpa sessão persistida.
- **ViewModels (`tests/hooks/useAdedonhaViewModel.test.ts`, `useCidadeDormeViewModel.test.ts`, `useDesenhoViewModel.test.ts`)**:
  - restauração automática após remontagem com o mesmo serviço/preferência;
  - sala inexistente limpa PIN e volta à entrada;
  - falha de conexão mantém PIN e exibe erro acionável;
  - remoção otimista no Cidade Dorme com rollback seguro;
  - palpite otimista no Desenho com confirmação/rollback;
  - rollback não sobrescreve snapshot mais novo.
- **Componentes/Views (`tests/components/serverWaitBanner.test.tsx`, `multiplayerEntryAndLobby.test.tsx`, mocks de tela)**: botão Cancelar acessível apenas com handler; mensagem por etapa; aba Entrar com PIN automática quando há PIN; textos de reconexão; tag “Desconectado”.
- **Worker**: coberto pelos testes de projeção/segurança existentes (`tests/unit/cloudflareRoomSecurity.test.ts`) e chamadas ao DO via serviço.

---

## 6. Riscos e Mitigações

- **Duplicação de lógica de restauração nas 3 ViewModels**: manter rotina pequena e coberta por testes em cada arquivo, respeitando a regra de nomes de `src/viewmodel/` (`use*ViewModel.ts`).
- **Corrida entre rollback e WebSocket**: rollback usa atualização funcional + guarda de versão (`current.version > snapshotAnterior.version`), preservando snapshot mais novo.
- **Restauração de Desenho Relâmpago**: o cleanup de unmount continua saindo da sala em navegação explícita; o reload real não executa cleanup de React antes de descartar o contexto, e o `/join` com token cobre o caso de reentrada manual.
- **Compatibilidade**: campos `isConnected` são opcionais; motores/demonstrações offline continuam válidos sem preenchê-los.
