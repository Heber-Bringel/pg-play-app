# Especificação da Funcionalidade: Melhorias de IHC, Dinâmica e Responsividade no Jogo da Forca (Proposta v2)

- **Feature ID:** `037-uc05-forca-melhorias-ihc`
- **Issue vinculada:** `#111` (`[DS/IHC] Jogo da Forca: melhorias de informação, dinâmica da partida e responsividade`)
- **Caso de Uso / Requisitos:** `UC05` (Arena do Jogo da Forca — Modo 1 Celular / Passa-Celular), `RNF04` (leitura à distância), `RNF06` (feedback visual acessível), `RNF07` (alvos ≥ 48 dp / Jumbo 64 dp), `RNF08` (WCAG 1.4.1 / contraste AA).
- **Referência Visual:** Figma `pg-play-app` → Página `06 · Issue #111 · Jogo da Forca (Melhorias)` → Frame `Issue #111 · Proposta v2 · PG Play Expressive (M3 Expressive)` (`61:1957`).

---

## 1. Contexto e Objetivo

Evoluir a experiência da Arena do Jogo da Forca (`src/view/forca.tsx`, `src/viewmodel/useForcaViewModel.ts` e `src/view/components/hangmanFigure.tsx`) seguindo 100% os componentes oficiais do **PG Play Expressive v1.3.0** (`ExpressiveButton`, `ExpressiveChip`, `ExpressiveTag`, `HangmanFigure`, `LetterKey`, `ConfirmModal` e `TurnCountdownOverlay`), eliminando poluição de tags, separando a configuração inicial da tela de passa-celular, introduzindo troca justa de palavra com confirmação (1 troca por equipe) e tornando o resultado da rodada imediatamente escaneável com placar parcial.

---

## 2. Histórias de Usuário e Critérios de Aceite

### HU1 (P1) — Separação entre Configuração da Partida (`setup`) e Passa-Celular (`pass-turn`)
**Como** anfitrião do PG, **quero** configurar pacotes de conteúdo e parâmetros uma única vez antes do 1º turno e ter uma tela limpa de Passa-Celular entre os turnos, **para** evitar excesso de informação e tags repetidas na tela de handoff.

- **Dado** que o usuário entra na Arena da Forca com pelo menos 2 equipes cadastradas,
  **Quando** a sessão termina de carregar,
  **Então** a tela inicia na fase `'setup'` exibindo:
  - TopBar limpa sem pills: `ExpressiveButton` `Sair` (`outlined`) + título `Jogo da Forca` e subtítulo `Configurar partida`;
  - Card `Pacotes de Conteúdo` (`radius.xl`, borda `border.thin`) com `ExpressiveChip` (48 dp, ícone `check` nos selecionados);
  - Card `Parâmetros da Partida` (`Tentativas por palavra`: `5`, `6`, `8` e `Palavras por equipe`: `1..5` em `ExpressiveChip`);
  - Botão `primaryJumbo` `Começar Partida`.
- **Dado** que o anfitrião toca em `Começar Partida`,
  **Quando** a fase muda para `'pass-turn'`,
  **Então** a tela exibe TopBar limpa (`Sair` + `Jogo da Forca`), um card centralizado de handoff com emblema da inicial da equipe, `ExpressiveTag` (`Passa-Celular · Rodada X de Y`, tone `action`), `"Passe o celular para"` + nome da equipe em destaque, instrução curta e o botão `primaryJumbo` `Estou Pronto!`.

### HU2 (P1) — Arena `playing` Limpa, Sem Duplicidade de Sinais e Responsiva
**Como** equipe jogando a rodada, **quero** ver claramente a categoria da palavra, a dica, o progresso da rodada, o boneco `HangmanFigure` e o teclado `LetterKey` completo sem rolagem excessiva, **para** focar na adivinhação mesmo em palavras longas ou compostas.

- **Dado** que a equipe iniciou a rodada (`phase === 'playing'`),
  **Então** a TopBar exibe apenas: `Sair` (`outlined`), bloco de título (`Nome da Equipe` + subtítulo `Rodada X de Y`) e `ExpressiveButton` `icon` (`48 dp`, ícone `refresh`) para trocar palavra — sem pills no topo.
- **Dado** que o card da arena está visível,
  **Então** ele exibe apenas **1 `ExpressiveTag`** (a categoria `currentPuzzle.category`, tone `secondary`), a dica centralizada, o `HangmanFigure` oficial com legenda unificada (`X/Y erros · Z restantes` no estado normal e `X/Y erros · Última tentativa!` / `Últimas 2 tentativas!` no estado crítico) e os slots da palavra secreta.
