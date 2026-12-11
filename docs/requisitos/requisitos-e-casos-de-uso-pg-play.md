# Especificação de Requisitos e Casos de Uso — PG PLAY

**Projeto:** PG PLAY — Minigames para Pequenos Grupos  
**Disciplinas:** Interação Humano-Computador (IHC) e Programação para Dispositivos Móveis (PDM)  
**Instituição:** IFPI Campus Piripiri  
**Equipe:** Héber Bringel, Douglas Leone, Mikaelle Barroso e Roger Pierre  
**Versão do Documento:** 1.4.0 (Desenho Relâmpago UC12 refatorado para Sala Multiplayer com formas geométricas, canvas expandido e tema temporário de 5s)  

---

## 1. Introdução e Escopo

Este documento formaliza os **Requisitos Funcionais (RF)**, os **Requisitos Não Funcionais (RNF)** e os **Casos de Uso (UC)** do aplicativo móvel **PG PLAY**, alinhados com a arquitetura de componentes (`src/`), o sistema de design **PG Play Expressive** (`design-system/`) e as especificações dos jogos (`docs/jogos/`).

O **PG PLAY** é um aplicativo voltado para dinâmicas presenciais em Pequenos Grupos (PGs) de jovens e adultos, oferecendo tanto jogos rápidos em **1 celular compartilhado** (**Mímica Expressiva**, **Quiz Relâmpago** e **Jogo da Forca**) quanto jogos em **Sala Multiplayer** cada participante no próprio aparelho ([**Cidade Dorme**](../jogos/cidade-dorme.md), [**Adedonha Bíblica**](../jogos/adedonha-biblica.md) e [**Desenho Relâmpago**](../jogos/desenho-relampago.md)).

As versões 1.2.0 a 1.4.0 acrescentam duas dinâmicas competitivas em 1 celular ([**Quem Sou Eu?**](../jogos/quem-sou-eu.md) e [**Complete o Versículo**](../jogos/complete-o-versiculo.md)), a arena multiplayer de desenho em tempo real ([**Desenho Relâmpago**](../jogos/desenho-relampago.md)), e o [**Termômetro de Pedidos**](../jogos/termometro-de-pedidos.md), um momento de pedidos de oração com tempo de fala por pessoa, sem pontuação, usado para fechar o encontro.

---

## 2. Atores do Sistema

| Ator | Descrição e Responsabilidades |
| :--- | :--- |
| **Líder / Moderador (Anfitrião)** | Participante responsável por conduzir o momento de dinâmica no encontro: configura equipes ou cria a Sala Multiplayer, define parâmetros da partida (voz do narrador no *Cidade Dorme*, colunas bíblicas na *Adedonha Bíblica*), valida dúvidas de apuração e gerencia o placar geral — podendo também jogar ativamente nas modalidades multiplayer. |
| **Jogador / Equipe da Vez** | Participante individual (no modo Sala Multiplayer) ou representante de equipe (no modo 1 Celular) que interage diretamente com a arena do jogo sob contagem regressiva, turnos noturnos/diurnos ou controle de tentativas. |
| **Narrador do App (Sistema)** | Agente automatizado de áudio (com opção de voz masculina ou feminina clonada dos líderes) que conduz as fases de *A Noite* e *O Dia* no jogo [**Cidade Dorme**](../jogos/cidade-dorme.md) para que todos os humanos possam jogar. |
| **Participante do Momento de Pedidos** | Pessoa do encontro que, no [**Termômetro de Pedidos**](../jogos/termometro-de-pedidos.md), recebe sua vez de falar, pode compartilhar um pedido de oração dentro do tempo ou pular a vez. |

---

## 3. Requisitos Funcionais (RF)

### 3.1. Hub de Jogos e Navegação

| Código | Requisito | Descrição Detalhada | Prioridade | Origem no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| **RF01** | Exibir catálogo de minigames no Hub | O sistema deve apresentar na tela inicial (*Hub de Jogos*) os cards interativos dos minigames disponíveis (*Mímica Expressiva*, *Quiz Relâmpago*, *Jogo da Forca*, *Cidade Dorme* e *Adedonha Bíblica*), contendo ícone expressivo, título, descrição curta e tag com número recomendado de jogadores. | Alta | `design-system/README.md`, `GameCard.tsx` |
| **RF02** | Exibir destaque da equipe líder no Hub | O sistema deve exibir no topo do Hub de Jogos um banner ou card destacando a equipe ou jogador que está liderando a pontuação do encontro atual. | Média | `design-system/05-padroes.md` (Padrão 3) |
| **RF03** | Filtrar minigames em tempo real | O sistema deve permitir buscar minigames pelo nome ou tema por meio de um campo de busca, filtrando a lista em tempo real a cada caractere digitado, sem necessidade de confirmar com a tecla *Enter*. | Média | `design-system/05-padroes.md`, `ExpressiveTextField.tsx` |
| **RF04** | Tratar busca vazia e limpar filtro | Quando nenhum minigame corresponder ao termo pesquisado, o sistema deve exibir o estado vazio (*"Nenhum minigame encontrado"*) acompanhado de um botão *"Limpar busca"* que restaura a lista completa com um único toque. | Média | `design-system/05-padroes.md` (Padrão 3) |

> [!NOTE]
> **RF03 e RF04 adiados (v1.2.0):** com poucos jogos no catálogo, a busca no Hub não é necessária no momento e foi retirada da tela. O Hub mantém o filtro por modalidade. Os dois requisitos voltam a valer quando o catálogo crescer.

### 3.2. Configuração de Equipes e Salas Multiplayer

| Código | Requisito | Descrição Detalhada | Prioridade | Origem no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| **RF05** | Sugerir equipes padrão no primeiro uso | O sistema deve vir pré-carregado com `2` equipes sugeridas por padrão no primeiro uso (iniciando com o botão *"Começar Rodada!"* habilitado), permitindo começar uma partida imediatamente com 1 toque caso o grupo esteja com pressa. | Média | `design-system/05-padroes.md` (Padrão 1) |
| **RF06** | Cadastrar novas equipes com validação | O sistema deve permitir adicionar equipes informando um nome de até `20` caracteres, validando se possui pelo menos `2` letras e se não é duplicado. Em caso de falha, deve exibir mensagem de erro contextualizada. | Alta | `design-system/05-padroes.md`, `campo-de-texto.md` |
| **RF07** | Remover equipes cadastradas | O sistema deve permitir remover qualquer equipe da lista (inclusive as equipes padrão sugeridas) antes do início da partida. | Média | `design-system/06-acessibilidade.md` |
| **RF08** | Controlar habilitação do início de partida | O sistema deve manter o botão principal *"Começar Rodada!"* habilitado enquanto houver pelo menos `2` equipes válidas na lista e desabilitá-lo automaticamente caso o líder remova equipes (**RF07**) deixando menos de `2` equipes cadastradas (exibindo o estado vazio quando houver `0` equipes). | Alta | `design-system/05-padroes.md` (Padrão 1) |

### 3.3. Mecânicas Gerais de Rodada e Tempo

