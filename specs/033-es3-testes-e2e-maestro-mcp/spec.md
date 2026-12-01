# 📋 Especificação de Funcionalidade (`spec.md`): Suíte de Testes E2E com Maestro MCP (Issue #17 — ES3)

- **Branch da Documentação:** `docs/033-es3-testes-e2e-maestro-mcp`
- **Criado em:** 2026-12-01
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC01`, `UC02`, `UC04`, `UC05`, `UC06` (`RF01–RF06`, `RF10–RF17`, `RF24`, `RF26–RF29`, `RNF07–RNF08`) — Ref.: `docs/qualidade-e-testes/estrategia-testes-e-iso25010.md`, `docs/harness/06-testes-e-qualidade-es3.md` e `specs/011-es3-testes-cobertura-e2e/spec.md`
- **Issue vinculada:** `#17` (`v0.2.0 — Núcleo & Jogos em 1 Celular (UC01–UC06)`)

---

## 1. Contexto, Diagnóstico Atual e Cenários de Usuário *(Obrigatório)*

### Panorama Atual Verificado (Lacunas nos Fluxos E2E Existentes)

Os 3 arquivos atuais em `e2e/` (`01-hub-e-cadastro-equipes.yaml`, `02-partida-quiz-ate-placar.yaml` e `03-partida-forca-e-reinicio.yaml`) foram criados como rascunhos iniciais e estão **desalinhados com a interface atual do aplicativo** e com a execução real via **MCP do Maestro**:

1. **Nova tela inicial (`WelcomeScreen` + `WelcomeSplashOverlay`):** o app agora inicia na rota `welcome` (`src/app/_layout.tsx` com `anchor: 'welcome'`), exibindo a animação `WelcomeSplashOverlay` seguida do Painel do Encontro (`"Iniciar Jogos"` / `"Cadastrar Equipes"` / Pódio). Os YAMLs atuais assumem abertura direta no Hub.
2. **Rótulos e navegação alterados no Hub e em Equipes:**
   - O Hub (`src/view/index.tsx`) exibe `"Jogos do Encontro"`, chips de filtro (`"Todos"`, `"1 Celular"`, `"Multi-Celular"`) e a barra inferior `ShortNavigationBar` (`"Início"`, `"Equipes"`, `"Placar"`). Os textos antigos `"Configurar Equipes"` e `"Voltar"` não existem mais nessas telas.
   - A tela de Equipes (`src/view/teams.tsx`) exibe `"Equipes do Encontro"`, campo `"Nome da Equipe"`, botão `"Adicionar Equipe"` e botão principal `"Escolher Jogo"` (não `"Configuração de Equipes"` nem `"Começar Rodada!"`).
3. **Asserções mascaradas por `optional: true`:** os fluxos `02` e `03` usam `optional: true` em passos críticos (`"Placar Geral"`, `"Nova Rodada"`, `"PG PLAY"`), permitindo falsos positivos mesmo quando a jornada não chega ao fim. Além disso, o título real do placar (`src/view/scoreboard.tsx`) é `"Ranking do Encontro"`.
4. **Validação real com MCP do Maestro (`maestro`):** o ambiente dispõe do servidor MCP do Maestro com `device_id: "chromium"` (`Chromium Web Browser`, `platform: "web"`) e visualizador em `http://127.0.0.1:9999/`, além de suporte a emuladores Android/iOS (`appId: br.edu.ifpi.pgplay`) e Maestro Cloud. Os fluxos precisam ser inspecionados (`inspect_screen` / `take_screenshot`) e executados de ponta a ponta (`run`) sem falhas nem `optional: true` em asserções obrigatórias.

---

### História de Usuário 1 — Fluxo E2E 01: Boas-Vindas, Hub com Filtros e Gestão de Equipes (Prioridade: P1)

