# 📋 Especificação de Funcionalidade (`spec.md`): uc08-adedonha-ux-performance

- **Branch da Feature:** `feat/049-uc08-adedonha-ux-performance`
- **Criado em:** 2026-12-03
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC08` (`RF21`–`RF23`, `RNF02`–`RNF10`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#141`
- **Protótipo no Figma:** `09 · Adedonha Bíblica · Redesign UX & Performance` (`node-id=99-2`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Fluxo limpo de Entrada, Lobby com PIN Hero e Parâmetros dedicados (Prioridade: P1)

O Moderador e os participantes do PG entram na Adedonha Bíblica, visualizam o código PIN destacado com cópia em 1 toque, gerenciam participantes na roda e configuram regras/colunas em uma seção dedicada sem poluir o Lobby.

**Por que esta prioridade:** Reduz o ruído visual no Lobby, impede quebra do chip `"Entrar com PIN"` e protege o botão `← Voltar` / `← Sair` em `390 px`.

**Como testar independentemente:** Criar ou abrir uma sala no modo offline ou Supabase, alternar entre Lobby e Parâmetros pela engrenagem no `TopBar`, copiar o PIN, remover um convidado e girar a Roleta Expressiva.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador está na entrada da Adedonha em viewport `390 px`, **Quando** visualiza o `TopBar` e os chips de entrada, **Então** `← Voltar` é exibido sem corte e `"Entrar com PIN"` cabe sem quebrar o layout.
2. **Dado** que o Moderador está no Lobby, **Quando** toca na engrenagem do `TopBar`, **Então** acessa a tela dedicada de Parâmetros & Colunas e retorna ao Lobby pelo botão `"Voltar ao Lobby"`.
3. **Dado** que há um convidado no Lobby, **Quando** o Moderador toca em remover participante, **Então** a remoção reflete imediatamente (`0 ms` otimista) e persiste no serviço.

---

### História de Usuário 2 — Preenchimento sincronizado, Apuração sem N+1 e Fim de Jogo no padrão PG Play Expressive (Prioridade: P1)

Durante a partida, os jogadores preenchem as colunas com cronômetro ancorado no `phaseEndsAt` do servidor, acionam `ADEDONHA!` em 1 única transação, apuram respostas com vereditos imediatos (`0 ms`) sem loop N+1 e visualizam o resumo e fim de jogo sem reciclar `GameCard` por jogador.

**Por que esta prioridade:** Elimina travamentos de `3–6 s` causados por 40+ `UPDATE`s sequenciais em `startTallyPhase` e garante leitura clara na apuração e pódio final.

**Como testar independentemente:** Rodar uma rodada completa até `finished` e acionar `"Jogar Novamente (Revanche)"`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a rodada entra em `filling`, **Quando** o cliente recebe `room.phaseEndsAt`, **Então** o cronômetro calcula o tempo restante a partir do servidor sem reiniciar a cada atualização de estado.
2. **Dado** que a rodada encerra para apuração, **Quando** `startTallyPhase` executa, **Então** as submissões pré-classificadas e os pontos dos jogadores são gravados em lote via RPC única (`adedonha_start_tally`) sem loop N+1.
3. **Dado** que o Moderador julga uma submissão ou um jogador levanta dúvida, **Quando** toca na ação, **Então** a UI atualiza otimisticamente em `0 ms` com `pendingAction` protegendo contra duplo clique e rollback automático em `DomainError`.
4. **Dado** que a partida chega em `finished`, **Quando** o Moderador toca em `"Jogar Novamente (Revanche)"`, **Então** a sala retorna ao Lobby mantendo os jogadores e zerando placar e submissões.

---

### Casos de Borda (Edge Cases)

- Se a RPC da Migration `010` ainda não existir no banco ou em mocks parciais, `SupabaseMultiplayerRoomService` detecta erro de função ausente (`42883` / `PGRST202`) e faz fallback seguro com `Promise.all` (sem loop sequencial).
- Em caso de falha de rede durante atualização otimista (`handleUpdateConfig`, `handleAddColumn`, `handleRemoveColumn`, `handleRemovePlayer`, `handleRaiseDoubt`, `handleJudgeSubmission`), a ViewModel restaura o snapshot anterior e exibe `error`.
- No modo offline (`MemoryMultiplayerRoomService`), `removeAdedonhaPlayer` e `restartAdedonhaMatch` mantêm paridade completa com o Supabase.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Remover jogador convidado no Lobby (`removePlayer` / `removeAdedonhaPlayer`) mantendo o anfitrião protegido.
- **`RF-02`**: Reiniciar partida concluída mantendo a sala e jogadores (`restartMatch` / `restartAdedonhaMatch`).
- **`RF-03`**: Executar snapshot único (`adedonha_get_snapshot`), envio+stop (`adedonha_submit_and_stop`), início da apuração em lote (`adedonha_start_tally`) e julgamento+recálculo (`adedonha_judge_submission`) via Migration `010`, com broadcast `{ version, phase }` e `adedonhaRoomCache` no Realtime.
- **`RF-04`**: Renderizar `TopBar` centralizada (Padrão 5), Hero PIN, Parâmetros dedicados, Apuração compacta e Fim de Jogo no padrão da Tela `12` do Cidade Dorme usando 100% de `@/view/theme`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`AdedonhaRoom`, `AdedonhaPlayer`, `AdedonhaConfig`, `AdedonhaSubmission`, `AdedonhaAwards`**: tipos puros existentes em `src/model/entities/multiplayerSession.ts`.
- **`IMultiplayerRoomService`**: contrato estendido em `src/model/services/iMultiplayerRoomService.ts` com `removeAdedonhaPlayer` e `restartAdedonhaMatch`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Alvos tocáveis `>= 48 dp` (`64 dp` para Jumbo), proteção contra corte em `← Voltar` / `← Sair` e chip `"Entrar com PIN"` em `390 px`, e combinação cor + forma + ícone (`WCAG 1.4.1`).
- **`CS-02` (Performance Realtime)**: Zero loop N+1 na apuração, `pendingAction` + UI otimista (`0 ms`) na ViewModel, e `broadcast` + *version-gating* + cache no service.
- **`CS-03` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc` + `jest`) executando com **0 violações**.
