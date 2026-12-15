# Padrões

Este documento descreve os fluxos completos de interação do **PG PLAY**, conectando os componentes de [04-componentes/](04-componentes/) e definindo o comportamento para os estados **Carregando**, **Erro**, **Vazio** e **Sucesso**.

---

## Padrão 1: Configuração de Equipes e Início de Partida (Formulário)

- **Objetivo do usuário:** cadastrar rapidamente os nomes das equipes do Pequeno Grupo (ex.: *"Tribo de Judá"*, *"Leões da Fé"*) e iniciar a primeira rodada de minigames.
- **Componentes usados:** [Campo de Texto](04-componentes/campo-de-texto.md), [Botão](04-componentes/botao.md) (variantes `Tonal`, `Delineado` e `Primário Jumbo`), [Card de Minigame](04-componentes/card-de-jogo.md).
- **Passos:**
  1. O líder do PG acessa a aba **Equipes** na barra de navegação inferior.
  2. Digita o nome da equipe no [Campo de Texto](04-componentes/campo-de-texto.md) (`input.min-height` = `56 dp`, limite de `20` caracteres) e toca no [Botão](04-componentes/botao.md) `Tonal` (*"Adicionar Equipe"*).
  3. O sistema valida se o nome possui pelo menos `2` letras e se não é duplicado, adicionando a equipe à lista numerada.
  4. Quando há pelo menos `2` equipes cadastradas, o botão `Primário Jumbo` (*"Começar Rodada!"*, `64 dp` de altura) fica habilitado na base da tela.
- **Estados que precisam de tela:**

| Situação | O que o usuário vê | Componentes e tokens |
| --- | --- | --- |
| Carregando | Indicador circular em `color.action` dentro do botão `Primário Jumbo` enquanto sorteia o banco de palavras local (`< 150 ms`) | [Botão](04-componentes/botao.md) com `button.bg-disabled` e `motion.duration.short` |
| Erro | Campo de texto com fundo `input.bg-error` (`color.error-container`), borda `input.border-error` (`color.error`), ícone `alert-circle` e texto *"Digite um nome com pelo menos 2 letras para a equipe"* | [Campo de Texto](04-componentes/campo-de-texto.md) no estado `Erro` |
| Vazio | Card tracejado em `color.outline` com ícone `account-group-outline`, mensagem *"Nenhuma equipe cadastrada ainda"* e botão `Primário Jumbo` desabilitado | [Card de Minigame](04-componentes/card-de-jogo.md), [Botão](04-componentes/botao.md) no estado `Desabilitado` (`button.bg-disabled`) |
| Sucesso | Nova equipe entra na lista com animação de mola `motion.spring.spatial`, o campo é limpo e o botão *"Começar Rodada!"* fica ativo em `button.bg` | [Campo de Texto](04-componentes/campo-de-texto.md) + [Botão](04-componentes/botao.md) `Primário Jumbo` |

- **Faça:** venha com 2 equipes sugeridas por padrão no primeiro uso para que o grupo possa começar a jogar com 1 toque se estiver com pressa.
- **Evite:** exigir cadastro de e-mail, senha ou login individual de cada participante do PG antes de liberar a partida.

---

## Padrão 2: Rodada de Minigame sob Contagem Regressiva (Mímica, Quiz e Forca)