| Código | Requisito | Descrição Detalhada | Prioridade | Origem no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| **RF09** | Identificar a equipe ou fase da vez | Ao entrar na arena de qualquer minigame, o sistema deve exibir claramente no topo da tela qual equipe ou fase está ativa na rodada. | Alta | `design-system/05-padroes.md` (Padrão 2) |
| **RF10** | Executar contagem regressiva com modo crítico | Nas modalidades cronometradas, o sistema deve controlar o tempo da rodada por um cronômetro regressivo (`MM:SS`) que entra automaticamente em *Modo Crítico* quando restam `10 segundos` ou menos, alterando cor, forma (`16 dp`), ícone (`alert`) e pulsação, até encerrar em `00:00` (`bell-ring`). | Alta | `cronometro-expressivo.md`, `ExpressiveTimer.tsx` |
| **RF11** | Permitir saída segura da partida | O sistema deve disponibilizar um botão *"Sair"* no canto superior esquerdo (variante delineada), separado fisicamente dos botões de pontuação na base da tela para evitar toques acidentais. | Média | `design-system/01-principios.md`, `05-padroes.md` |
| **RF12** | Notificar conclusão do banco de palavras | Quando todas as palavras ou perguntas do pacote atual tiverem sido sorteadas, o sistema deve exibir um card de conclusão com o botão *"Ir para o Placar Final"*. | Média | `design-system/05-padroes.md` (Padrão 2) |

### 3.4. Arenas Modo 1 Celular (Mímica, Quiz e Forca)

| Código | Requisito | Descrição Detalhada | Prioridade | Origem no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| **RF13** | Sortear, ocultar e pontuar na Arena de Mímica | Na *Mímica Expressiva*, o sistema deve exibir a palavra secreta em destaque para o representante da equipe, permitir ocultá-la/revelá-la (*"Esconder do Grupo"*), pular a palavra ou registrar o acerto (*"Acertaram! (+20 pts)"*), somando pontos e avançando para o próximo desafio. | Alta | `design-system/README.md`, `05-padroes.md` |
| **RF14** | Apresentar e validar questões no Quiz Relâmpago | No *Quiz Relâmpago*, o sistema deve apresentar o enunciado da pergunta e 4 alternativas identificadas de `A` a `D`. Ao selecionar uma opção, deve confirmar acerto ou erro, bloquear novos toques na mesma pergunta, revelar a alternativa correta (mesmo se a equipe errar) e atualizar a pontuação. | Alta | `alternativa-quiz.md`, `QuizOption.tsx` |
| **RF15** | Processar tentativas de letras no Jogo da Forca | No *Jogo da Forca*, o sistema deve exibir a dica/tema, as lacunas da palavra secreta e um teclado próprio de `A` a `Z`. A cada letra tocada, deve desabilitar a tecla, revelar a letra nas lacunas em caso de acerto (*Hit*) ou riscar a tecla e descontar 1 tentativa da equipe em caso de erro (*Miss*). | Alta | `teclado-forca.md`, `LetterKey.tsx` |
| **RF24** | Exibir passagem de turno antes de revelar conteúdo secreto | Antes de cada turno de *Mímica Expressiva*, *Quiz Relâmpago* e *Jogo da Forca*, o sistema deve exibir uma tela de passagem com a equipe da vez e o botão *"Estou Pronto!"*. O cronômetro, a palavra, a pergunta ou a palavra oculta só devem aparecer após esse toque, evitando que o grupo veja o conteúdo antes da hora. | Alta | [`mimica-expressiva.md`](../jogos/mimica-expressiva.md), [`quiz-relampago.md`](../jogos/quiz-relampago.md), [`jogo-da-forca.md`](../jogos/jogo-da-forca.md) |
| **RF25** | Aplicar penalidade ao pular palavra na Mímica | Ao tocar em *"Pular (-5 pts)"* na *Mímica Expressiva*, o sistema deve descartar a palavra, descontar `5` pontos da equipe da vez (a pontuação nunca pode ficar negativa) e sortear outra palavra em até `300 ms`. Palavras puladas só voltam ao sorteio depois que as demais do banco forem usadas. | Média | [`mimica-expressiva.md`](../jogos/mimica-expressiva.md) |
| **RF26** | Tratar tempo esgotado no Quiz Relâmpago | Quando o cronômetro da pergunta chegar a `00:00` sem resposta, o sistema deve bloquear as alternativas, revelar a correta, manter a pontuação da equipe (`0 pts`) e habilitar *"Próxima Pergunta"*. Cada acerto vale `+10 pts` (padrão). | Alta | [`quiz-relampago.md`](../jogos/quiz-relampago.md) |
| **RF27** | Resolver a palavra e pontuar no Jogo da Forca | No *Jogo da Forca*, quando todas as letras forem reveladas, o sistema deve registrar a vitória e somar `+30 pts` mais `+2 pts` por tentativa não usada. Quando as tentativas chegarem a `0`, deve registrar a derrota, revelar a palavra e não pontuar. A comparação de letras deve ignorar acentos e cedilha (`A` revela `Á`, `Ã`, `Â`; `C` revela `Ç`). | Alta | [`jogo-da-forca.md`](../jogos/jogo-da-forca.md) |
| **RF28** | Selecionar pacotes de conteúdo misto | Antes de iniciar *Mímica Expressiva*, *Quiz Relâmpago* ou *Jogo da Forca*, o sistema deve permitir selecionar um ou mais pacotes de conteúdo por chips (ex.: *Bíblico*, *Filmes e Séries*, *Animais*, *Conhecimentos Gerais*), combinando-os na mesma partida. Por padrão, todos os pacotes vêm selecionados e ao menos um deve permanecer ativo. | Média | [`docs/jogos/`](../jogos/README.md) |
| **RF29** | Configurar parâmetros da partida | O sistema deve oferecer valores padrão e permitir ajustar os parâmetros de cada jogo: *Mímica* (tempo `45s`/`60s`/`90s`, rodadas `1` a `5`), *Quiz* (tempo `15s`/`20s`/`30s`, perguntas `5`/`10`/`15`, nível de dificuldade `Fácil`/`Médio`/`Difícil`/`Misto`) e *Forca* (tentativas `5`/`6`/`8`, palavras por equipe `1` a `5`, nível de dificuldade `Fácil`/`Médio`/`Difícil`/`Misto`). O nível padrão é `Misto` e apenas filtra o conteúdo sorteado. Iniciar com os padrões deve exigir apenas `1` toque. | Média | [`docs/jogos/`](../jogos/README.md) |
| **RF30** | Evitar repetição de conteúdo na partida | O sistema não deve repetir palavra, pergunta ou palavra secreta dentro da mesma partida. Quando o banco selecionado se esgotar antes do fim das rodadas, deve acionar o card de conclusão (**RF12**). | Média | [`docs/jogos/`](../jogos/README.md) |
| **RF31** | Encerrar partida e integrar pontos ao placar | Ao terminar o número configurado de rodadas, perguntas ou palavras, o sistema deve exibir o resumo da partida e enviar os pontos de cada equipe ao placar acumulado do PG (**RF16**, **RF17**), levando o Líder ao UC06 por meio de *"Ir para o Placar Final"*. | Alta | [`docs/jogos/`](../jogos/README.md) |

### 3.5. Placar e Ranking do PG

| Código | Requisito | Descrição Detalhada | Prioridade | Origem no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| **RF16** | Exibir pódio e ranking ordenado | O sistema deve exibir a lista de equipes/jogadores ordenada de forma decrescente pela pontuação acumulada, aplicando destaque visual e ícone de coroa/troféu ao 1º lugar. | Alta | `design-system/07-teste-com-ia.md`, `card-de-jogo.md` |
| **RF17** | Alternar jogo ou zerar placar do encontro | Na tela de Placar e Ranking, o sistema deve permitir retornar ao catálogo para escolher outro minigame mantendo os pontos acumulados (*"Escolher Outro Jogo"*) ou reiniciar as pontuações (*"Zerar Placar do PG"*). | Média | `design-system/07-teste-com-ia.md` |

