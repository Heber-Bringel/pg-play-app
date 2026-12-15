# Plano Técnico 055 — Correções UX, Concorrência, Saída e Pódio do Desenho Relâmpago (Issue #154)

## Constitution Check (Artigos I–V)
- **Artigo I (SDD):** Especificação, plano e tarefas em `specs/055-fix-uc12-desenho-ux-podio-saida/`.
- **Artigo II (MVVM 7 Camadas):** Alterações respeitam `model` → `infra` → `usecase` → `viewmodel` → `view`, sem importações proibidas.
- **Artigo III (Design System PG Play Expressive):** Zero cores literais fora de `theme.ts`; `DesenhoPodiumSection` usa `useTheme()` e tokens `component.podium.*`, `component.card.*`, `component.banner.*`, `semantic.*`.
- **Artigo IV (TypeScript & Qualidade):** Sem `any`, `React.FC`, `export default function` ou caminhos relativos em `src/`. Portão `npm run check` obrigatório.
- **Artigo V (Git):** Branch `fix/055-uc12-desenho-ux-podio-saida`, commits convencionais e PR vinculando `Closes #154`.

## Mapeamento por Camada

1. **Domínio (`src/model/`):**
   - `src/model/services/iMultiplayerRoomService.ts`: incluir `expectedPhase?: DesenhoPhase` em `StartDesenhoTurnInput`.
2. **Infraestrutura & SQL (`supabase/migrations/` e `src/infra/`):**
   - `supabase/migrations/013_desenho_guards_and_leave.sql`: atualizar `desenho_start_turn` com `p_expected_phase` + `CONFLICT_PHASE` sob `FOR UPDATE`; criar `desenho_leave_room(p_room_id uuid)` atômica.
   - `src/infra/services/memoryMultiplayerRoomService.ts`: validar `expectedPhase` em `startDesenhoTurn`; em `leaveDesenhoRoom`, encerrar turno também quando todos os adivinhadores restantes já tiverem acertado.
   - `src/infra/services/supabaseMultiplayerRoomService.ts`: passar `p_expected_phase` em `startDesenhoTurn` com `mapDesenhoRpcError`; usar RPC `desenho_leave_room` em `leaveDesenhoRoom`; tornar `broadcastDesenhoUpdate` não bloqueante (`void`) nas ações interativas.
3. **Caso de Uso (`src/usecase/`):**
   - `src/usecase/desenhoUseCases.ts`: validar `room.phase === 'lobby'` em `startMatch` e `room.phase === 'turn_summary'` em `advanceTurn` (lançando `ConflictError`) e enviar `expectedPhase`.
4. **ViewModel (`src/viewmodel/`):**
   - `src/viewmodel/useDesenhoViewModel.ts`: adicionar `DesenhoPendingAction`, `pendingAction` e trava síncrona `pendingActionRef`; limpeza otimista de palpite com rollback em erro de rede; atualização otimista de configurações do lobby com rollback; saída não bloqueante (`router.replace('/')`) + cleanup no unmount com guarda `hasLeftRoomRef`.
5. **View e Configuração (`app.json` e `src/view/`):**
   - `app.json`: `"softwareKeyboardLayoutMode": "resize"` em `expo.android`.
   - `src/view/components/desenhoPodiumSection.tsx`: novo componente usando `component.podium.*`, `ExpressiveTag`, `ExpressiveButton`, `MaterialCommunityIcons`.
   - `src/view/components/desenhoLobbySection.tsx`: prop `isStartingMatch` para feedback imediato no botão *Começar Partida!*.
   - `src/view/desenho.tsx`: `desenho-guess-dock` acima do teclado com `onSubmitEditing`, `automaticallyAdjustKeyboardInsets`, remoção de `flex: 1` em `phaseContainer`, `paddingBottom` adequado e uso de `DesenhoPodiumSection`.
6. **Testes (`tests/`):**
   - `tests/unit/desenhoUseCases.test.ts`, `tests/unit/supabaseMultiplayerRoomService.desenho.test.ts`, `tests/hooks/useDesenhoViewModel.test.ts`, `tests/components/desenhoPodiumSection.test.tsx`, `tests/mocks/desenhoScreen.mock.test.tsx`, `tests/integration/desenho.integration.test.tsx`.