- **Objetivo do usuário:** jogar uma rodada cronometrada, adivinhando palavras ou respondendo perguntas antes que o tempo acabe para somar pontos para sua equipe.
- **Componentes usados:** [Cronômetro Expressivo](04-componentes/cronometro-expressivo.md), [Card de Minigame](04-componentes/card-de-jogo.md), [Botão](04-componentes/botao.md), [Alternativa de Quiz](04-componentes/alternativa-quiz.md), [Teclado da Forca](04-componentes/teclado-forca.md).
- **Passos:**
  1. Ao entrar na arena do jogo escolhido, o topo exibe a equipe da vez e o [Cronômetro Expressivo](04-componentes/cronometro-expressivo.md) em estado normal (`timer.bg.normal` = `color.highlight`, pílula `9999 dp`).
  2. Na **Mímica**, o representante vê a palavra secreta em `font.display` (`30 dp`) no [Card de Minigame](04-componentes/card-de-jogo.md), pode escondê-la com o botão `Tonal` (*"Esconder do Grupo"*) e faz os gestos.
  3. Quando faltam `10 segundos`, o [Cronômetro Expressivo](04-componentes/cronometro-expressivo.md) entra no estado `Crítico`: muda para `timer.bg.critical` (`color.error`), transforma o raio para `16 dp`, troca o ícone para `alert` e pulsa com `motion.spring.spatial`.
  4. O jogador toca em *"Acertaram! (+20 pts)"* (`Sucesso Jumbo`), em uma [Alternativa de Quiz](04-componentes/alternativa-quiz.md) ou em uma tecla do [Teclado da Forca](04-componentes/teclado-forca.md), recebendo confirmação imediata por cor, forma e ícone.
- **Estados que precisam de tela:**

| Situação | O que o usuário vê | Componentes e tokens |
| --- | --- | --- |
| Carregando | Transição elástica (`300 ms`, `motion.spring.spatial`) do card de uma palavra/pergunta para a próxima sem sair da tela | [Card de Minigame](04-componentes/card-de-jogo.md), `motion.duration.medium` |
| Erro (Palpite Errado / Tempo Esgotado) | No Quiz: alternativa escolhida fica em `color.error` com ícone `close-circle` e raio `8 dp`. Na Forca: tecla recebe fundo `key.miss.bg` e texto riscado. No fim do tempo: cronômetro exibe `"00:00"` em `color.error` | [Alternativa de Quiz](04-componentes/alternativa-quiz.md), [Teclado da Forca](04-componentes/teclado-forca.md), [Cronômetro Expressivo](04-componentes/cronometro-expressivo.md) |
| Vazio (Banco de Palavras Concluído) | Quando todas as palavras do pacote atual já foram sorteadas, exibe card com ícone `party-popper` e botão `Primário Jumbo` *"Ir para o Placar Final"* | [Card de Minigame](04-componentes/card-de-jogo.md), [Botão](04-componentes/botao.md) |
| Sucesso (Acerto na Rodada) | Botão ou alternativa assume `color.success` com ícone `check-circle`, soma os pontos ao placar da equipe e avança para o próximo desafio | [Botão](04-componentes/botao.md) `Sucesso Jumbo`, [Alternativa de Quiz](04-componentes/alternativa-quiz.md) `Correta` |

- **Faça:** mantenha os botões de decisão da rodada (`Sucesso Jumbo` e `Secundário`) fixos na parte inferior da tela, ao alcance imediato do polegar, com altura mínima de `48 dp` a `64 dp`.
- **Evite:** colocar o botão *"Sair"* próximo aos botões de pontuar; posicione *"Sair"* sempre no canto superior esquerdo com variante `Delineado`.

---

## Padrão 3: Filtro por Modalidade e Seleção de Minigames no Hub

- **Objetivo do usuário:** encontrar rapidamente a dinâmica desejada para o momento do encontro filtrando pela modalidade disponível (*"Todos"*, *"1 Celular"* ou *"Multi-Celular"*).
- **Componentes usados:** [Chip](04-componentes/chip.md) (`ExpressiveChip`), [Card de Minigame](04-componentes/card-de-jogo.md) (`GameCard`), [Botão](04-componentes/botao.md) (`Tonal` e `Primário`), [Barra de Navegação](04-componentes/barra-de-navegacao.md) (`ShortNavigationBar`).
- **Passos:**
  1. Na tela de jogos (**Hub de Jogos** — `src/view/index.tsx`), o topo exibe o cabeçalho global (`AppHeader`), o título *"Jogos do Encontro"* (`font.title`) e a linha de chips de modalidade (*"Todos"*, *"1 Celular"* e *"Multi-Celular"*).
  2. Ao tocar em qualquer [Chip](04-componentes/chip.md), o chip ativo assume o estado selecionado (ícone `check-circle`, fundo `chip.bg.selected` e borda `chip.border.selected`) e a lista de [Card de Minigame](04-componentes/card-de-jogo.md) é filtrada instantaneamente.
  3. Ao tocar em um card disponível, o componente executa *shape morphing* (`28 dp` para `16 dp`) e navega para a arena correspondente.
