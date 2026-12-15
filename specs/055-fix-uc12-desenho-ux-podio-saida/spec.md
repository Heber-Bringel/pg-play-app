# Especificação 055 — Corrigir escrita com teclado, cliques múltiplos, saída da sala e melhorar pódio no Desenho Relâmpago (Issue #154)

- **Issue:** #154
- **Caso de Uso:** UC12 — Desenho Relâmpago (Sala Multiplayer)
- **Requisitos:** RF41, RF42, RF43, RF44, RNF11

## 1. Problema e Motivação

Durante os testes de campo do **Desenho Relâmpago (UC12)** em dispositivos móveis (Android e partidas multiplayer com Supabase), foram identificados 5 problemas críticos:

1. **Teclado virtual encobre o campo de palpite:** o formulário de palpite fica ao final do `ScrollView` (com `phaseContainer` em `flex: 1`, `paddingBottom` insuficiente, sem `automaticallyAdjustKeyboardInsets`) e `app.json` não define `android.softwareKeyboardLayoutMode: "resize"`.
2. **Cliques sem resposta imediata:** os botões principais (*Começar Partida!*, *Enviar Palpite*, *Próximo Desenhista*, *Jogar Novamente*) não exibem estado de processamento imediato (`pendingAction`/`disabled`), o campo de palpite não envia via `onSubmitEditing`, o `await broadcastDesenhoUpdate` bloqueia o retorno ao usuário e `handleConfirmExit` espera a rede antes de navegar.
3. **Cliques múltiplos trocam o tema do desenho:** sem trava síncrona na ViewModel, guarda de fase em `DesenhoUseCases` (`startMatch` e `advanceTurn`) e guarda sob `FOR UPDATE` em `public.desenho_start_turn`, cliques rápidos consecutivos sorteiam múltiplas palavras.
4. **Pódio final simples demais:** a tela `finished` usa `GameCard` genérico + tags simples sem degraus `2º — 1º — 3º`, sem destaque `(Você)`, sem métricas dos prêmios e sem estado de espera para convidados.
5. **Saída da partida inconsistente no Supabase:** `leaveDesenhoRoom` apenas deleta de `room_players`, sem transferir `host_id`, encerrar turno se o desenhista sair ou se todos os adivinhadores restantes já tiverem acertado, nem finalizar a partida se restar `< 2` jogadores; sair por gesto/botão Voltar físico também não aciona `leaveRoom`.

## 2. Histórias de Usuário e Cenários (Dado / Quando / Então)

### P1 — Envio de palpite com teclado virtual visível
- **Dado** que o adivinhador está na fase `drawing` e toca no campo `"Qual é o desenho?"`,
- **Quando** o teclado virtual abre em Android/iOS,
- **Então** o dock de palpite (`desenho-guess-dock`) permanece visível acima do teclado e permite enviar tanto pelo botão *Enviar Palpite* quanto pela tecla *Enter/Enviar* (`onSubmitEditing`).

### P1 — Trava de cliques múltiplos e resposta imediata
- **Dado** que o anfitrião toca duas vezes seguidas em *Começar Partida!* ou *Próximo Desenhista*,
- **Quando** a primeira requisição está em andamento,
- **Então** o botão fica desabilitado com rótulo de progresso (*Iniciando...* / *Carregando...*), a trava síncrona na ViewModel bloqueia a segunda chamada no mesmo frame, e `DesenhoUseCases` + `desenho_start_turn` rejeitam transições de fase inválidas com `ConflictError` (`CONFLICT_PHASE`).

### P1 — Saída atômica e retorno imediato
- **Dado** que um jogador sai da partida (via modal de confirmação ou ao desmontar a tela pelo botão Voltar),
- **Quando** a saída é disparada,
- **Então** `handleConfirmExit` navega imediatamente para `'/'` sem bloquear na rede, e `desenho_leave_room` (SQL) / `leaveDesenhoRoom` (Memory) remove o jogador, transfere o host se necessário, encerra o turno se o desenhista sair ou se todos os adivinhadores restantes já tiverem acertado, e finaliza a partida se restarem `< 2` jogadores.

### P2 — Pódio Final em degraus e prêmios detalhados
- **Dado** que a partida chegou à fase `finished`,
- **Quando** a tela de pódio é exibida,
- **Então** `DesenhoPodiumSection` renderiza os degraus `2º — 1º — 3º` com tokens `component.podium.*`, destaque `(Você)`, prêmios com métricas (*Campeão*, *Melhor Artista*, *Olho de Águia*), ranking completo, botão *Jogar Novamente* para o anfitrião e aviso de espera para convidados.