Como **Líder do Pequeno Grupo / Avaliador(a) de ES3**, quero executar um fluxo E2E automatizado via Maestro que inicie o aplicativo com estado limpo, passe pela tela de Boas-Vindas, navegue pelo Hub de Jogos filtrando modalidades (`1 Celular`, `Multi-Celular`, `Todos`), acesse a tela de Equipes pela barra inferior, valide erro de negócio em nome inválido (`ValidationError`) e cadastre uma nova equipe com sucesso.

**Por que esta prioridade:** Protege a porta de entrada do aplicativo (`Welcome` → `Hub` → `Equipes`), os filtros de catálogo (`UC01`) e a validação real de cadastro de equipes (`UC02`), atendendo ao Fluxo 1 do Critério 7 da Issue `#17`.

**Como testar independentemente:** Executar o fluxo `01-hub-e-cadastro-equipes.yaml` via MCP do Maestro (`run`) contra o app limpo e validar todas as asserções obrigatórias sem uso de `optional: true`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o aplicativo inicia com estado limpo na tela de Boas-Vindas (`WelcomeScreen`), **Quando** o `WelcomeSplashOverlay` finaliza e o usuário toca em `"Iniciar Jogos"`, **Então** o Hub exibe `"Jogos do Encontro"` e os cards dos minigames disponíveis (incluindo `"Mímica Expressiva"`, `"Quiz Relâmpago"` e `"Jogo da Forca"`).
2. **Dado** que o usuário está no Hub, **Quando** toca no chip `"1 Celular"` e depois em `"Todos"`, **Então** o catálogo filtra os minigames sem erro e restaura a listagem completa.
3. **Dado** que o usuário toca na aba `"Equipes"` da `ShortNavigationBar`, **Quando** a tela `"Equipes do Encontro"` carrega e o usuário informa um nome inválido de 1 letra (`"A"`) e toca em `"Adicionar Equipe"`, **Então** o `PgPlayUseCases` lança `ValidationError` e a tela exibe `"Digite um nome com pelo menos 2 letras para a equipe."` sem adicionar a equipe à lista.
4. **Dado** que o usuário informa o nome válido `"Atletas de Cristo"` no campo `"Nome da Equipe"` e toca em `"Adicionar Equipe"`, **Então** `"Atletas de Cristo"` aparece na seção `"Equipes Cadastradas"` e o botão `"Escolher Jogo"` permanece habilitado, levando de volta ao Hub ao ser tocado.

---

### História de Usuário 2 — Fluxo E2E 02: Partida Completa de Quiz Relâmpago até o Ranking do Encontro (Prioridade: P1)

Como **Líder do Pequeno Grupo / Avaliador(a) de ES3**, quero executar um fluxo E2E automatizado que abra o **Quiz Relâmpago** a partir do Hub, passe pela tela de preparação (`"Estou Pronto!"`), responda todas as perguntas efetivas da partida (selecionando alternativas `A–D` e avançando entre os turnos após o feedback visual), conclua a partida e chegue ao **Ranking do Encontro** (`ScoreboardScreen`).

**Por que esta prioridade:** Valida uma jornada completa de jogo em 1 celular (`UC04` → `UC06`), incluindo máquina de fases (`pass-turn` → `playing` → `answered` → `pass-turn`/`finished`), feedback de resposta e persistência de pontuação em `AsyncStorageTeamDataSource` até o placar final.

