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

## Padrão 3: Busca e Seleção de Minigames no Hub (Busca com Filtro)

- **Objetivo do usuário:** encontrar rapidamente a dinâmica desejada para o momento do encontro (ex.: buscar por *"Mímica"* ou *"Forca"*).
- **Componentes usados:** [Campo de Texto](04-componentes/campo-de-texto.md) (variante `Busca`), [Card de Minigame](04-componentes/card-de-jogo.md), [Botão](04-componentes/botao.md) (`Tonal`).
- **Passos:**
  1. Na tela inicial (**Hub de Jogos**), o usuário visualiza o banner da equipe líder no topo e a lista de cards de minigames.
  2. Ao digitar no [Campo de Texto](04-componentes/campo-de-texto.md) de busca, a lista de [Card de Minigame](04-componentes/card-de-jogo.md) é filtrada em tempo real a cada letra digitada.
  3. Ao tocar em qualquer card, o card executa *shape morphing* (`28 dp` para `16 dp`) e abre a arena do jogo correspondente.
- **Estados que precisam de tela:**

| Situação | O que o usuário vê | Componentes e tokens |
| --- | --- | --- |
| Carregando | Filtro instantâneo em memória local (`0 ms`); não exibe *spinner* bloqueante | [Campo de Texto](04-componentes/campo-de-texto.md) |
| Erro | Não há estado de erro destrutivo na busca; caracteres especiais são ignorados silenciosamente | [Campo de Texto](04-componentes/campo-de-texto.md) |
| Vazio | Container com borda tracejada em `color.outline`, ícone `magnify-close`, título *"Nenhum minigame encontrado"* e botão `Tonal` *"Limpar busca"* | [Botão](04-componentes/botao.md) `Tonal`, `color.on-surface-muted` |
| Sucesso | Exibe os [Card de Minigame](04-componentes/card-de-jogo.md) correspondentes com emblema geométrico expressivo e tag de jogadores | [Card de Minigame](04-componentes/card-de-jogo.md) |

- **Faça:** inclua sempre um botão *"Limpar busca"* visível no estado vazio para restaurar a lista completa com um único toque.
- **Evite:** exigir que o usuário pressione *"Enter"* no teclado para filtrar uma lista curta de minigames.

---

## Padrão 4: Inscrição e Lobby em Sala Multiplayer (Adedonha Bíblica, Cidade Dorme e Desenho Relâmpago)

- **Objetivo do usuário:** criar uma nova sala multiplayer como Moderador ou ingressar rapidamente via código PIN curto informando apenas o apelido (`RNF03`), visualizar quem já entrou na roda e configurar/consultar as regras antes de iniciar a partida.
- **Componentes usados:** [Botão](04-componentes/botao.md) (`Delineado`, `Primário Jumbo` e `Ícone`), [Tag](04-componentes/tag.md), [Card de Minigame](04-componentes/card-de-jogo.md), [Campo de Texto](04-componentes/campo-de-texto.md), [Chip](04-componentes/chip.md) (`role="tab"`, `flexGrow`), [Modal de Confirmação](04-componentes/modal-confirmacao.md).
- **Passos:**
  1. **Etapa de Inscrição Pré-Sala (`!room` — `MultiplayerEntrySection`):**
     - O topo exibe o botão `Delineado` *"Voltar"* (`arrow-left`) à esquerda e uma `ExpressiveTag` (`tone="action"`) à direita indicando *"Realtime Ativo"* (`cloud-check-outline`) ou *"Modo Offline"* (`lan`).
     - Abaixo do [Card de Minigame](04-componentes/card-de-jogo.md) de apresentação, um único card *"Identificação na Sala"* (`card.padding`, `elevation.card`) concentra o campo *"Seu Apelido"* (`account-outline`, `maxLength={20}`) e duas abas com `ExpressiveChip` (`role="tab"`, `flexGrow`): *"Criar Sala"* (`plus-box-outline`) e *"Entrar com PIN"* (`login`).
     - Na aba *"Criar Sala"*, exibe apenas um botão `Primário Jumbo` (*"Criar Sala (Moderador)"*, `crown-outline`); na aba *"Entrar com PIN"*, exibe o campo *"Código PIN da Sala"* (`pound`, `maxLength={6}`) seguido de um único botão `Primário Jumbo` (*"Entrar na Sala"*, `account-arrow-right`).
     - Quando o modo offline está ativo (`!isRealtimeEnabled`) e o minigame oferece sala de demonstração, exibe rodapé discreto com botão `Delineado` (*"Entrar na Sala Demo Offline (...)"*, `play-circle-outline`).
  2. **Etapa de Lobby da Sala (`room.phase === 'lobby'`):**
     - O topo exibe o botão `Delineado` *"Sair"* (acionando `ConfirmModal`) e uma única `ExpressiveTag` (`tone="action"`) com o código `PIN` da sala e a fase/rodada.
     - Abaixo do [Card de Minigame](04-componentes/card-de-jogo.md) do Lobby (`"Sala [PIN] · Lobby Multiplayer"`), duas abas com `ExpressiveChip` (`role="tab"`, `flexGrow`) organizam o conteúdo sem rolagem excessiva:
       - **Aba 1 (Sala / Jogo):** abre obrigatoriamente com o card *"Participantes na Sala"*, identificando o Moderador com ícone `crown` (`tone="action"`), demais jogadores com `account` (`tone="neutral"`) e o aparelho local com sufixo `" (Você)"`, seguido do card de ação `Primário Jumbo` do Moderador ou do `waitingCard` informativo (`banner.info.bg` + `clock-outline`) para convidados.
       - **Aba 2 (Parâmetros / Conteúdo — `tune-variant`):** apresenta os parâmetros e pacotes/colunas da partida editáveis pelo Moderador e em modo somente leitura (`disabled`) para convidados, precedidos por banner informativo (`information-outline`).