- **Estados que precisam de tela:**

| Situação | O que o usuário vê | Componentes e tokens |
| --- | --- | --- |
| Carregando | Área central dentro de `FadeThroughView` (`accessibilityRole="progressbar"`, texto *"Carregando Jogos do PG..."* exibido apenas se a leitura ultrapassar `300 ms`), mantendo a `ShortNavigationBar` montada | `FadeThroughView`, `ShortNavigationBar`, `font.subtitle` |
| Erro | Card de erro com ícone `alert-circle`, `ExpressiveTag` `tone="error"`, `accessibilityLiveRegion="assertive"` e [Botão](04-componentes/botao.md) `Primário` *"Tentar Novamente"* (ícone `refresh`) | [Card de Minigame](04-componentes/card-de-jogo.md), [Botão](04-componentes/botao.md) `Primário` |
| Vazio | Container com borda tracejada em `card.border` (`color.outline`), fundo `card.bg`, ícone `magnify-close`, título *"Nenhum minigame encontrado"*, descrição *"Nenhum jogo disponível para esta modalidade."* e [Botão](04-componentes/botao.md) `Tonal` *"Limpar filtros"* (ícone `filter-remove`) | [Botão](04-componentes/botao.md) `Tonal`, `card.border`, `card.bg`, `color.on-surface-muted` |
| Sucesso | Exibe a lista de [Card de Minigame](04-componentes/card-de-jogo.md) correspondentes com emblema geométrico expressivo e `ExpressiveTag` de modalidade/jogadores | [Card de Minigame](04-componentes/card-de-jogo.md), [Chip](04-componentes/chip.md) |

- **Faça:** inclua sempre o chip *"Todos"* como padrão inicial e o botão *"Limpar filtros"* no estado vazio para restaurar o catálogo completo com um único toque.
- **Evite:** exigir digitação em teclado virtual para escolher entre um catálogo enxuto de dinâmicas de PG ou desmontar a barra de navegação inferior durante o carregamento.

---

## Padrão 4: Inscrição e Lobby em Sala Multiplayer (Adedonha, Cidade Dorme e Desenho Relâmpago)