### 3.6. Arenas Multiplayer: Cidade Dorme e Adedonha Bíblica

| Código | Requisito | Descrição Detalhada | Prioridade | Origem no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| **RF18** | Distribuir papéis secretos no Cidade Dorme | No *Cidade Dorme*, o sistema deve sortear e distribuir individualmente nos aparelhos os papéis de **Cidadão**, **Assassino**, **Anjo** e **Detetive**, exigindo confirmação de visualização e ocultação do card antes do início da noite. | Alta | [`docs/jogos/cidade-dorme.md`](../jogos/cidade-dorme.md) |
| **RF19** | Conduzir Noite e Dia com Narrador por Áudio | O sistema deve permitir ao Moderador escolher a voz do Narrador (**Masculina** ou **Feminina**, clonada dos líderes) e conduzir sequencialmente a fase da Noite (tema escuro, liberando a ação apenas para Assassino, Anjo e Detetive em seus turnos) e a fase do Dia (tema claro, anunciando eliminados ou salvamento pelo Anjo). Na versão atual, a fala é sintetizada com `expo-speech` (texto para voz) usando as vozes masculina e feminina disponíveis no aparelho do Anfitrião; a voz clonada dos líderes fica para uma versão futura. | Alta | [`docs/jogos/cidade-dorme.md`](../jogos/cidade-dorme.md) |
| **RF20** | Realizar votação secreta e verificar vitória no Cidade Dorme | Ao fim do debate diurno, o sistema deve coletar o voto secreto de cada jogador vivo (ou abstenção), eliminar o mais votado por maioria simples e encerrar a partida quando todos os Assassinos forem eliminados (vitória da Cidade) ou quando o número de Assassinos igualar/superar o de inocentes vivos. | Alta | [`docs/jogos/cidade-dorme.md`](../jogos/cidade-dorme.md) |
| **RF21** | Configurar colunas e girar Roleta Expressiva na Adedonha Bíblica | Na *Adedonha Bíblica*, o sistema deve permitir ao Moderador criar/editar as colunas bíblicas da partida e sortear a letra da rodada por meio da **Roleta Expressiva do Alfabeto** (com física de mola M3 Expressive e exclusão de letras já usadas). | Alta | [`docs/jogos/adedonha-biblica.md`](../jogos/adedonha-biblica.md) |
| **RF22** | Validar letra inicial e acionar "ADEDONHA!" | O sistema deve validar em tempo real se as respostas digitadas por cada jogador começam com a letra sorteada e habilitar o botão Jumbo *"ADEDONHA!"* assim que o jogador preencher todas as colunas, disparando a contagem final de encerramento para toda a sala. | Alta | [`docs/jogos/adedonha-biblica.md`](../jogos/adedonha-biblica.md) |
| **RF23** | Apurar respostas pelo Moderador com detecção automática de repetição e botão "Levantar Dúvida ✋" | Na apuração da *Adedonha Bíblica*, o sistema deve classificar automaticamente palavras válidas únicas (`+10 pts`), repetidas (`+5 pts`) e vazias/inválidas (`0 pts`), permitindo aos jogadores acionar *"Levantar Dúvida ✋"* e ao Moderador julgar apenas se cada resposta é **Válida** ou **Inválida** (recalculando automaticamente a duplicidade da coluna em tempo real). | Alta | [`docs/jogos/adedonha-biblica.md`](../jogos/adedonha-biblica.md) |

### 3.7. Novas Dinâmicas: Quem Sou Eu?, Complete o Versículo, Termômetro de Pedidos e Desenho Relâmpago (Multiplayer)

| Código | Requisito | Descrição Detalhada | Prioridade | Origem no Projeto |
| :--- | :--- | :--- | :---: | :--- |
| **RF32** | Exibir carta no modo testa em Quem Sou Eu? | No *Quem Sou Eu?*, após a passagem de turno e uma contagem de `3` segundos, o sistema deve exibir uma carta de conteúdo **genérico por tema** (ex.: famosos, animais, filmes, profissões; **não bíblico**) em tipografia *Display* de alto impacto, legível pela equipe enquanto o representante segura o celular na testa. | Média | [`docs/jogos/quem-sou-eu.md`](../jogos/quem-sou-eu.md) |
| **RF33** | Registrar acerto ou passe por inclinação ou botão | O sistema deve registrar **acerto** quando o celular for inclinado para baixo e **passe** quando for inclinado para cima, ignorando novos gestos por `1 s` após cada registro, e oferecer botões Jumbo equivalentes, com opção de desativar o gesto. | Média | [`docs/jogos/quem-sou-eu.md`](../jogos/quem-sou-eu.md) |
| **RF34** | Pontuar e resumir o turno no Quem Sou Eu? | O sistema deve somar `+10 pts` por acerto, não descontar pontos no passe e, ao zerar o cronômetro, exibir o resumo do turno com as cartas acertadas e passadas. | Média | [`docs/jogos/quem-sou-eu.md`](../jogos/quem-sou-eu.md) |
| **RF35** | Exibir passagem bíblica com lacunas | No *Complete o Versículo*, o sistema deve exibir uma passagem famosa com `1` a `2` lacunas numeradas em palavras-chave, mantendo a referência oculta, e oferecer um campo de resposta por lacuna e o botão *"Ver Dica"* (primeira letra e número de letras). | Média | [`docs/jogos/complete-o-versiculo.md`](../jogos/complete-o-versiculo.md) |
| **RF36** | Conferir respostas e revelar a referência | Ao tocar em *"Conferir"* ou ao fim do tempo, o sistema deve validar cada lacuna sem diferenciar maiúsculas e ignorando acentos, e revelar as palavras corretas, o versículo completo, a referência e a tradução. | Média | [`docs/jogos/complete-o-versiculo.md`](../jogos/complete-o-versiculo.md) |
| **RF37** | Pontuar lacunas no Complete o Versículo | O sistema deve somar `+10 pts` por lacuna correta, `+5 pts` quando a dica tiver sido usada e `0 pts` para lacuna errada ou vazia. | Média | [`docs/jogos/complete-o-versiculo.md`](../jogos/complete-o-versiculo.md) |
| **RF38** | Configurar o momento de pedidos | No *Termômetro de Pedidos*, o sistema deve permitir ao Líder definir os participantes (nomes digitados na hora ou modo livre sem nomes), o tempo de fala por pessoa (`1`, `2` ou `3 min`) e a ordem (lista ou sorteio). | Média | [`docs/jogos/termometro-de-pedidos.md`](../jogos/termometro-de-pedidos.md) |
| **RF39** | Conduzir a vez de fala com o termômetro | O sistema deve mostrar de quem é a vez e um termômetro que enche com o tempo de fala, iniciado apenas quando a pessoa tocar em *"Começar a falar"*, sinalizando o fim do tempo **sem interromper a fala**, e oferecer *"Próximo"*, *"Pular minha vez"* e *"Pausar"*. | Média | [`docs/jogos/termometro-de-pedidos.md`](../jogos/termometro-de-pedidos.md) |
| **RF40** | Encerrar o momento sem pontuação | Ao fim da roda, o sistema deve exibir um resumo apenas com números (quantos falaram e quantos pularam, sem nomes), oferecer a tela *"Momento de Oração"* sem cronômetro e encerrar voltando ao Hub, **sem alterar o placar** do encontro. | Média | [`docs/jogos/termometro-de-pedidos.md`](../jogos/termometro-de-pedidos.md) |
| **RF41** | Desenhar em tempo real com pincel, formas geométricas e canvas expandido | No *Desenho Relâmpago* (Sala Multiplayer), o sistema deve oferecer uma folha de desenho expandida (`DrawingCanvas` sobre fundo de papel claro fixo) sincronizada em tempo real com os aparelhos da sala, equipada com **pincel livre**, **4 formas geométricas** (*Linha*, *Retângulo*, *Círculo* e *Triângulo*) com alternância entre **contorno** e **preenchido** (arrastando para dimensionar), `4` cores acessíveis (`Grafite`, `Roxo`, `Coral` e `Verde`), `2` espessuras (`4 dp` e `8 dp`), *"Desfazer"* e *"Limpar"*. | Alta | [`docs/jogos/desenho-relampago.md`](../jogos/desenho-relampago.md), `tela-de-desenho.md` |
| **RF42** | Exibir tema temporário por 5s, expandir canvas e permitir espiar por 3s | No início de cada turno do *Desenho Relâmpago*, o sistema deve exibir o tema/palavra secreta **exclusivamente ao Desenhista** por `5 segundos` junto ao aviso *"Sem letras nem números"*; após `5 segundos`, o bloco do tema deve desaparecer automaticamente para o canvas ocupar a área do tema, mantendo um botão discreto *"Espiar palavra"* que reexibe o tema ao Desenhista por `3 segundos`. | Alta | [`docs/jogos/desenho-relampago.md`](../jogos/desenho-relampago.md) |
| **RF43** | Enviar palpites em tempo real com validação automática e pontuação | Durante o turno do *Desenho Relâmpago*, os adivinhadores devem visualizar o desenho em modo somente leitura e enviar palpites digitados no próprio aparelho; o sistema deve validar automaticamente ignorando maiúsculas, acentos e espaços extras, ocultar a resposta correta do chat público (*"[Jogador] acertou!"*), pontuar adivinhadores por ordem de acerto (`+20` / `+15` / `+10 pts`) e o Desenhista (`+10 pts` + `+5 pts` por acerto extra), encerrando o turno quando todos acertarem ou o tempo zerar. | Alta | [`docs/jogos/desenho-relampago.md`](../jogos/desenho-relampago.md) |
| **RF44** | Criar/entrar em sala e configurar tempo, rodadas e pacotes desenháveis | No Lobby multiplayer do *Desenho Relâmpago*, participantes devem criar ou entrar na sala por apelido e código PIN (`2` a `16` jogadores, sem login), e o Anfitrião deve poder ajustar tempo por turno (`60s`, `90s` padrão ou `120s`), rodadas (`1` a `5`, padrão `2`) e selecionar um ou mais pacotes próprios de palavras concretas desenháveis (*Bíblico*, *Animais*, *Objetos*, *Comidas* e *Lugares e Natureza*). | Alta | [`docs/jogos/desenho-relampago.md`](../jogos/desenho-relampago.md) |