**Como testar independentemente:** Executar o fluxo `02-partida-quiz-ate-placar.yaml` via MCP do Maestro (`run`) com estado limpo, selecionando o chip `5` (menor lote disponível, que `PgPlayUseCases.planQuizMatch` ajusta para `4` perguntas com 2 equipes — `2` por equipe) e percorrendo até `"Ranking do Encontro"`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário está no Hub com as 2 equipes padrão carregadas (`Tribo de Judá` e `Leões da Fé`), **Quando** toca em `"Quiz Relâmpago"`, **Então** a arena abre na fase `pass-turn` exibindo `"Passe o celular para:"`, `"Parâmetros da Partida"` e o botão `"Estou Pronto!"`.
2. **Dado** que o usuário seleciona `5` perguntas (ajustado por `planQuizMatch` para `4` perguntas no total, `2` por equipe) e toca em `"Estou Pronto!"`, **Quando** a pergunta `1/4` é exibida e o usuário seleciona uma alternativa (`A–D`), **Então** o banner de feedback imediato (`"Resposta Correta! (+10 pts)"` ou `"Resposta Incorreta! (0 pts)"`) e o botão `"Próxima Pergunta"` (voltando a `"Estou Pronto!"` para a equipe seguinte) ou `"Ver Resultado"` (na última pergunta) ficam visíveis.
3. **Dado** que todas as perguntas da partida foram respondidas e o usuário toca em `"Ver Resultado"`, **Quando** a tela exibe `"Quiz Relâmpago Concluído!"` e o usuário toca em `"Ir para o Placar Final"`, **Então** a tela `"Ranking do Encontro"` é exibida com a classificação das equipes.

---

### História de Usuário 3 — Fluxo E2E 03: Partida do Jogo da Forca e Reinício do Placar do PG (Prioridade: P1)

Como **Líder do Pequeno Grupo / Avaliador(a) de ES3**, quero executar um fluxo E2E automatizado que inicie o **Jogo da Forca** configurado para `1` palavra por equipe e `5` tentativas, interaja com o teclado alfabético (`A–Z`) até encerrar a rodada de cada equipe, avance até o **Ranking do Encontro** e confirme o fluxo de **"Zerar Placar do PG"** (quando houver pontuação) ou a navegação limpa de retorno ao Hub.

**Por que esta prioridade:** Valida a segunda arena interativa com teclado alfabético (`UC05`) e o fluxo crítico destrutivo protegido por modal de confirmação (`ConfirmModal`) no Placar (`UC06`), atendendo ao Fluxo 3 do Critério 7 da Issue `#17`.

**Como testar independentemente:** Executar o fluxo `03-partida-forca-e-reinicio.yaml` via MCP do Maestro (`run`) com estado limpo, verificando teclado, transição de palavra/equipe, chegada ao placar e modal de confirmação de reinício.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o usuário acessa `"Jogo da Forca"` a partir do Hub, **Quando** seleciona `5` tentativas por palavra e `1` palavra por equipe nos chips de `"Parâmetros da Partida"` e toca em `"Estou Pronto!"`, **Então** a arena entra na fase `playing` exibindo `"DICA:"`, as lacunas da palavra secreta e o teclado alfabético `A–Z`.
2. **Dado** que a equipe toca em letras do teclado alfabético até descobrir a palavra ou esgotar as tentativas, **Quando** surge `"Palavra Descoberta!"` ou `"Tentativas Esgotadas!"` e o usuário toca em `"Próxima Palavra"`, **Então** o jogo passa para a próxima equipe ou conclui a partida exibindo `"Fim da Partida da Forca!"`.
3. **Dado** que a partida da Forca finalizou e o usuário toca em `"Ir para o Placar Final"`, **Quando** a tela `"Ranking do Encontro"` é exibida com pontuação acumulada (`> 0 pts`) e o usuário toca em `"Zerar Placar do PG"` e confirma em `"Confirmar e Zerar"` no modal `"Zerar o placar do PG?"`, **Então** o placar retorna a `0 pts` e o botão `"Zerar Placar do PG"` fica desabilitado; ao tocar em `"Escolher Outro Jogo"`, o app retorna ao Hub (`"Jogos do Encontro"`).

---

### História de Usuário 4 — Execução Determinística via MCP do Maestro (Web Chromium e Mobile Android/iOS) (Prioridade: P2)

