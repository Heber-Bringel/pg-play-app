# 📋 Especificação de Funcionalidade (`spec.md`): uc08-adedonha-duvida-animacoes

- **Branch da Feature:** `feat/052-uc08-adedonha-duvida-animacoes`
- **Criado em:** 2026-12-03
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC08` (`RF21`, `RF22`, `RF23`, `RNF06`, `RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/jogos/adedonha-biblica.md`
- **Issue vinculada:** `#149`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Voto único em "Levantar Dúvida" apenas nas respostas dos outros (Prioridade: P1)

Como **Jogador da sala de Adedonha**, durante a fase de apuração (`tally`), desejo poder clicar em **"Levantar Dúvida"** no máximo **1 vez** por resposta de **outros jogadores** (nunca na minha própria resposta), vendo claramente que minha dúvida já foi registrada, para evitar cliques repetidos e contagem inflada.

**Por que esta prioridade:** Corrige um bug direto de regra de negócio e integridade da apuração onde o mesmo jogador podia clicar várias vezes e inflar `doubtCount`.

**Como testar independentemente:** Iniciar partida com 2+ jogadores, avançar até `tally`, verificar que na própria resposta o botão não permite dúvida e na resposta de outro jogador permite apenas 1 clique (desabilitando em seguida como `"Dúvida registrada"`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o jogador está na tela de apuração (`tally`) vendo uma resposta de outro participante, **Quando** toca em `"Levantar Dúvida"` pela primeira vez, **Então** `doubtCount` incrementa em `+1`, o ID do jogador entra em `doubtPlayerIds` e o botão passa a exibir `"Dúvida registrada"` no estado desabilitado (`disabled`).
2. **Dado** que o jogador já levantou dúvida em uma submissão, **Quando** tenta acionar `raiseDoubt` novamente (por clique rápido ou via UseCase/serviço), **Então** o `UseCase` rejeita com `ValidationError` (e na UI o botão já está desabilitado), sem alterar `doubtCount`.
3. **Dado** que a submissão pertence ao próprio jogador atual (`sub.playerId === currentPlayerId`), **Quando** a lista de apuração é renderizada ou o serviço é chamado diretamente, **Então** o botão de dúvida não é acionável para a própria resposta (ou fica oculto/informativo) e `raiseDoubt` lança `ValidationError` se chamado pelo autor.

---

### História de Usuário 2 — Animações expressivas para escolha da letra e acionamento de "ADEDONHA!" (Prioridade: P1)

Como **Participante da Adedonha**, desejo ver uma **animação da Roleta Expressiva** revelando a letra sorteada ou escolhida e uma **animação de impacto/alerta** quando alguém clica em **"ADEDONHA!"** para parar a rodada (tanto para quem clicou quanto para quem está preenchendo), respeitando a preferência `"Reduzir movimento"` (`RNF09`), para tornar o jogo mais vivo e legível.

**Por que esta prioridade:** Cumpre a experiência presencial de "Parou! Adedonha!" e o sorteio da Roleta Expressiva previstos no `UC08` e no `PG Play Expressive`.

**Como testar independentemente:** Girar a roleta (aleatória ou manual) e observar a animação/revelação da letra; preencher colunas, clicar em `"ADEDONHA!"` e observar o destaque animado na transição para `stop_countdown` em ambos os aparelhos (com e sem `reduceMotion`).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador está no Lobby, **Quando** abre a escolha manual de letras, **Então** todas as letras disponíveis (`availableLetters`, filtradas conforme `excludeHardLetters`) são exibidas na grade (e não apenas 9 fixas), marcando letras já sorteadas como indisponíveis.
2. **Dado** que a sala recebe uma nova letra de rodada (`filling` com nova `currentRound:currentLetter`) e `reduceMotion` está desativado, **Quando** a tela abre a rodada, **Então** exibe uma animação curta (~`1,5 s`) de Roleta Expressiva percorrendo letras até travar na letra sorteada com física de mola (`semantic.motion.spring.spatial`), mantendo os campos acessíveis em seguida.
3. **Dado** que um jogador clica em `"ADEDONHA! (Parar Rodada)"` e a sala entra em `stop_countdown`, **Quando** o jogador que clicou e os demais jogadores recebem a mudança de fase, **Então** todos visualizam uma animação de impacto/pulso no alerta `"ADEDONHA! - PAREM!"` indicando quem pediu parada durante os 5 segundos finais (ou troca instantânea sem movimento quando `reduceMotion` estiver ativo).

---

### História de Usuário 3 — Fluxo claro de botão ao terminar a votação da respectiva letra (Prioridade: P1)

Como **Moderador e Jogador da sala**, ao concluir a votação da última coluna de uma letra na apuração (`tally`), desejo que o botão principal indique exatamente o próximo destino (resumo da rodada no meio da partida ou Placar Final na última rodada) e que o meio da partida (`round_summary`) **não** exiba um botão enganoso de `"Ir para o Placar Final"`.

**Por que esta prioridade:** Corrige a confusão apontada pelo usuário no fluxo entre colunas, resumo intermediário da rodada e encerramento da partida.

**Como testar independentemente:** Avançar todas as colunas de uma letra em rodada intermediária (`currentRound < totalRounds`) e na última rodada (`currentRound === totalRounds`), verificando o rótulo do botão na última coluna de `tally` e as ações disponíveis em `round_summary` e `finished`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador está na apuração (`tally`) em uma coluna anterior à última (`currentStep < totalColumns`), **Quando** visualiza o botão principal, **Então** o texto permanece `"Confirmar e Próxima Coluna"`.
2. **Dado** que o Moderador está na **última coluna** (`currentStep === totalColumns`) de uma rodada intermediária (`currentRound < totalRounds`), **Quando** visualiza o botão principal, **Então** o texto é `"Concluir Apuração da Rodada"` e ao confirmar vai para `round_summary`.
3. **Dado** que a sala está no meio da partida (`round_summary`), **Quando** os jogadores visualizam a Classificação Parcial, **Então** **não** é exibido o botão `"Ir para o Placar Final"` (o Moderador vê apenas `"Girar Próxima Letra"` e os convidados aguardam a próxima letra).
4. **Dado** que o Moderador está na **última coluna** da **última rodada** (`currentRound >= totalRounds`), **Quando** visualiza o botão principal da apuração, **Então** o texto é `"Confirmar e Ir para o Placar Final"`, levando diretamente para a tela `finished` (Classificação Final da Adedonha).

---

### Casos de Borda (Edge Cases)

- Se `reduceMotion` do sistema estiver ativado (`useReduceMotion`), nenhuma animação contínua ou salto elástico executa — apenas a letra sorteada e o banner de `ADEDONHA!` são exibidos diretamente (`RNF09`).
- Se `AdedonhaSubmission.doubtPlayerIds` vier ausente de um snapshot antigo ou mock parcial, assume-se `[]` sem quebrar a renderização.
- Na execução offline (`MemoryMultiplayerRoomService`) e no `SupabaseMultiplayerRoomService`, as regras de voto único e bloqueio de auto-dúvida funcionam de forma idêntica, com fallback seguro caso a RPC antiga de banco ainda receba 2 parâmetros.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: Registrar `doubtPlayerIds?: string[]` em `AdedonhaSubmission` e bloquear no `AdedonhaUseCases`, `MemoryMultiplayerRoomService`, `SupabaseMultiplayerRoomService` e SQL (`Migration 012`) mais de 1 dúvida por jogador na mesma submissão ou dúvida do autor na própria resposta, lançando `ValidationError`.
- **`RF-02`**: Exibir na escolha manual todas as `availableLetters` do alfabeto e renderizar animação expressiva de Roleta ao iniciar nova letra + animação de impacto no alerta de `ADEDONHA!` (`stop_countdown`) usando tokens `semantic.motion` e `useReduceMotion`.
- **`RF-03`**: Adequar o CTA da última coluna em `AdedonhaTallySection` (`"Concluir Apuração da Rodada"` vs `"Confirmar e Ir para o Placar Final"`) e remover `"Ir para o Placar Final"` da fase intermediária `round_summary` em `AdedonhaSummarySection`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`AdedonhaSubmission`** (`src/model/entities/multiplayerSession.ts`): adicionar `doubtPlayerIds?: string[]`.
- **`IMultiplayerRoomService`** (`src/model/services/iMultiplayerRoomService.ts`): atualizar `raiseDoubt(roomId: string, submissionId: string, playerId: string): Promise<AdedonhaRoom>`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Botões mantêm alvo `>= 48 dp` (`64 dp` Jumbo), leitores de tela recebem anúncio claro de `"Dúvida registrada"` (`accessibilityState.disabled`), animações respeitam `useReduceMotion` (`RNF09`), e 100% dos estilos usam tokens de `@/view/theme`.
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações**.