---

## 4. Requisitos Não Funcionais (RNF)

| Código | Categoria | Requisito | Critério de Aceitação / Métrica Verificável | Origem no Projeto |
| :--- | :--- | :--- | :--- | :--- |
| **RNF01** | Portabilidade e Stack | Execução multiplataforma mobile | O aplicativo deve ser desenvolvido em **React Native + Expo** utilizando **TypeScript**, compatível com **Android e iOS**. | `design-system/README.md`, `package.json` |
| **RNF02** | Desempenho e Offline | Resposta instantânea e operação local | O sorteio do banco de palavras local deve ocorrer em `< 150 ms`, a busca no Hub em `0 ms` (memória local) e as transições entre palavras em `300 ms`. | `01-principios.md`, `05-padroes.md` |
| **RNF03** | Usabilidade | Acesso imediato sem cadastro individual | O aplicativo não deve exigir criação de conta, login, e-mail ou senha dos participantes para configurar equipes ou entrar em salas multiplayer (basta apelido/código). | `05-padroes.md` (Padrão 1) |
| **RNF04** | Usabilidade e Ergonomia | Legibilidade coletiva à distância | Títulos e palavras secretas devem utilizar tipografia de alto impacto (`24 dp` a `40 dp`, peso `800–900`), permitindo leitura rápida durante a dinâmica. | `01-principios.md`, `03-fundamentos.md` |
| **RNF05** | Acessibilidade Visual | Conformidade de contraste WCAG 2.1 (AA/AAA) | Todos os pares de texto/fundo devem possuir razão de contraste mínima de `4,5:1` (com pares principais atingindo `> 5,0:1` a `17,10:1`) tanto no tema Claro quanto no Escuro. | `06-acessibilidade.md` |
| **RNF06** | Acessibilidade Visual | Independência de cor (WCAG 1.4.1) | Nenhum estado de acerto, erro, investigação ou alerta de tempo pode ser comunicado apenas por cor; deve combinar obrigatoriamente **cor semântica + mudança de forma (raio) + ícone ou estilo tipográfico**. | `01-principios.md`, `06-acessibilidade.md` |
| **RNF07** | Acessibilidade Motora | Dimensões mínimas de alvos de toque | Todo elemento interativo deve ter no mínimo `48 dp × 48 dp` (campos e alternativas com `56 dp`, botões Jumbo de ação decisiva com `64 dp` de altura) e espaçamento mínimo de `8 dp` entre alvos vizinhos. | `03-fundamentos.md`, `06-acessibilidade.md` |
| **RNF08** | Acessibilidade Assistiva | Suporte a leitores de tela, legendas e foco | Todos os componentes devem implementar `accessibilityRole`, `accessibilityLabel`, `accessibilityState`, anel de foco de `3 dp` (`color.focus`) e legendas visuais sincronizadas para todas as falas do Narrador do *Cidade Dorme*. | `06-acessibilidade.md`, [`cidade-dorme.md`](../jogos/cidade-dorme.md) |
| **RNF09** | Acessibilidade Visual e Vestibular | Escala dinâmica de fonte e redução de movimento | Textos devem suportar `allowFontScaling` até `200%` (com `maxFontSizeMultiplier={1.5}` em botões/cronômetro) e respeitar `prefers-reduced-motion`, desativando pulsações e giros longos da roleta quando ativo. | `06-acessibilidade.md`, [`adedonha-biblica.md`](../jogos/adedonha-biblica.md) |
| **RNF10** | Manutenibilidade | Arquitetura estrita baseada em Design Tokens | Nenhum componente ou tela pode conter valores hexadecimais, tamanhos ou raios literais (*magic numbers*) no `StyleSheet`; 100% das propriedades visuais devem referenciar `src/theme/tokens.ts`. | `design-system/README.md`, `07-teste-com-ia.md` |
| **RNF11** | Segurança e Anti-Trapaça (Multiplayer) | Isolamento de estado secreto e cadência da noite | No *Cidade Dorme*, cada aparelho deve receber apenas seu próprio papel secreto (e veredito do Detetive), e os turnos noturnos devem respeitar janela mínima de tempo para impedir dedução pela velocidade do toque. O Anfitrião configura a sala apenas no Lobby; depois da distribuição dos papéis, ele é um jogador como os demais e não pode ver papéis, ações noturnas ou o veredito do Detetive de outros jogadores. No *Desenho Relâmpago*, apenas o Desenhista da vez recebe a palavra secreta durante o turno, e palpites corretos nunca expõem o texto da resposta aos demais participantes. | [`docs/jogos/cidade-dorme.md`](../jogos/cidade-dorme.md), [`docs/jogos/desenho-relampago.md`](../jogos/desenho-relampago.md) |
| **RNF12** | Privacidade | Dinâmicas pessoais sem registro de conteúdo | O *Termômetro de Pedidos* não deve gravar áudio, registrar o texto dos pedidos nem enviar dados para a rede; a lista de nomes existe apenas em memória durante o momento e é descartada ao encerrar. | [`docs/jogos/termometro-de-pedidos.md`](../jogos/termometro-de-pedidos.md) |