- **Estados que precisam de tela:**

| Situação | O que o usuário vê | Componentes e tokens |
| --- | --- | --- |
| Carregando (Inscrição) | Formulário permanece montado preservando apelido e PIN; o botão `Primário Jumbo` fica `disabled` exibindo *"Conectando..."* ou *"Entrando..."* | [Botão](04-componentes/botao.md) `Primário Jumbo` (`button.bg.disabled`) |
| Erro (Validação / Rede) | Banner semântico combinando fundo `banner.error.bg`, borda `banner.error.border`, ícone `alert-circle` e mensagem textual com `accessibilityLiveRegion="assertive"` | `component.banner.error.*`, `radius.md`, `border.thin` |
| Espera (Convidado no Lobby) | Card informativo em `banner.info.bg` com ícone `clock-outline` na Aba 1 e parâmetros desabilitados com aviso `information-outline` na Aba 2 | `component.banner.info.*`, [Chip](04-componentes/chip.md) `disabled` |
| Sucesso (Pronto para Iniciar) | Lista de participantes atualizada em tempo real e botão `Primário Jumbo` habilitado ao atingir o mínimo de jogadores da modalidade | [Tag](04-componentes/tag.md), [Botão](04-componentes/botao.md) `Primário Jumbo` |

- **Faça:** mantenha no máximo um botão `Primário Jumbo` visível por aba na inscrição e no lobby, alternando entre *"Criar Sala"* e *"Entrar com PIN"* via chips com `role="tab"`.
- **Evite:** dividir apelido e PIN em cards separados simultâneos, desmontar o formulário de inscrição durante `loading` ou empilhar dezenas de chips de configuração acima do botão de iniciar partida sem abas.

---

## Padrão 5: Cabeçalho Padrão de Arena (`ArenaTopBar`)

- **Objetivo do usuário:** sair com segurança de qualquer arena ou pré-sala e identificar rapidamente a equipe ativa, a rodada ou o PIN da sala sem sobreposição de texto sobre o botão de saída.
- **Componentes usados:** [Cabeçalho de Arena (`ArenaTopBar`)](04-componentes/cabecalho-de-arena.md), [Botão](04-componentes/botao.md) (`Delineado`), [Tag](04-componentes/tag.md), [Cronômetro Expressivo](04-componentes/cronometro-expressivo.md), [Modal de Confirmação](04-componentes/modal-confirmacao.md).
- **Regras de comportamento único:**
  1. **Posição:** posicionado como primeiro elemento dentro do fluxo rolável (`ScrollView`) em todas as arenas roláveis; ancorado no topo do container apenas em palcos sem rolagem (como `Quem Sou Eu?` durante o turno ativo ou em paisagem).
  2. **Rótulo de saída:** exibe `"Voltar"` exclusivamente na pré-sala sem partida ativa (`MultiplayerEntrySection`) e `"Sair"` dentro de todas as arenas e salas ativas (acionando `ConfirmModal` quando há partida em andamento).
  3. **Slots e proteção contra sobreposição:**
     - `leftSlot`: `flexShrink: 0`, botão `Delineado` com ícone `arrow-left` e alvo mínimo `48 dp × 48 dp` (`space['2xl']`).
     - `centerSlot` (opcional): `flex: 1`, `flexShrink: 1`, `minWidth: 0`, `numberOfLines={1}`, `ellipsizeMode="tail"` e **zero** `position: 'absolute'`. Quando há conteúdo central sem `rightSlot`, renderiza um espaçador simétrico não-acessível (`width: space['2xl']`, `flexShrink: 0`) à direita.
     - `rightSlot` (opcional): `flexShrink: 0` quando há conteúdo central (preservando botões de ação como trocar palavra na Forca) e `flexShrink: 1, minWidth: 0` quando não há conteúdo central (evitando overflow horizontal de tags longas).
- **Estados que precisam de tela:**

| Situação | O que o usuário vê | Componentes e tokens |
| --- | --- | --- |
| Sem título central (ex.: Mímica, Quiz, Multiplayer) | Botão `"Sair"`/`"Voltar"` à esquerda e `rightSlot` flexível à direita alinhados por `justifyContent: 'space-between'` | [Cabeçalho de Arena](04-componentes/cabecalho-de-arena.md), [Tag](04-componentes/tag.md) |
| Com título longo (ex.: Forca em `playing`) | Título e subtítulo truncados em 1 linha com reticências (`ellipsizeMode="tail"`) entre `leftSlot` e `rightSlot` | `font.subtitle`, `font.caption`, `space.sm`, `space['2xl']` |
| Com título central e sem `rightSlot` (ex.: Forca em `setup`) | Título centralizado com espaçador simétrico não-acessível (`space['2xl']`) à direita | [Cabeçalho de Arena](04-componentes/cabecalho-de-arena.md) |
| Pré-sala vs Arena ativa | `"Voltar"` retorna ao Hub sem modal; `"Sair"` em arena ativa abre `ConfirmModal` antes de encerrar | [Botão](04-componentes/botao.md), [Modal de Confirmação](04-componentes/modal-confirmacao.md) |

- **Faça:** use `ArenaTopBar` em todas as arenas e pré-salas multiplayer com `allowFontScaling` e `maxFontSizeMultiplier={typography.maxScale}`.
- **Evite:** posicionar o título central com `position: 'absolute'` ou colocar tags com textos longos sem truncamento (`numberOfLines={1}`).