- **Objetivo do usuário:** criar uma nova sala multiplayer como Moderador ou ingressar rapidamente via código PIN curto informando apenas o apelido (`RNF03`), visualizar quem já entrou na roda e configurar/consultar as regras antes de iniciar a partida.
- **Componentes usados:** [Botão](04-componentes/botao.md) (`Delineado`, `Primário Jumbo` e `Ícone`), [Tag](04-componentes/tag.md), [Card de Minigame](04-componentes/card-de-jogo.md), [Campo de Texto](04-componentes/campo-de-texto.md), [Chip](04-componentes/chip.md) (`role="tab"`, `flexGrow`), [Modal de Confirmação](04-componentes/modal-confirmacao.md).
- **Passos:**
  1. **Etapa de Inscrição Pré-Sala (`!room` — `MultiplayerEntrySection`):**
     - O topo exibe o botão `Delineado` *"Voltar"* (`arrow-left`) à esquerda e uma `ExpressiveTag` (`tone="action"`) à direita indicando *"Online"* (`cloud-check-outline`) ou *"Prática Local"* (`lan`).
     - Abaixo do [Card de Minigame](04-componentes/card-de-jogo.md) de apresentação, um único card *"Identificação na Sala"* (`card.padding`, `elevation.card`) concentra o campo *"Seu Apelido"* (`account-outline`, `maxLength={20}`) e duas abas com `ExpressiveChip` (`role="tab"`, `flexGrow`): *"Criar Sala"* (`plus-box-outline`) e *"Entrar com PIN"* (`login`).
     - Na aba *"Criar Sala"*, exibe apenas um botão `Primário Jumbo` (*"Criar Sala (Moderador)"*, `crown-outline`); na aba *"Entrar com PIN"*, exibe o campo *"Código PIN da Sala"* (`pound`, `maxLength={6}`) seguido de um único botão `Primário Jumbo` (*"Entrar na Sala"*, `account-arrow-right`).
     - Quando o modo local está ativo (`!isRealtimeEnabled`) e o minigame oferece sala de demonstração, exibe rodapé discreto com botão `Delineado` (*"Jogar Partida de Exemplo"*, `play-circle-outline`).
  2. **Etapa de Sala de Espera (`room.phase === 'lobby'`):**
     - O topo exibe o botão `Delineado` *"Sair"* (acionando `ConfirmModal` com redação padrão para convidados: título *"Deseja sair da sala?"*, descrição *"A partida continua para os demais jogadores da sala."*, botões *"Continuar Jogando"* e *"Confirmar Saída"*) e uma `ExpressiveTag` (`tone="action"`) com o código `PIN` da sala e a fase/rodada.
     - O cabeçalho da Sala de Espera exibe também a `ExpressiveTag` amigável de modo (*"Online"* com `cloud-check-outline` ou *"Prática Local"* com `lan`, `tone="action"`).
     - A seção *"Participantes na Sala"* / *"Jogadores na Roda"* identifica o Moderador nos 3 jogos com o mesmo indicador `ExpressiveTag` (`icon="crown"`, `label="Moderador"`, `tone="action"`), demais jogadores de forma consistente e o aparelho local com sufixo `" (Você)"`, seguido do botão `Primário Jumbo` do Moderador ou do `waitingCard` informativo (`banner.info.bg` + `clock-outline`) para convidados — sempre nomeando o moderador atual (`"<Apelido> (Moderador)"`).
     - Em **Regras da Partida** (`tune-variant` / `cog-outline`), os parâmetros e pacotes/colunas são editáveis pelo Moderador e somente leitura (`disabled`) para convidados, precedidos por banner informativo (`information-outline`) identificando o moderador atual.
  3. **Transferência Automática de Moderação (`#203`):**
     - Quando o Moderador atual toca em `"Sair"`, o [Modal de Confirmação](04-componentes/modal-confirmacao.md) (`ConfirmModal`) informa explicitamente o nome do primeiro participante restante que assumirá a moderação (*"Ao sair, a moderação da sala será transferida automaticamente para <Apelido>."*) — ou que a sala será encerrada caso esteja sozinho. Essa regra vale tanto para o anfitrião original quanto para qualquer moderador promovido.
     - Ao ocorrer a troca de `hostId` na mesma sala, todos os dispositivos restantes exibem um [Banner de Feedback](04-componentes/banner-de-feedback.md) (`FeedbackBanner` com `tone="info"`, `icon="crown"`, `title="Moderação transferida"`, `accessibilityLiveRegion="polite"` e botão de dispensar) informando quem saiu e quem assumiu (para o novo moderador: *"<Anterior> saiu da sala e você assumiu a moderação."*; para os convidados: *"<Anterior> saiu da sala e <Novo> assumiu a moderação."*).
     - As mensagens de espera dos convidados passam imediatamente a exibir o apelido do novo moderador (`"<Novo> (Moderador)"`).
- **Estados que precisam de tela:**