---

## 5. Modelo de Casos de Uso

### 5.1. Diagrama Geral de Casos de Uso

Fluxo de relacionamento entre os atores e os casos de uso do **PG PLAY**:

```
+-----------------------------------------------------------------------------------+
|                                  Sistema PG PLAY                                  |
|                                                                                   |
|  [Líder / Moderador do PG]                                                        |
|         |---> (UC01: Configurar Equipes ou Sala do Encontro)                      |
|         |---> (UC02: Buscar e Selecionar Minigame no Hub)                         |
|         |---> (UC06: Consultar e Gerenciar Placar do PG)                          |
|         |---> (UC07: Jogar Partida de Cidade Dorme) <----- [Narrador por Áudio]   |
|         |---> (UC08: Configurar e Apurar Adedonha Bíblica)                        |
|         |---> (UC11: Conduzir Termômetro de Pedidos) <--- [Participante]          |
|                                                                                   |
|  [Jogador / Equipe da Vez]                                                        |
|         |---> (UC03: Jogar Rodada de Mímica Expressiva)                           |
|         |---> (UC04: Jogar Rodada de Quiz Relâmpago)                              |
|         |---> (UC05: Jogar Rodada do Jogo da Forca)                               |
|         |---> (UC07: Jogar Partida de Cidade Dorme)                               |
|         |---> (UC08: Jogar Rodada de Adedonha Bíblica)                            |
|         |---> (UC09: Jogar Rodada de Quem Sou Eu?)                                |
|         |---> (UC10: Jogar Rodada de Complete o Versículo)                        |
|         |---> (UC12: Jogar Rodada de Desenho Relâmpago)                           |
+-----------------------------------------------------------------------------------+
```

---

### 5.2. Especificação Detalhada dos Casos de Uso

#### UC01 — Configurar Equipes do Encontro
* **Ator Principal:** Líder / Moderador do PG
* **Objetivo:** Confirmar as equipes padrão sugeridas ou personalizar a lista de equipes antes de iniciar as rodadas de minigames.
* **Pré-condições:** Aplicativo aberto na aba/tela de *Configuração de Equipes*.
* **Pós-condições:** Lista contendo ao menos `2` equipes válidas e partida iniciada no minigame selecionado.
* **Fluxo Principal:**
    1. O Líder acessa a tela de *Equipes*, que no primeiro acesso já exibe `2` equipes sugeridas por padrão (**RF05**) e mantém o botão primário Jumbo *"Começar Rodada!"* habilitado (**RF08**).
    2. Para adicionar uma nova equipe personalizada, o Líder digita o nome no campo de texto (máximo de `20` caracteres) e toca no botão *"Adicionar Equipe"*.
    3. O sistema valida que o nome possui ao menos `2` letras e não é duplicado (**RF06**), insere a equipe na lista numerada com animação elástica e limpa o campo de texto.
    4. O Líder toca em *"Começar Rodada!"* e o sistema sorteia o banco local (`< 150 ms`), abrindo a arena do minigame selecionado.
* **Fluxos Alternativos:**
    * **FA01 — Início imediato com as equipes sugeridas por padrão:** O Líder mantém as `2` equipes pré-carregadas (**RF05**) e toca diretamente em *"Começar Rodada!"* com apenas 1 toque.
    * **FA02 — Remover equipe e controle de mínimo de equipes:** O Líder remove equipes (**RF07**); caso restem menos de `2` equipes, o botão *"Começar Rodada!"* é desabilitado automaticamente (**RF08**).
* **Fluxos de Exceção:**
    * **FE01 — Nome inválido, muito curto ou duplicado:** O sistema destaca o campo com borda e fundo de erro, exibe o ícone de alerta e anuncia a mensagem *"Digite um nome com pelo menos 2 letras para a equipe"*.

---

#### UC02 — Buscar e Selecionar Minigame no Hub
* **Ator Principal:** Líder / Moderador do PG
* **Objetivo:** Localizar rapidamente uma dinâmica no catálogo inicial e abrir sua arena ou lobby.
* **Pré-condições:** Aplicativo na tela inicial (*Hub de Jogos*).
* **Pós-condições:** Arena ou Lobby do minigame selecionado aberto.
* **Fluxo Principal:**
    1. O sistema exibe no Hub o destaque da equipe líder e a lista de cards dos minigames disponíveis (*Mímica Expressiva*, *Quiz Relâmpago*, *Jogo da Forca*, *Cidade Dorme* e *Adedonha Bíblica*).
    2. O Líder digita parte do nome ou tema do jogo no campo de busca e o sistema filtra instantaneamente (`0 ms`) os cards exibidos.
    3. O Líder toca no card do minigame desejado, que executa *shape morphing* (`28 dp` → `16 dp`) e abre o jogo escolhido.

---

#### UC03 — Jogar Rodada de Mímica Expressiva
* **Ator Principal:** Jogador / Equipe da Vez
* **Referência Detalhada:** [`docs/jogos/mimica-expressiva.md`](../jogos/mimica-expressiva.md)
* **Objetivo:** Fazer a equipe adivinhar o maior número de palavras secretas por meio de gestos antes que o cronômetro zere.
* **Pré-condições:** Ao menos `2` equipes cadastradas (UC01); jogo escolhido no Hub (UC02); pacotes de conteúdo e parâmetros definidos (**RF28**, **RF29**).
* **Fluxo Principal:**
    1. O sistema exibe a tela de passagem de turno com a equipe da vez e o botão *"Estou Pronto!"* (**RF09**, **RF24**).
    2. O representante toca em *"Estou Pronto!"*; o sistema inicia o *Cronômetro Expressivo* e apresenta a palavra secreta em tipografia *Display* (`30 dp`) (**RF10**, **RF13**).
    3. O representante toca em *"Esconder do Grupo"* enquanto realiza a mímica (**RF13**).
    4. Quando a equipe acerta, toca no botão Jumbo *"Acertaram! (+20 pts)"*, somando pontos e sorteando a próxima palavra (**RF13**).
    5. Ao zerar o cronômetro, o sistema bloqueia as ações, exibe o resumo do turno e passa a vez à próxima equipe (volta ao passo 1).
    6. Concluídas as rodadas configuradas, o sistema exibe o resumo da partida e envia os pontos ao placar (**RF31**).
* **Fluxos Alternativos:**
    * **FA01 — Pular palavra:** o representante toca em *"Pular (-5 pts)"*; o sistema desconta `5` pontos (sem ficar negativo) e sorteia outra palavra (**RF25**).
    * **FA02 — Banco esgotado:** se todas as palavras forem usadas, o sistema exibe o card de conclusão com *"Ir para o Placar Final"* (**RF12**, **RF30**).
    * **FA03 — Sair da partida:** o Líder toca em *"Sair"* e confirma; a partida é encerrada sem enviar pontos do turno em andamento (**RF11**).