Como **Desenvolvedor(a) e Avaliador(a)**, quero validar os 3 fluxos E2E ao vivo utilizando as ferramentas do **MCP do Maestro** (`list_devices`, `inspect_screen`, `take_screenshot`, `run`), mantendo compatibilidade tanto com a execução local em **Chromium Web** (Expo Web) quanto com a execução **Mobile** (`appId: br.edu.ifpi.pgplay` em emulador Android/iOS ou Maestro Cloud).

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o servidor Expo Web (`npm run web` em `http://localhost:8081`) está ativo e o MCP do Maestro lista o dispositivo `chromium`, **Quando** executamos os fluxos via ferramenta `run` do MCP do Maestro, **Então** os 3 fluxos completam com status **PASSED** e evidências visuais (`take_screenshot`) capturadas.
2. **Dado** que os fluxos oficiais da Issue `#17` em `e2e/` (`01-hub-e-cadastro-equipes.yaml`, `02-partida-quiz-ate-placar.yaml`, `03-partida-forca-e-reinicio.yaml`) declaram `appId: br.edu.ifpi.pgplay` e `launchApp: { clearState: true }`, **Quando** o avaliador executa `maestro test e2e/` em emulador Android/iOS (ou via `e2e/web/` no Chromium pelo MCP do Maestro), **Então** a mesma sequência de passos, seletores semânticos e asserções funciona sem flakiness nem `sleep` fixo.

---

### Casos de Borda (Edge Cases)

- **Splash Screen (`WelcomeSplashOverlay`)**: a animação dura poucos segundos e desaparece sozinha; os fluxos devem usar `extendedWaitUntil` (aguardando `"Iniciar Jogos"` ficar visível) em vez de `sleep` fixo.
- **Persistência em `AsyncStorage` entre execuções (`src/di/container.ts`)**: `AsyncStorageTeamDataSource` e `AsyncStorageMatchSettingsDataSource` persistem equipes, pontuações e parâmetros localmente no dispositivo/navegador; por isso os fluxos devem iniciar com estado limpo (`launchApp: { clearState: true }` no Mobile e armazenamento limpo na Web) para partir sempre das 2 equipes padrão (`Tribo de Judá` e `Leões da Fé`) com `0 pts`.
- **Ordem aleatória ou conteúdo variável no Quiz e na Forca**:
  - No **Quiz**, os fluxos não devem depender de saber qual texto de pergunta aparece primeiro nem fixar contagem mágica sem considerar `planQuizMatch` (com 2 equipes e chip `5`, `totalQuestions` passa a `4`, alternando `pass-turn` → `playing` → `answered` a cada pergunta); devem interagir de forma resiliente com as alternativas `A–D` (via rótulo acessível ou `testID` estável) enquanto houver `"Próxima Pergunta"`, até `"Ver Resultado"`.
  - Na **Forca**, como a palavra pode variar, o fluxo deve testar letras em sequência controlada usando `repeat` enquanto `"DICA:"` estiver visível, garantindo término determinístico em vitória (`"Palavra Descoberta!"`) ou esgotamento de tentativas (`"Tentativas Esgotadas!"`), e repetir para cada equipe até `"Fim da Partida da Forca!"`.
- **Zerar Placar quando `totalPoints === 0`**: na `ScoreboardScreen`, o botão `"Zerar Placar do PG"` fica `disabled={state.totalPoints === 0}`. Para que o Fluxo 03 exercite o modal `"Zerar o placar do PG?"` de forma determinística (mesmo na hipótese de ambas as equipes esgotarem tentativas na Forca), o fluxo deve garantir pontuação prévia ou tratar explicitamente o caminho com `runFlow: { when: ... }` sem mascarar a chegada final ao Hub (`"Jogos do Encontro"`).
- **Diferença de seletor entre Web (DOM/ARIA no Chromium) e Mobile (Android/iOS)**: na inspeção via `inspect_screen` do MCP do Maestro, verificar se `accessibilityLabel`, texto visível e `testID` (`data-testid` na Web) estão presentes em todos os controles críticos (especialmente `QuizOption` e `LetterKey`).
- **Preservação do Harness MVVM**: caso seja necessário adicionar algum `testID` ou `accessibilityLabel` em componentes de `src/view/components/`, respeitar 100% das 12 Regras de Ouro (`npm run check` com 0 violações).

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)