- **Dado** que a palavra é longa ou composta (ex.: `SANTA CATARINA`, >= 10 caracteres ou múltiplas palavras),
  **Então** os slots respeitam quebra por palavra inteira (`wordGroups`) e usam tamanho compacto adaptativo para evitar corte horizontal e manter o teclado `LetterKey` (6 colunas, `48×48 dp`) acessível sem rolagem excessiva.

### HU3 (P1) — Troca Justa de Palavra com `ConfirmModal` (1 troca por equipe)
**Como** grupo em dinâmica presencial, **quero** substituir o botão "Reiniciar Palavra" sem confirmação por uma ação controlada de "Trocar Palavra" (limite de 1 vez por equipe na partida), **para** manter o jogo justo sem impedir o grupo de pular uma palavra problemática.

- **Dado** que a equipe ainda tem troca disponível (`remainingSwapsForCurrentTeam > 0`) e há outra palavra no baralho (`remainingPuzzlesCount > 1`),
  **Quando** toca no botão ícone `↻` na TopBar,
  **Então** abre o `ConfirmModal` oficial (`icon="refresh"`, título `"Trocar a palavra desta rodada?"`, descrição informando o descarte da palavra e o limite de 1 troca por equipe, botão cancelar `"Continuar Jogando"` tonal e confirmar `"Trocar Palavra (1 restante)"` secondary).
- **Dado** que a equipe confirma a troca,
  **Então** a palavra atual é descartada do baralho, a próxima palavra é carregada com letras e tentativas zeradas, e a equipe passa a ter `0` trocas restantes (desabilitando o botão ícone `↻` nas rodadas seguintes dessa equipe).
- **Dado** que a equipe já usou sua troca ou não restam palavras extras no baralho,
  **Então** o botão `↻` aparece desabilitado (`disabled={true}`).

### HU4 (P2) — Desfecho (`word-result`) Escaneável com Placar Parcial e Próxima Equipe
**Como** participante do PG, **quero** ver imediatamente se acertamos ou erramos, a palavra revelada em destaque, os pontos ganhos, o placar parcial com o líder e quem joga em seguida, **para** manter o ritmo e a empolgação do grupo.

- **Dado** que a rodada terminou com **Vitória** (`wordWon === true`),
  **Então** o card hero exibe `ExpressiveTag` (`Palavra Descoberta!`, `icon="check"`, `tone="success"`), a palavra em `font.display`, `+X pts` em `font.title` (`color.action`) e legenda `30 base + B de bônus · R tentativas restantes · Categoria`.
- **Dado** que a rodada terminou com **Derrota** (`wordLost === true`),
  **Então** o card hero exibe `ExpressiveTag` (`Tentativas Esgotadas`, `icon="close"`, `tone="error"`), o `HangmanFigure` completo (`0` tentativas restantes), `"A palavra secreta era:"`, a palavra em `font.display` e legenda `Sem pontos nesta rodada · Categoria`.
- **Em ambos os casos**, abaixo do card hero é exibido o card `Placar Parcial` ordenado por pontuação decrescente, destacando a equipe líder (quando pontuação > 0) com `card.borderLeader` + `highlightContainer` + `ExpressiveTag` `Líder` (`tone="highlight"`), e o botão `primaryJumbo` já nomeando o próximo passo (`"Passar para <Próxima Equipe>"` ou `"Ver Placar Final"` quando for o último turno).

---

## 3. Casos de Borda

1. **Menos de 2 equipes cadastradas:** mantém o fluxo atual de aviso e atalho para `Cadastrar Equipes`.
2. **Tentativa de desmarcar o último pacote de conteúdo na fase `'setup'`:** exibe o `warningBanner` com a mensagem de `DomainError`.
3. **Baralho com apenas 1 palavra restante:** botão `↻` fica desabilitado para impedir troca para vazio.
4. **Empate no Placar Parcial ou todas equipes com 0 pts:** não exibe tag `Líder` quando a maior pontuação é `0`; em caso de empate > 0, destaca todas empatadas na liderança ou a primeira colocada (destacar todas com `score === maxScore && maxScore > 0`).
5. **Última palavra da última equipe:** CTA no `word-result` exibe `"Ver Placar Final"` (ou avança para `'finished'`), mantendo consistência com `handleNextWord`.
6. **Acessibilidade e Temas Claro/Escuro:** zero cores literais fora de `theme.ts`, `allowFontScaling` + `maxFontSizeMultiplier`, rótulos `accessibilityLabel` e `accessibilityLiveRegion` preservados.