| Situação | O que o usuário vê | Componentes e tokens |
| --- | --- | --- |
| Carregando (Inscrição) | Formulário permanece montado preservando apelido e PIN; após `300 ms` o botão `Primário Jumbo` exibe `ExpressiveLoadingIndicator` + *"Conectando..."* / *"Entrando..."* (`disabled`, `busy`); após `4 s` exibe `ServerWaitBanner` tonal sem borda (`radius.xl`, `banner.warning.*`) com *"Conexão lenta..."* e `ExpressiveLinearProgress` logo abaixo do botão (nas arenas, pílula `variant="compact"` *"Enviando sua jogada..."*) | [Botão](04-componentes/botao.md) `Primário Jumbo`, `ExpressiveLoadingIndicator`, `ExpressiveLinearProgress`, `ServerWaitBanner` |
| Erro (Validação / Rede) | `ServerWaitBanner` tonal sem borda (`radius.xl`, `banner.error.*`) com ícone `alert-circle`, título *"Não deu certo"*, mensagem amigável e `accessibilityLiveRegion="assertive"` posicionado logo abaixo do botão da ação (o jogador tenta de novo no próprio botão) | `component.banner.error.*`, `radius.xl`, `ServerWaitBanner` |
| Espera (Convidado no Lobby) | Card informativo em `banner.info.bg` com ícone `clock-outline` na Aba 1 e parâmetros desabilitados com aviso `information-outline` na Aba 2 | `component.banner.info.*`, [Chip](04-componentes/chip.md) `disabled` |
| Sucesso (Pronto para Iniciar) | Lista de participantes atualizada em tempo real e botão `Primário Jumbo` habilitado ao atingir o mínimo de jogadores da modalidade | [Tag](04-componentes/tag.md), [Botão](04-componentes/botao.md) `Primário Jumbo` |

- **Faça:** mantenha no máximo um botão `Primário Jumbo` visível por aba na inscrição e no lobby, alternando entre *"Criar Sala"* e *"Entrar com PIN"* via chips com `role="tab"`.
- **Evite:** dividir apelido e PIN em cards separados simultâneos, desmontar o formulário de inscrição durante `loading` ou empilhar dezenas de chips de configuração acima do botão de iniciar partida sem abas.

---

## Padrão 5: Cabeçalho Padrão de Arena e Telas Secundárias (`ArenaTopBar` / `TopBar` Centralizada)

- **Objetivo do usuário:** sair com segurança de qualquer arena ou pré-sala e identificar imediatamente a tela, equipe ativa, rodada ou fase atual (ex.: *"Cidade Dorme"*, *"Lobby"*, *"Parâmetros"*, *"Noite 1 · Assassino"*) com o título alinhado no eixo central, sem sobreposição com botões à esquerda (`← Voltar` / `← Sair` / `← Hub`) ou chips/tags à direita (`5 vivos`).
- **Componentes usados:** [Cabeçalho de Arena (`ArenaTopBar`)](04-componentes/cabecalho-de-arena.md), [Botão](04-componentes/botao.md) (`Delineado`, `default` ou `size="compact"` à esquerda e variante `Ícone` opcional à direita), [Chip](04-componentes/chip.md) (`size="compact"`), [Tag](04-componentes/tag.md), [Cronômetro Expressivo](04-componentes/cronometro-expressivo.md), [Modal de Confirmação](04-componentes/modal-confirmacao.md).
- **Anatomia e comportamento único (3 slots):**
  - **Posição:** primeiro elemento dentro do fluxo rolável (`ScrollView`) em todas as arenas roláveis; ancorado no topo do container apenas em palcos sem rolagem (como `Quem Sou Eu?` em turno ativo/paisagem).
  - **Rótulo de saída (`exitLabel`):** `"Voltar"` na pré-sala sem partida ativa (`MultiplayerEntrySection`) ou em subtelas de parâmetros; `"Hub"` ao concluir partidas multiplayer; `"Sair"` dentro de arenas e salas ativas (acionando `ConfirmModal` quando há partida em andamento).
  - `leftSlot` (`flexShrink: 0`): contém o botão `← Sair`, `← Voltar` ou `← Hub` (`size="default"` ou `size="compact"` com altura visual `40 dp` + `hitSlop` de `4 dp`, mantendo `48 dp` de toque).
  - `centerSlot` (`flex: 1`, `flexShrink: 1`, `minWidth: 0`, `overflow: 'hidden'`, `alignItems: 'center'`, `gap: space.xs`, sem `position: 'absolute'`): contém título (`font.subtitle` ou `font.tag` quando `exitSize="compact"`, `numberOfLines={1}`, `ellipsizeMode="tail"`), subtítulo opcional (`font.caption`) e `centerAccessory` opcional (ex.: indicadores compactos *dots*). Quando há conteúdo central sem `rightSlot`, renderiza um espaçador simétrico não-acessível (`width: space['2xl']`, `flexShrink: 0`) à direita.
  - `rightSlot`: `flexShrink: 0` quando há conteúdo central (preservando botões/chips compactos) e `flexShrink: 1, minWidth: 0` quando não há conteúdo central (evitando overflow horizontal de tags longas).
