# 📋 Especificação de Funcionalidade (`spec.md`): Sincronização Estrita e Ocultação da Letra Durante o Giro da Roleta na Adedonha

- **Branch da Feature:** `fix/196-adedonha-sincronia-letra-roleta`
- **Criado em:** 2026-12-08
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC08` (`RF21`, `RF22`, `RNF06`, `RNF08`, `RNF09`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`, `docs/jogos/adedonha-biblica.md`, `specs/070-adedonha-roleta-slot/`
- **Issue vinculada:** `#196` (`Heber-Bringel/pg-play-app#196`)

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Estado neutro sincronizado no selo e nos campos até a revelação oficial da letra (Prioridade: P1)

Como **jogador da Adedonha Bíblica** (`UC08`), quero que nem o selo *"LETRA"*, nem os placeholders/textos auxiliares dos campos de resposta, nem erros da rodada anterior exponham a letra sorteada (ou letras residuais) enquanto a Roleta Expressiva ainda estiver girando, para que todos os jogadores da sala descubram a letra sorteada exatamente no mesmo instante e sem contradição visual na tela.

**Por que esta prioridade:** Mesmo após a introdução do rolo estilo caça-níquel na Spec `070` (`AdedonhaLetterReel`), quatro vazamentos permanecem em `develop`: (1) os campos `ExpressiveTextField` visíveis sob o `scrim` transparente do modal já mostram `"Começa com D..."` e `"Digite uma resposta iniciada por D"` enquanto o modal anuncia *"Sorteando a letra..."* e o selo mostra `?`; (2) a transição em 2 etapas na rede (`phase: 'roulette'` → `phase: 'filling'`) faz convidados receberem primeiro `phase: 'roulette'` com `currentLetter: 'D'` sem abrir o modal (exibindo `LETRA D` antes de voltar para `?`); (3) `isRouletteAnimating` iniciado em `false` via `useEffect` pisca a letra no 1º frame de renderização; e (4) nas Rodadas `2+`, `answers` da rodada anterior não são limpas nos convidados durante `lobby`/`roulette`, disparando erros vermelhos prematuros contra a nova letra.

**Como testar independentemente:** Renderizar `AdedonhaFillingSection` e `useAdedonhaViewModel` simulando o Anfitrião e múltiplos Convidados recebendo `phase: 'roulette'` seguido de `phase: 'filling'` nas Rodadas 1 e 2; verificar no frame 0 e durante todo o giro que o selo mostra `'?'`, todos os campos permanecem bloqueados com placeholder neutro *"Sorteando a letra da rodada..."*, respostas anteriores foram limpas e a letra `'D'` só aparece em todos os elementos após o término da revelação.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Moderador iniciou o sorteio e `room` entrou em `phase === 'roulette'` ou `phase === 'filling'` com `currentLetter = 'D'` (e `reduceMotion === false`), **Quando** o primeiro frame da tela é renderizado em qualquer cliente, **Então** o estado de ocultação (`isLetterConcealed`) já nasce `true` sincronamente: o modal da roleta abre, o selo exibe `'?'` (sem piscar `'D'` nem a letra da rodada anterior), os campos ficam `editable={false}` com placeholder neutro *"Sorteando a letra da rodada..."* e texto auxiliar *"Aguarde a roleta revelar a letra"*, e o botão *"ADEDONHA!"* permanece desabilitado.
2. **Dado** que um jogador convidado recebe via WebSocket primeiro o snapshot `phase: 'roulette', currentLetter: 'D'` e instantes depois `phase: 'filling', currentLetter: 'D'` na mesma rodada (`roundKey = '2:D'`), **Quando** a prop `room.phase` muda de `'roulette'` para `'filling'`, **Então** o giro em andamento continua suavemente **sem** piscar `LETRA D` antes do modal e **sem** reiniciar ou duplicar a animação/áudio da roleta.
3. **Dado** que a animação da roleta e celebração concluem (ou imediatamente no frame 0 quando `reduceMotion === true` conforme `RNF09`), **Quando** o modal fecha e a letra pousa no selo, **Então** o selo, o `accessibilityLabel` e todos os placeholders/textos auxiliares passam simultaneamente a exibir a letra oficial `room.currentLetter` (`'D'`) e liberam a digitação.

---

### História de Usuário 2 — Limpeza sincronizada de respostas entre rodadas e sequência determinística em todos os clientes (Prioridade: P1)

Como **jogador convidado indo para a Rodada 2+**, quero que minhas respostas da rodada anterior sejam limpas assim que a sala retornar ao `lobby` ou iniciar novo sorteio, e que a fita da roleta seja 100% determinística para todos os participantes, inclusive quando restar apenas a última letra do alfabeto.