* **Pós-condições:** Pontos das equipes atualizados no placar acumulado do PG.

---

#### UC04 — Jogar Rodada de Quiz Relâmpago
* **Ator Principal:** Jogador / Equipe da Vez
* **Referência Detalhada:** [`docs/jogos/quiz-relampago.md`](../jogos/quiz-relampago.md)
* **Objetivo:** Responder corretamente às perguntas de múltipla escolha (`A` a `D`) dentro do tempo estipulado.
* **Pré-condições:** Ao menos `2` equipes cadastradas (UC01); jogo escolhido no Hub (UC02); pacotes de perguntas e parâmetros definidos (**RF28**, **RF29**).
* **Fluxo Principal:**
    1. O sistema exibe a tela de passagem de turno com a equipe da vez e o botão *"Estou Pronto!"* (**RF09**, **RF24**).
    2. Após o toque, o sistema exibe o *Cronômetro Expressivo*, o enunciado da pergunta e 4 opções de *Alternativa de Quiz* (`A` a `D`) (**RF10**, **RF14**).
    3. O jogador toca na alternativa escolhida; o sistema bloqueia novos toques, confirma acerto (`color.success`, raio `16 dp`, `check-circle`, `+10 pts`) ou erro (`color.error`, raio `8 dp`, `close-circle`, revelando simultaneamente a correta) e atualiza a pontuação (**RF14**).
    4. O jogador toca em *"Próxima Pergunta"*, passando a vez à equipe seguinte (volta ao passo 1).
    5. Concluídas as perguntas configuradas, o sistema exibe o resumo da partida e envia os pontos ao placar (**RF31**).
* **Fluxos Alternativos:**
    * **FA01 — Tempo esgotado:** o cronômetro chega a `00:00` sem resposta; o sistema bloqueia as alternativas, revela a correta e mantém a pontuação (**RF26**).
    * **FA02 — Banco esgotado:** se todas as perguntas forem usadas, o sistema exibe o card de conclusão com *"Ir para o Placar Final"* (**RF12**, **RF30**).
    * **FA03 — Sair da partida:** o Líder toca em *"Sair"* e confirma (**RF11**).
* **Pós-condições:** Pontos das equipes atualizados no placar acumulado do PG.

---

#### UC05 — Jogar Rodada do Jogo da Forca
* **Ator Principal:** Jogador / Equipe da Vez
* **Referência Detalhada:** [`docs/jogos/jogo-da-forca.md`](../jogos/jogo-da-forca.md)
* **Objetivo:** Descobrir a palavra secreta escolhendo letras de `A` a `Z` antes que acabem as tentativas da equipe.
* **Pré-condições:** Ao menos `2` equipes cadastradas (UC01); jogo escolhido no Hub (UC02); pacotes de temas e parâmetros definidos (**RF28**, **RF29**).
* **Fluxo Principal:**
    1. O sistema exibe a tela de passagem de turno com a equipe da vez e o botão *"Estou Pronto!"* (**RF09**, **RF24**).
    2. Após o toque, o sistema exibe a dica/tema, as lacunas da palavra oculta, o contador de tentativas restantes e a grade do *Teclado da Forca* (`48 dp × 48 dp`) (**RF15**).
    3. A cada letra tocada, o sistema revela as ocorrências em verde circular (`9999 dp`) em caso de acerto (*Hit*) ou risca a tecla em vermelho descontando `1` tentativa em caso de erro (*Miss*) (**RF15**).
    4. Ao revelar todas as letras, o sistema registra a vitória e soma `+30 pts` mais `+2 pts` por tentativa não usada (**RF27**).
    5. O jogador toca em *"Próxima Palavra"*, passando a vez à equipe seguinte (volta ao passo 1).
    6. Concluídas as palavras configuradas por equipe, o sistema exibe o resumo da partida e envia os pontos ao placar (**RF31**).
* **Fluxos Alternativos:**
    * **FA01 — Derrota:** as tentativas chegam a `0`; o sistema revela a palavra e não pontua (**RF27**).
    * **FA02 — Banco esgotado:** se todas as palavras forem usadas, o sistema exibe o card de conclusão com *"Ir para o Placar Final"* (**RF12**, **RF30**).
    * **FA03 — Sair da partida:** o Líder toca em *"Sair"* e confirma (**RF11**).
* **Pós-condições:** Pontos das equipes atualizados no placar acumulado do PG.

---

#### UC06 — Consultar e Gerenciar Placar do PG
* **Ator Principal:** Líder / Moderador do PG
* **Objetivo:** Visualizar a classificação geral ao final das rodadas e decidir o próximo passo do encontro.
* **Fluxo Principal:**
    1. O sistema ordena as equipes/jogadores em ordem decrescente de pontuação, destacando o 1º colocado com borda dourada (`color.highlight`) e ícone de coroa.
    2. O Líder pode escolher *"Escolher Outro Jogo"* (mantendo o placar) ou *"Zerar Placar do PG"*.

---

#### UC07 — Jogar Partida de Cidade Dorme (Multiplayer com Narrador por Áudio)
* **Atores:** Moderador/Anfitrião, Jogadores da Sala e Narrador do App (Áudio)
* **Referência Detalhada:** [`docs/jogos/cidade-dorme.md`](../jogos/cidade-dorme.md)
* **Objetivo:** Descobrir e eliminar os Assassinos infiltrados (objetivo da Cidade) ou eliminar cidadãos até atingir paridade numérica (objetivo dos Assassinos), com condução automática por voz clonada para que todos joguem.
* **Fluxo Principal:**
    1. No Lobby da sala, o Moderador escolhe o perfil de voz do Narrador (**Masculina** ou **Feminina**) e inicia a partida (**RF19**).
    2. Cada jogador revela secretamente seu papel (**Cidadão**, **Assassino**, **Anjo** ou **Detetive**) no próprio celular e confirma que está pronto (**RF18**).
    3. **A Noite (Tema Escuro `#11131C`):** O Narrador por áudio (no aparelho do Anfitrião) manda a cidade dormir e chama sequencialmente o **Assassino** (escolhe vítima), o **Anjo** (escolhe quem proteger) e o **Detetive** (investiga um jogador e vê silenciosamente na tela se é *Assassino* ou *Inocente*).
    4. **O Dia (Tema Claro `#FFF8F5`):** O Narrador acorda a cidade, anuncia se alguém foi eliminado ou salvo pelo Anjo e inicia o `ExpressiveTimer` de debate presencial.
    5. **Votação:** Os jogadores vivos votam secretamente pelo próprio celular em um suspeito ou em *"Pular Voto"* (**RF20**).
    6. Os passos 3 a 5 se repetem até que a Cidade elimine todos os Assassinos ou os Assassinos atinjam paridade com os inocentes vivos.

---