- **Faça:** use `ArenaTopBar` em todas as arenas e pré-salas multiplayer, com `exitSize="compact"` nas barras densas (`Cidade Dorme`) e `allowFontScaling` + `maxFontSizeMultiplier={typography.maxScale}`.
- **Evite:** posicionar o título central com `position: 'absolute'`, usar `flex: 1` nas laterais quando os rótulos centrais variam, ou permitir quebra em 2 linhas dentro de tags/chips/botões da barra superior.

---

## Padrão 6: Ranking e Pódio (Placar, Adedonha e Desenho Relâmpago)

- **Objetivo do usuário:** ler a classificação de relance, do mesmo jeito em todas as telas.
- **Componentes usados:** [Linha de Ranking](04-componentes/linha-de-ranking.md) (`RankingTeamRow`, `RankShapeBadge`, `RankProgressBar`) no Placar, na Forca, no Complete a Frase e no Desenho; `RankShapeBadge` + `RankProgressBar` nas linhas da Adedonha; `RankShapeBadge` nos pódios da tela inicial e do Desenho; [Tag](04-componentes/tag.md) (`tone="highlight"`) na pontuação do 1º da Adedonha.
- **Regra do 1º lugar (`v1.7.0`, Issue `#248`):**
  - Toda linha de ranking mostra a posição em número (`1º`, `2º`, `3º`…) dentro de uma forma da *Shape Library* do M3 Expressive: Sunny dourado (1º), Cookie `action` (2º), Clover `secondary` (3º) e círculo neutro (4º em diante). Nenhuma posição troca o número por ícone.
  - O 1º lugar também tem fundo `card.bgHighlight`, borda `card.borderLeader` e cantos `radius.xl`. O número garante que o destaque não dependa só da cor (WCAG 1.4.1).
  - Cada linha mostra a distância até o 1º numa barra de `8 dp` (`RankProgressBar`), e os pontos ficam em destaque à direita (`font.title`).
  - Movimento: as formas entram com escala e giro curtos em `spring.spatial`, de cima para baixo, e as barras crescem com `spring.effects`. Com "Reduzir movimento", tudo aparece parado.
  - Sem etiqueta "Líder" e sem linha "Líder: [equipe]" ou "Campeão: [nome]" que repita o 1º da lista. As linhas do ranking têm a mesma altura.
  - O leitor de tela anuncia posição, nome e pontos (ex.: *"1º lugar, líder: Equipe A, 120 pontos"*).
- **Faça:** manter a comemoração nos banners de vitória (etiqueta *"Campeão Geral"* com coroa na Adedonha, frase *"Campeão Geral: …"* no cabeçalho do pódio do Desenho) e os prêmios que o pódio não mostra (*Melhor Artista*, *Olho de Águia*, *Mão Mais Rápida* no texto da linha).
- **Evite:** coroa, mão ou pessoa no lugar da posição. A coroa fica reservada ao **Moderador** (Padrão 4).