**Por que esta prioridade:** Impede que respostas da Rodada 1 (`"Abraão"`) apareçam preenchidas no começo da Rodada 2 (`Letra D`) com erro vermelho `"A resposta deve começar com a letra D"` enquanto a roleta ainda gira.

**Como testar independentemente:** Preencher respostas na Rodada 1 em `useAdedonhaViewModel` de um convidado, emitir snapshot `phase: 'lobby', currentRound: 2` e depois `phase: 'roulette', currentRound: 2, currentLetter: 'D'`; confirmar que `state.answers` e `state.fieldErrors` ficam vazios `{}` desde a saída da apuração.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o convidado preencheu respostas na Rodada 1, **Quando** o servidor publica `phase === 'lobby'` para a Rodada 2 (ou inicia `phase === 'roulette'` / `'filling'` de uma nova `roundKey`), **Então** `useAdedonhaViewModel` limpa imediatamente `answers` (`{}`) sem exibir contagem antiga (`3/3`) nem `fieldErrors` residuais.
2. **Dado** qualquer conjunto de `usedLetters` na partida (inclusive quando restar apenas 1 letra disponível no alfabeto), **Quando** `buildAdedonhaReelSequence` monta o rolo nos aparelhos da sala, **Então** a sequência é determinística (sem `Math.random()`), preenche as voltas visuais com letras de passagem sem repetir exclusivamente a letra alvo desde o frame 0 e trava exatamente em `room.currentLetter` em todos os clientes.

---

### Casos de Borda (Edge Cases)

- **Preferência *Reduzir movimento* ativa (`RNF09`):** Com `reduceMotion === true`, `isRevealingLetter` é `false` desde o frame 0; o modal não abre e a letra oficial `room.currentLetter` aparece imediatamente no selo e nos campos habilitados.
- **Reconexão / reentrada no meio da rodada:** Se o jogador abrir/montar a tela pela primeira vez já em `phase === 'filling'`, a animação executa no máximo uma vez para aquela `roundKey` (`rodada:letra`), sem repetir em atualizações subsequentes da sala (como progresso de outros jogadores).
- **Fase `'roulette'` ainda sem `currentLetter` (`currentLetter === null`):** `isLetterConcealed` permanece `true`, exibindo `'?'` no selo e campos bloqueados em estado neutro até `currentLetter` chegar.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)
- **`RF-01` (Ocultação Síncrona sem Flash de 1º Frame)**: Substituir o controle assíncrono `useState(false)` + `useEffect` em `AdedonhaFillingSection` por derivação síncrona baseada em `revealedRoundKey !== roundKey`, cobrindo tanto `room.phase === 'roulette'` quanto `room.phase === 'filling'`.
- **`RF-02` (Neutralização Completa do Formulário Durante o Giro)**: Enquanto `isLetterConcealed === true`, ocultar `room.currentLetter` de `placeholder`, `helperText`, `errorText` e `accessibilityLabel`, mantendo os `ExpressiveTextField` com `editable={false}` e o botão *"ADEDONHA!"* desabilitado.
- **`RF-03` (Limpeza Multi-Rodada na ViewModel)**: Em `useAdedonhaViewModel`, limpar `answers` sempre que `updatedRoom.phase === 'lobby'` (independentemente do número da rodada) e ao detectar nova `roundKey` em `phase === 'roulette'` ou `'filling'`.
- **`RF-04` (Fallback Determinístico na Última Letra)**: Garantir em `buildAdedonhaReelSequence` (`adedonhaLetterReel.tsx`) que, mesmo quando restar 1 única letra disponível, o rolo use o alfabeto configurado para compor as voltas visuais de giro de modo 100% determinístico entre clientes, parando em `room.currentLetter`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **`AdedonhaRoom`** (`src/model/entities/multiplayerSession.ts`): `phase` (`'lobby' | 'roulette' | 'filling' | 'stopped' | 'scoring' | 'finished'`), `currentRound`, `currentLetter`, `usedLetters` e `config.excludeHardLetters` (nenhuma alteração estrutural necessária na entidade).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Zero Vazamento Visual ou Assistivo)**: Nenhum componente da tela (`ExpressiveTag`, `ExpressiveTextField` ou `accessibilityLabel`) expõe `room.currentLetter` antes do término da revelação da roleta.
- **`CS-02` (Sincronia Entre Anfitrião e Convidados)**: A transição `roulette` → `filling` exibe exatamente uma única animação fluida em todos os clientes e trava na mesma letra sorteada pelo servidor.
- **`CS-03` (Acessibilidade Vestibular `RNF09`)**: `useReduceMotion` continua suprimindo integralmente o giro e revelando a letra instantaneamente.
- **`CS-04` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs`, `check-design-system.mjs`, `tsc --noEmit` e `jest`) executa com **0 violações**.