#### UC08 — Jogar e Apurar Rodada de Adedonha Bíblica (Multiplayer com Roleta M3)
* **Atores:** Moderador/Anfitrião e Jogadores da Sala
* **Referência Detalhada:** [`docs/jogos/adedonha-biblica.md`](../jogos/adedonha-biblica.md)
* **Objetivo:** Preencher palavras bíblicas iniciadas pela letra sorteada nas colunas criadas pelo Moderador no menor tempo possível.
* **Fluxo Principal:**
    1. No Lobby, o Moderador cria/personaliza as colunas bíblicas da partida (**RF21**).
    2. No início da rodada, a **Roleta Expressiva do Alfabeto** gira com física de mola (`motion.spring.spatial`) e trava na letra da rodada com *shape morphing* (**RF21**).
    3. Os jogadores preenchem os campos [`ExpressiveTextField`](../../src/components/ExpressiveTextField.tsx) de cada coluna; o app valida instantaneamente se cada resposta começa com a letra sorteada (**RF22**).
    4. O primeiro jogador a preencher todas as colunas válidas toca no botão Jumbo **"ADEDONHA!"**, disparando a contagem crítica final de `5 segundos` para toda a sala (**RF22**).
    5. Na **Apuração Assistida**, o app classifica automaticamente respostas únicas (`+10`), repetidas (`+5`) e vazias/inválidas (`0`); os jogadores podem tocar em **"Levantar Dúvida ✋"** em respostas suspeitas e o Moderador julga apenas se cada resposta é **Válida** ou **Inválida**, com recálculo automático da repetição na coluna (**RF23**).

---

#### UC09 — Jogar Rodada de Quem Sou Eu?
* **Ator Principal:** Jogador / Equipe da Vez
* **Referência Detalhada:** [`docs/jogos/quem-sou-eu.md`](../jogos/quem-sou-eu.md)
* **Objetivo:** Fazer o representante adivinhar o maior número de cartas temáticas (conteúdo genérico, não bíblico) a partir das dicas da equipe, com o celular na testa, antes que o cronômetro zere.
* **Pré-condições:** Ao menos `2` equipes cadastradas (UC01); jogo escolhido no Hub (UC02); pacotes temáticos de cartas e parâmetros definidos (**RF28**, **RF29**).
* **Fluxo Principal:**
    1. O sistema exibe a tela de passagem de turno com a equipe da vez e o botão *"Estou Pronto!"* (**RF09**, **RF24**).
    2. O representante toca em *"Estou Pronto!"*, posiciona o celular na testa durante a contagem de `3` segundos e o sistema exibe a primeira carta e o *Cronômetro Expressivo* (**RF10**, **RF32**).
    3. A equipe dá dicas sem dizer o nome; ao adivinhar, o representante inclina o celular para baixo e o sistema registra o acerto (`+10 pts`) e mostra a próxima carta (**RF33**, **RF34**).
    4. Ao zerar o cronômetro, o sistema exibe o resumo do turno e passa a vez à próxima equipe (volta ao passo 1) (**RF34**).
    5. Concluídas as rodadas configuradas, o sistema exibe o resumo da partida e envia os pontos ao placar (**RF31**).
* **Fluxos Alternativos:**
    * **FA01 — Passar a carta:** o representante inclina o celular para cima ou toca em *"Passar"*; o sistema mostra a próxima carta sem pontuar (**RF33**).
    * **FA02 — Gesto desativado:** com o gesto desligado nos parâmetros, acerto e passe são feitos apenas pelos botões Jumbo (**RF33**).
    * **FA03 — Banco esgotado:** o sistema exibe o card de conclusão com *"Ir para o Placar Final"* (**RF12**, **RF30**).
    * **FA04 — Sair da partida:** o Líder toca em *"Sair"* e confirma (**RF11**).
* **Pós-condições:** Pontos das equipes atualizados no placar acumulado do PG.

---

#### UC10 — Jogar Rodada de Complete o Versículo
* **Ator Principal:** Jogador / Equipe da Vez
* **Referência Detalhada:** [`docs/jogos/complete-o-versiculo.md`](../jogos/complete-o-versiculo.md)
* **Objetivo:** Completar as lacunas de passagens bíblicas famosas dentro do tempo e conhecer a referência de cada uma.
* **Pré-condições:** Ao menos `2` equipes cadastradas (UC01); jogo escolhido no Hub (UC02); pacotes de passagens e parâmetros definidos (**RF28**, **RF29**).
* **Fluxo Principal:**
    1. O sistema exibe a tela de passagem de turno com a equipe da vez, *"Passagem N de M"* e o botão *"Estou Pronto!"* (**RF09**, **RF24**).
    2. Após o toque, o sistema exibe a passagem com as lacunas numeradas, um campo de resposta por lacuna e o *Cronômetro Expressivo* (**RF10**, **RF35**).
    3. A equipe digita as respostas e toca em *"Conferir"*; o sistema valida cada lacuna ignorando acentos e maiúsculas, revela as palavras corretas, o versículo completo, a referência e a tradução (**RF36**), e soma os pontos (**RF37**).
    4. O jogador toca em *"Próxima Passagem"*, passando a vez à equipe seguinte (volta ao passo 1).
    5. Concluídas as passagens configuradas, o sistema exibe o resumo da partida e envia os pontos ao placar (**RF31**).
* **Fluxos Alternativos:**
    * **FA01 — Usar dica:** a equipe toca em *"Ver Dica"*; o sistema mostra a primeira letra e o número de letras de cada lacuna, e cada lacuna correta passa a valer `+5 pts` (**RF35**, **RF37**).
    * **FA02 — Tempo esgotado:** o cronômetro chega a `00:00`; o sistema confere as respostas como estão e revela as corretas (**RF36**).
    * **FA04 — Banco esgotado:** o sistema exibe o card de conclusão com *"Ir para o Placar Final"* (**RF12**, **RF30**).
    * **FA05 — Sair da partida:** o Líder toca em *"Sair"* e confirma (**RF11**).
* **Pós-condições:** Pontos das equipes atualizados no placar acumulado do PG.

---

#### UC11 — Conduzir Termômetro de Pedidos
* **Atores:** Líder / Moderador do PG e Participantes do Momento de Pedidos
* **Referência Detalhada:** [`docs/jogos/termometro-de-pedidos.md`](../jogos/termometro-de-pedidos.md)
* **Objetivo:** Fechar o encontro com um momento de pedidos de oração organizado, em que cada pessoa tem um tempo de fala, sem pontuação e sem registro do que foi compartilhado.
* **Pré-condições:** Dinâmica escolhida no Hub (UC02).
* **Fluxo Principal:**
    1. O Líder define os participantes, o tempo de fala por pessoa e a ordem, e toca em *"Começar"* (**RF38**).
    2. O sistema mostra a vez da pessoa e o termômetro vazio; a pessoa toca em *"Começar a falar"* e o termômetro passa a encher (**RF39**).
    3. Ao fim do tempo, o sistema sinaliza *"Tempo concluído"* sem interromper; a pessoa conclui e toca em *"Próximo"* (**RF39**).
    4. Os passos 2 e 3 se repetem até todos terem tido sua vez.
    5. O sistema mostra o resumo apenas com números, oferece o *"Momento de Oração"* e, em *"Encerrar Encontro"*, descarta a lista de nomes e volta ao Hub (**RF40**, **RNF12**).
* **Fluxos Alternativos:**
    * **FA01 — Pular a vez:** a pessoa toca em *"Pular minha vez"* e a vez passa à próxima, contando apenas no resumo anônimo (**RF39**).
    * **FA02 — Pausar:** o Líder toca em *"Pausar"* para o grupo orar ou comentar no meio da roda; o termômetro para até *"Continuar"* (**RF39**).
    * **FA03 — Modo livre:** sem nomes cadastrados, a tela mostra *"Próxima pessoa"* a cada vez (**RF38**).