- **`RF-E2E-01` (Fluxo 01 — Hub e Equipes):** Validar `WelcomeScreen` → `HubScreen` (filtros de modalidade) → `TeamsScreen` (erro de validação + cadastro válido + lista atualizada + retorno ao Hub).
- **`RF-E2E-02` (Fluxo 02 — Quiz até Placar):** Validar `WelcomeScreen` → `HubScreen` → `QuizScreen` (seleção de `5` perguntas / `4` efetivas via `planQuizMatch`, ciclos `pass-turn` → `playing` → `answered` até `finished`) → `ScoreboardScreen` (`"Ranking do Encontro"`).
- **`RF-E2E-03` (Fluxo 03 — Forca e Reinício do Placar):** Validar `WelcomeScreen` → `HubScreen` → `ForcaScreen` (`1` palavra, `5` tentativas, teclado `A–Z`, `word-result` → `finished`) → `ScoreboardScreen` (modal `"Zerar o placar do PG?"` → `"Confirmar e Zerar"` → retorno ao Hub).
- **`RF-E2E-04` (Validação Real com MCP do Maestro):** Inspecionar a hierarquia real de telas com `inspect_screen`, executar os fluxos com `run` no dispositivo disponível (`chromium`) e registrar evidências com `take_screenshot`.
- **`RF-E2E-05` (Determinismo e Anti-Flakiness):** Proibido usar `sleep` fixo ou `optional: true` em asserções finais de sucesso; usar `extendedWaitUntil`, `assertVisible`, `clearState: true` (mobile) / sessão limpa (web) e seletores semânticos estáveis.
- **`RF-E2E-06` (Compartilhamento de Subfluxos Maestro):** Estruturar subfluxos reutilizáveis (ex.: passar pela tela `WelcomeScreen` e executar o corpo comum de cada jornada) para evitar duplicação entre os entrypoints Mobile (`e2e/*.yaml` com `appId: br.edu.ifpi.pgplay`) e Web (`e2e/web/*.yaml` com `url: http://localhost:8081`), mantendo os 3 nomes de arquivo exigidos pela Issue `#17` na raiz de `e2e/`.

### Entidades de Domínio Envolvidas (`src/model/entities/`)

- Nenhuma entidade de domínio será criada ou alterada; os fluxos exercitam de ponta a ponta **`Minigame`**, **`Team`**, **`QuizQuestion`** e **`ForcaPuzzle`** por meio da interface real do aplicativo.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Execução Real via MCP do Maestro):** Os 3 fluxos E2E executam do início ao fim via ferramenta `run` do MCP do Maestro em `chromium` (Expo Web) com **100% de aprovação** e capturas de tela validadas.
- **`CS-02` (Conformidade com a Issue #17 / ES3):** Os 3 arquivos obrigatórios (`e2e/01-hub-e-cadastro-equipes.yaml`, `e2e/02-partida-quiz-ate-placar.yaml`, `e2e/03-partida-forca-e-reinicio.yaml`) existem, possuem sintaxe YAML válida no Maestro, declaram `appId: br.edu.ifpi.pgplay` e `launchApp: { clearState: true }`, e não possuem `optional: true` mascarando asserções finais.
- **`CS-03` (IHC / Acessibilidade):** Seletores priorizam rótulos semânticos visíveis e acessíveis (`accessibilityLabel` / texto do botão), reforçando a conformidade com `RNF07` e `RNF08`.
- **`CS-04` (Arquitetura MVVM):** `npm run check` (`check-arquitetura.mjs && check-design-system.mjs && tsc --noEmit && jest`) passa com **0 violações e 0 erros**.
