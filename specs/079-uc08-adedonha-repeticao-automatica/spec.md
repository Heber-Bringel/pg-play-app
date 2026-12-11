# 📋 Especificação de Funcionalidade (`spec.md`): Validação Automática de Palavras Repetidas na Apuração da Adedonha

- **Branch da Feature:** `feat/079-uc08-adedonha-repeticao-automatica`
- **Criado em:** 2026-12-09
- **Status:** Aprovado
- **Caso(s) de Uso / Requisito(s):** `UC08` (`RF23`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#217`

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Julgamento binário do Moderador (Válida / Inválida) (Prioridade: P1)

Como **Moderador** da sala de **Adedonha Bíblica**, quero julgar na fase de apuração (`tally`) apenas se a resposta escrita por cada participante é **Válida** ou **Inválida**, sem precisar clicar manualmente em `Repetida (+5)`, para que a apuração seja mais rápida, justa e livre de erros manuais.

**Por que esta prioridade:** Elimina decisões manuais redundantes do Moderador sobre duplicidade e impede divergências de pontuação quando uma palavra é aprovada ou reprovada.

**Como testar independentemente:** Renderizar `AdedonhaTallySection` como Moderador (`isCurrentPlayerHost = true`) e verificar que cada submissão exibe apenas os controles `Válida` e `Inválida` (sem o chip `Repetida (+5)`), enquanto a tag de status calculado continua mostrando `Única (+10 pts)`, `Repetida (+5 pts)` ou `Inválida (0 pts)`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que a sala está na fase `tally` e sou o Moderador, **Quando** visualizo os cards de respostas da coluna atual, **Então** vejo apenas dois botões de julgamento por submissão (`Válida` e `Inválida`) — não existe botão manual `Repetida (+5)`.
2. **Dado** que uma resposta foi classificada automaticamente como `unique` ou `repeated`, **Quando** visualizo os controles do Moderador, **Então** o chip `Válida` aparece selecionado e a tag do card exibe o status calculado pelo sistema (`Única (+10 pts)` ou `Repetida (+5 pts)`).
3. **Dado** que uma resposta foi marcada como `invalid`, **Quando** visualizo os controles do Moderador, **Então** o chip `Inválida` aparece selecionado e a tag do card exibe `Inválida (0 pts)`.

---

### História de Usuário 2 — Detecção e recálculo automático em cascata de palavras repetidas (Prioridade: P1)

Como **participante da sala de Adedonha Bíblica**, quero que o sistema compare automaticamente todas as respostas válidas da mesma coluna e rodada e recalcule `Única (+10 pts)` vs `Repetida (+5 pts)` em tempo real sempre que o Moderador validar ou invalidar qualquer resposta, para que o placar reflita exatamente a regra do jogo em todos os aparelhos.

**Por que esta prioridade:** Garante consistência entre status exibido e pontuação real nos modos offline (`MemoryMultiplayerRoomService`) e online (`adedonhaEngine` do Worker Cloudflare).

**Como testar independentemente:** Executar `judgeSubmission` no `AdedonhaUseCases` (com `MemoryMultiplayerRoomService`) e diretamente no `adedonhaEngine` com cenários de promoção (`Repetida` → `Única`) e rebaixamento (`Única` → `Repetida`) e verificar `submissions` e `players[].score`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que dois jogadores escreveram a mesma palavra válida com variação de maiúsculas, acentos ou espaços extras (ex.: `"Abraão"` e `"  abraao  "`) na mesma coluna e rodada, **Quando** o sistema classifica ou recalcula a coluna, **Então** ambas ficam com status `repeated` e `5` pontos cada.
2. **Dado** que duas respostas válidas iguais estão com status `repeated` (`+5 pts` cada) e o Moderador marca uma delas como **Inválida**, **Quando** o julgamento é aplicado, **Então** a resposta invalidada passa para `invalid` (`0 pts`) e a resposta válida restante na mesma coluna e rodada é promovida automaticamente para `unique` (`+10 pts`), atualizando o placar dos dois jogadores.
3. **Dado** que uma resposta única está com status `unique` (`+10 pts`) e outra resposta igual na mesma coluna/rodada estava `invalid` (`0 pts`), **Quando** o Moderador marca a resposta antes invalidada como **Válida**, **Então** ambas passam automaticamente para `repeated` (`+5 pts` cada), atualizando o placar de ambos os jogadores.

---

### História de Usuário 3 — Proteção de respostas em branco e casos de borda (Prioridade: P2)

Como **Moderador** e **sistema**, quero impedir que respostas em branco recebam pontos e garantir que o recálculo automático respeite limites de coluna e rodada.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que um jogador deixou a resposta em branco (`""` ou apenas espaços), **Quando** a apuração é exibida ao Moderador, **Então** a resposta permanece `Inválida (0 pts)` e o botão `Válida` fica desabilitado; caso uma chamada tente validar uma resposta em branco, o sistema lança `ValidationError` (ou erro `400 validation` no Worker).
2. **Dado** que 3 jogadores escreveram a mesma resposta válida (todas `repeated +5`), **Quando** o Moderador invalida apenas 1 delas, **Então** as 2 respostas válidas restantes permanecem `repeated (+5 pts)` e só sobem para `unique (+10 pts)` se uma segunda também for invalidada.
3. **Dado** que a mesma palavra foi escrita em colunas diferentes ou em rodadas diferentes, **Quando** uma delas é julgada, **Então** apenas as respostas da mesma `(roundNumber, columnName)` são recalculadas.

---

### Casos de Borda (Edge Cases)

- Submissão vazia/em branco: permanece `invalid (0 pts)` e não pode ser validada.
- Variações ortográficas de caixa, acentuação e espaços múltiplos (`"São  Paulo"` vs `"sao paulo"`): tratadas como iguais via normalização NFD + `trim` + colapso de espaços + `toUpperCase()`.
- Modo offline (`MemoryMultiplayerRoomService`) e modo online (`CloudflareMultiplayerRoomService` + `adedonhaEngine`): comportamento idêntico de validação e recálculo em cascata.
- Atualização otimista na `useAdedonhaViewModel`: a prévia otimista calcula imediatamente o efeito em cascata na coluna sem duplicar regra de negócio na ViewModel (delegando para função pura no `AdedonhaUseCases`).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01`**: O contrato de julgamento (`AdedonhaTallyVerdict`) deve aceitar apenas `'valid' | 'invalid'`, removendo `'repeated'` e o envio manual de `points`.
- **`RF-02`**: A detecção de repetição deve ser 100% automática na mesma `(roundNumber, columnName)` comparando respostas válidas normalizadas (sem acentos, sem diferenciação de maiúsculas/minúsculas e com espaços extras colapsados).
- **`RF-03`**: Toda chamada a `judgeSubmission` (no `MemoryMultiplayerRoomService`, no `adedonhaEngine` do Worker Cloudflare e na prévia otimista do `AdedonhaUseCases`) deve recalcular em cascata todas as submissões válidas daquela coluna/rodada (`1` ocorrência → `unique` / `+10 pts`; `>= 2` ocorrências → `repeated` / `+5 pts`) e recalcular `score` e `uniqueAnswersCount` dos jogadores.
- **`RF-04`**: Respostas em branco não podem ser marcadas como `'valid'` (botão desabilitado na UI e validação explícita no UseCase, `MemoryMultiplayerRoomService` e `adedonhaEngine`).
- **`RF-05`**: A interface (`AdedonhaTallySection`) deve exibir apenas os dois controles `Válida` e `Inválida` usando `ExpressiveChip` e manter a `ExpressiveTag` de status calculado (`Única (+10 pts)`, `Repetida (+5 pts)`, `Inválida (0 pts)`) com tokens de `@/view/theme`.

### Entidades de Domínio Envolvidas (`src/model/entities/multiplayerSession.ts`)
- **`AdedonhaTallyVerdict`**: `'valid' | 'invalid'` (decisão binária do Moderador).
- **`AdedonhaSubmissionStatus`**: `'pending' | 'unique' | 'repeated' | 'invalid'` (resultado calculado pelo sistema).
- **`AdedonhaSubmission`**: mantém `status`, `points`, `answerText`, `columnName`, `roundNumber`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Os chips `Válida` e `Inválida` em `AdedonhaTallySection` utilizam `ExpressiveChip` (`minHeight >= 48 dp`), combinam cor semântica + ícone + texto e expõem `accessibilityLabel` e `accessibilityState` adequados.
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest --passWithNoTests`) executa com **0 violações** e 100% dos testes passando.