* **Pós-condições:** Placar do encontro inalterado e nenhum dado do momento armazenado ou enviado.

---

#### UC12 — Jogar Partida de Desenho Relâmpago (Multiplayer em Tempo Real)
* **Atores:** Moderador/Anfitrião e Jogadores da Sala (`2` a `16` participantes)
* **Referência Detalhada:** [`docs/jogos/desenho-relampago.md`](../jogos/desenho-relampago.md)
* **Objetivo:** Desenhar palavras secretas em tempo real (com pincel livre e formas geométricas) enquanto os demais jogadores da sala acompanham no próprio celular e competem para adivinhar mais rápido.
* **Pré-condições:** Jogo escolhido no Hub (UC02); sala multiplayer criada/acessada por código PIN com pelo menos `2` jogadores (**RNF03**, **RF44**); pacotes desenháveis e parâmetros definidos no Lobby.
* **Fluxo Principal:**
    1. No Lobby, o Anfitrião configura tempo por turno (`60s`/`90s`/`120s`), rodadas (`1` a `5`) e pacotes desenháveis, e toca em *"Começar Partida!"* (**RF44**).
    2. O turno inicia: o sistema sorteia o Desenhista da vez e uma palavra inédita (**RF30**), exibindo a palavra secreta **apenas ao Desenhista** por `5 segundos` com o aviso *"Sem letras nem números"* (**RF42**, **RNF11**).
    3. Após `5 segundos`, o bloco do tema desaparece automaticamente e o `DrawingCanvas` se expande ocupando a área do tema; o Desenhista desenha em tempo real usando pincel livre, formas geométricas (*Linha*, *Retângulo*, *Círculo*, *Triângulo* — contorno ou preenchido), `4` cores, `2` espessuras, *"Desfazer"* e *"Limpar"*, podendo tocar em *"Espiar palavra"* para rever o tema por `3 segundos` (**RF41**, **RF42**).
    4. Simultaneamente, os adivinhadores visualizam o canvas expandido em modo somente leitura, conferem a categoria e digitam palpites no app; acertos são validados automaticamente sem vazar a palavra no chat e pontuam o adivinhador (`+20`/`+15`/`+10 pts`) e o Desenhista (`+10` + `+5 pts` por acerto extra) (**RF43**).
    5. Quando todos os adivinhadores acertam ou o cronômetro chega a `00:00` (**RF10**), o sistema bloqueia a folha, revela a palavra no resumo do turno e o Anfitrião avança para o próximo desenhista (volta ao passo 2).
    6. Concluídas as rodadas configuradas, o sistema exibe o Pódio Final da sala com destaques (*Campeão Geral*, *Melhor Artista*, *Olho de Águia*).
* **Fluxos Alternativos:**
    * **FA01 — Espiar palavra:** o Desenhista toca em *"Espiar palavra"* no cabeçalho e visualiza novamente o tema por `3 segundos` sem pausar o turno (**RF42**).
    * **FA02 — Banco esgotado:** se todas as palavras dos pacotes ativos forem usadas, o sistema encerra a partida graciosamente no Pódio Final (**RF12**, **RF30**).
    * **FA03 — Sair da sala:** qualquer participante toca em *"Sair"* e confirma no `ConfirmModal` (**RF11**).
* **Pós-condições:** Pódio final da sala exibido com pontuações consolidadas dos jogadores.

---

## 6. Matriz de Rastreabilidade (Requisitos × Componentes × Casos de Uso)

| Caso de Uso | Requisitos Funcionais Associados | Requisitos Não Funcionais Críticos | Componentes React Native Envolvidos (`src/components/`) |
| :--- | :--- | :--- | :--- |
| **UC01 — Configurar Equipes** | RF05, RF06, RF07, RF08 | RNF02, RNF03, RNF05, RNF07, RNF08 | `ExpressiveTextField`, `ExpressiveButton`, `GameCard` |
| **UC02 — Buscar e Selecionar Minigame** | RF01, RF02, RF03, RF04 | RNF02, RNF04, RNF07, RNF10 | `ExpressiveTextField`, `GameCard`, `ExpressiveButton` |
| **UC03 — Jogar Mímica Expressiva** | RF09, RF10, RF11, RF12, RF13, RF24, RF25, RF28, RF29, RF30, RF31 | RNF02, RNF04, RNF06, RNF07, RNF09 | `ExpressiveTimer`, `GameCard`, `ExpressiveButton` |
| **UC04 — Jogar Quiz Relâmpago** | RF09, RF10, RF11, RF12, RF14, RF24, RF26, RF28, RF29, RF30, RF31 | RNF05, RNF06, RNF07, RNF08, RNF09 | `ExpressiveTimer`, `GameCard`, `QuizOption`, `ExpressiveButton` |
| **UC05 — Jogar Jogo da Forca** | RF09, RF11, RF12, RF15, RF24, RF27, RF28, RF29, RF30, RF31 | RNF05, RNF06, RNF07, RNF08, RNF10 | `GameCard`, `LetterKey`, `ExpressiveButton` |
| **UC06 — Consultar e Gerenciar Placar** | RF16, RF17 | RNF04, RNF05, RNF07, RNF08, RNF10 | `GameCard`, `ExpressiveButton` |
| **UC07 — Jogar Cidade Dorme** | RF18, RF19, RF20 | RNF03, RNF05, RNF06, RNF08, RNF11 | `GameCard`, `ExpressiveButton`, `ExpressiveTimer`, `QuizOption` |
| **UC08 — Jogar Adedonha Bíblica** | RF21, RF22, RF23 | RNF03, RNF06, RNF07, RNF09, RNF10 | `LetterKey` / `AlphabetRoulette`, `ExpressiveTextField`, `ExpressiveTimer`, `ExpressiveButton`, `GameCard` |
| **UC09 — Jogar Quem Sou Eu?** | RF09, RF10, RF11, RF12, RF24, RF28, RF29, RF30, RF31, RF32, RF33, RF34 | RNF02, RNF04, RNF06, RNF07, RNF09 | `GameCard`, `ExpressiveTimer`, `ExpressiveButton`, `ExpressiveChip` |
| **UC10 — Jogar Complete o Versículo** | RF09, RF10, RF11, RF12, RF24, RF28, RF29, RF30, RF31, RF35, RF36, RF37 | RNF04, RNF06, RNF07, RNF08, RNF09 | `GameCard`, `ExpressiveTextField`, `ExpressiveTimer`, `ExpressiveButton`, `ExpressiveChip` |
| **UC11 — Conduzir Termômetro de Pedidos** | RF38, RF39, RF40 | RNF03, RNF06, RNF07, RNF08, RNF09, RNF12 | `GameCard`, `ExpressiveTimer` (variante termômetro), `ExpressiveButton`, `ExpressiveChip`, `ExpressiveTextField` |
| **UC12 — Jogar Desenho Relâmpago (Multiplayer)** | RF09, RF10, RF11, RF12, RF28, RF29, RF30, RF41, RF42, RF43, RF44 | RNF01, RNF02, RNF03, RNF04, RNF05, RNF06, RNF07, RNF08, RNF09, RNF10, RNF11 | `DrawingCanvas`, `ExpressiveTextField`, `ExpressiveTimer`, `GameCard`, `ExpressiveButton`, `ExpressiveChip`, `ExpressiveTag`, `ConfirmModal` |
