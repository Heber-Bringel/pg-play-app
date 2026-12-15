# 📋 Especificação de Funcionalidade (`spec.md`): Atualização dos Testes E2E Maestro para Emulador do Android Studio e Separação Web (Metro)

- **Branch da Feature:** `test/091-e2e-maestro-emulador-android`
- **Criado em:** 2026-12-14
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC00`, `UC01`, `UC02`, `UC04`, `UC05`, `UC06` (`RF01`, `RF05`–`RF08`, `RF14`–`RF17`, `RF24`, `RF27`–`RF31`, `RNF01`, `RNF08`) — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md` e `docs/harness/06-testes-e-qualidade-es3.md`
- **Issue vinculada:** Evolução da suíte E2E (`#17` — Critério 7 de Engenharia de Software III)

---

## 0. Contexto e Diagnóstico da Situação Atual

Os **3 fluxos E2E existentes** (`01-hub-e-cadastro-equipes`, `02-partida-quiz-ate-placar` e `03-partida-forca-e-reinicio`) foram validados na Spec `033` exclusivamente contra o navegador Chromium Web. Com as evoluções recentes do aplicativo (Specs `082` a `088`) e a migração da execução principal para o **Emulador do Android Studio** (`appId: br.pgplay.app`), há 6 incompatibilidades concretas:

| # | Ponto Diagnosticado | Situação Atual em `e2e/` | Impacto no Emulador Android Studio / Web Metro |
| :-: | :--- | :--- | :--- |
| **1** | **Falta de isolamento entre suítes** | `e2e/` não possui `config.yaml` nem scripts dedicados separando Emulador Android e Web com Metro. | Rodar `maestro test e2e/` varre recursivamente `e2e/flows/` e `e2e/web/`, tentando executar subfluxos parciais e fluxos Web (`url:`) no emulador Android. |
| **2** | **Rota Web `/welcome` extinta (Spec `082`)** | `e2e/web/01..03-*.yaml` abrem `http://localhost:8081/welcome`. | Desde a Spec `082`, o **Lobby do Encontro** é a rota raiz `/` e o **Hub** é `/hub`; `/welcome` cai em `+not-found.tsx`. |
| **3** | **Rótulo renomeado na Arena de Quiz** | `e2e/flows/02-partida-quiz-ate-placar-steps.yaml` faz `assertVisible: "Parâmetros da Partida"`. | `src/view/quiz.tsx` exibe `"Regras da Partida"`, quebrando o Fluxo `02` em ambas as plataformas. |
| **4** | **Fusão de `accessibilityLabel` no Android (`UIAutomator`)** | Seletores buscam textos curtos do DOM Web (`"1 Celular"`, `"Equipes"`, `"Quiz Relâmpago"`, `"5"`, `"1"`, `"Pergunta .*/4"`). | No Android React Native, `Pressable`/`View` acessíveis expõem apenas o `accessibilityLabel` composto (`"Filtrar por 1 Celular"`, `"Ir para Equipes"`, `"Quiz Relâmpago. ..."`, `"5 perguntas"`, `"5 tentativas por palavra"`, `"1 palavra por equipe"`, `"Pergunta 1/4. ..."`). |
| **5** | **Comandos Maestro frágeis em tela/teclado Android** | Rolagens feitas com `swipe` de coordenadas fixas (`50%, 70%` → `50%, 20%`) e ausência de `hideKeyboard` após `inputText`. | No Emulador do Android Studio (`softwareKeyboardLayoutMode: "resize"`), o teclado virtual encobre `"Adicionar Equipe"` e `swipe` fixo falha conforme densidade/altura do AVD. |
| **6** | **Inicialização no Emulador (`expo-dev-client` vs APK)** | Entrypoints Android apenas chamam `launchApp: { clearState: true }`. | Em *Development Build* (`expo-dev-client` conectado ao Metro), `clearState: true` limpa a URL do bundler e exibe a tela inicial/modal do Dev Client se não houver reconexão via deep link ou tratamento condicional. |

> [!IMPORTANT]
> **Restrição de Escopo:** Esta especificação **apenas modifica e moderniza os 3 fluxos E2E existentes** (`01`, `02` e `03`) e sua organização de execução (Emulador Android Studio vs Web com Metro). **Nenhum novo fluxo de jogo será criado.**

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Executar os 3 fluxos existentes no Emulador do Android Studio (Prioridade: P1)

Como **Desenvolvedor(a) / Avaliador(a) de PDM e ES3**, quero executar os 3 fluxos E2E oficiais (`01-hub-e-cadastro-equipes`, `02-partida-quiz-ate-placar` e `03-partida-forca-e-reinicio`) diretamente em um **AVD do Emulador do Android Studio** (`br.pgplay.app`), utilizando comandos Maestro atualizados e compatíveis com a árvore nativa do `UIAutomator`.

**Por que esta prioridade:** Cumpre diretamente o requisito de validação mobile nativa em emulador Android exigido na disciplina, eliminando falsos negativos de teclado virtual, rolagem e `accessibilityLabel`.

**Como testar independentemente:** Com um emulador Android Studio ativo (`adb devices` / `list_devices` do Maestro MCP) e o app `br.pgplay.app` instalado, executar a suíte Android (`npm run e2e:android` / `maestro test e2e/`) e verificar aprovação `3/3` sem interferência dos arquivos de `e2e/web/` ou `e2e/flows/`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** o Emulador do Android Studio em execução com `br.pgplay.app` instalado, **Quando** o Fluxo `01` (`01-hub-e-cadastro-equipes.yaml`) inicia com estado limpo, **Então** o Maestro aguarda a transição do `WelcomeSplashOverlay` para o **Lobby do Encontro** (`/`), toca em `"Iniciar Jogos"`, valida os filtros de modalidade no Hub (`/hub`), navega pela aba `"Ir para Equipes"` / `"Equipes"`, testa a validação de nome curto (`"A"`), fecha o teclado virtual Android (`hideKeyboard`), cadastra uma nova equipe válida em ASCII, rola deterministicamente até confirmar a equipe na lista e retorna ao Hub por `"Escolher Jogo"`.
2. **Dado** o Emulador do Android Studio com estado limpo, **Quando** o Fluxo `02` (`02-partida-quiz-ate-placar.yaml`) é executado, **Então** entra no `"Quiz Relâmpago"`, valida a seção `"Regras da Partida"`, seleciona o lote mínimo de perguntas (`5` → `4` perguntas efetivas para 2 equipes), percorre a passagem de turno (`"Estou Pronto!"`) e a contagem regressiva de entrada, responde todas as perguntas selecionando alternativas via seletor compatível com `UIAutomator`, fecha o modal de feedback (`"Próxima Pergunta"` / `"Ver Resultado"`), atinge `"Quiz Relâmpago Concluído!"` e chega a `"Ranking do Encontro"`.
3. **Dado** o Emulador do Android Studio com estado limpo, **Quando** o Fluxo `03` (`03-partida-forca-e-reinicio.yaml`) é executado, **Então** localiza e abre `"Jogo da Forca"`, configura `5` tentativas por palavra e `1` palavra por equipe, inicia a partida, executa os turnos das 2 equipes interagindo com `LetterKey` (`A–Z`), avança até `"Fim da Partida da Forca!"` → `"Ranking do Encontro"`, aciona `"Zerar Placar do PG"` → `"Confirmar e Zerar"` (caso haja pontuação > `0`), confirma `0 pts no encontro` e retorna a `"Jogos do Encontro"`.

---

### História de Usuário 2 — Separar claramente a execução Web com Metro da execução em Emulador Android (Prioridade: P1)

Como **Desenvolvedor(a)**, quero comandos, configurações Maestro (`config.yaml` e `tags`) e entrypoints completamente separados entre **Testes em Emulador Android Studio** e **Testes Web com Metro**, para que rodar uma suíte nunca dispare nem quebre a outra.

**Por que esta prioridade:** Hoje `maestro test e2e/` mistura YAMLs de `appId` mobile, `url` web e subfluxos internos na mesma varredura de diretório, além de `e2e/web/` apontar para a rota `/welcome` removida.

**Como testar independentemente:**
- Executar `npm run e2e:android` (ou `maestro test e2e/`) e confirmar que apenas os 3 fluxos Android são descobertos e executados.
- Com o Metro Web ativo em `http://localhost:8081`, executar `npm run e2e:web` (ou `maestro test e2e/web/`) e confirmar que apenas os 3 fluxos Web abrem `http://localhost:8081/` e passam `3/3`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** o diretório `e2e/` configurado com `e2e/config.yaml`, **Quando** o comando `maestro test e2e/` (ou `npm run e2e:android`) é executado, **Então** o Maestro executa exclusivamente os 3 entrypoints de Emulador Android (`01`, `02`, `03`), ignorando `e2e/web/` e `e2e/flows/`.
2. **Dado** o servidor Metro Web ativo (`npx expo start --web --port 8081`) e `e2e/web/config.yaml`, **Quando** o comando `maestro test e2e/web/` (ou `npm run e2e:web`) é executado, **Então** cada fluxo Web abre `http://localhost:8081/` (rota raiz atual do Lobby do Encontro), limpa o estado local do navegador e executa os mesmos 3 cenários sem acessar comandos exclusivos de Android.
3. **Dado** um ambiente usando *Development Build* (`expo-dev-client`) com Metro para Android (`npx expo start --dev-client`), **Quando** os fluxos de emulador iniciam após `clearState: true`, **Então** a inicialização Android suporta conectar o `br.pgplay.app` ao servidor Metro do host (`10.0.2.2:8081` / `localhost:8081`) ou abrir diretamente quando compilado em APK standalone/release, sem exigir edição manual dos YAMLs.

---

### História de Usuário 3 — Modernizar comandos Maestro eliminando fragilidades de layout e animações (Prioridade: P2)

Como **Mantenedor(a) da Suíte de Qualidade**, quero substituir comandos Maestro frágeis ou obsoletos nos fluxos existentes por comandos determinísticos da versão atual do Maestro (`scrollUntilVisible`, `hideKeyboard`, `waitForAnimationToEnd`, seletores por `id` / `accessibilityLabel` multiplataforma), mantendo zero `sleep` fixo.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** telas com rolagem vertical (`HubScreen`, `TeamsScreen`, `QuizScreen`, `ForcaScreen`, `ScoreboardScreen`), **Quando** um elemento alvo estiver fora da área visível do AVD no Android Studio, **Então** o fluxo utiliza rolagem orientada a elemento (`scrollUntilVisible` no Android e fallback compatível na Web) em vez de depender apenas de um `swipe` cego de coordenadas fixas.
2. **Dado** um campo `ExpressiveTextField` focado no Android (`team-name-input`), **Quando** o texto é digitado ou apagado, **Então** o fluxo recolhe o teclado virtual (`hideKeyboard` condicionado à plataforma Android) e aguarda estabilização visual (`waitForAnimationToEnd`) antes de tocar no botão de submissão.

---

### Casos de Borda (Edge Cases)

- **Diferença entre APK Release e Expo Dev Client (`expo-dev-client`) no Emulador Android:** após `clearState: true`, uma build `release` abre direto no Lobby (`/`), enquanto uma build `debug` com `expo-dev-client` abre o launcher do Dev Client e pode exibir o modal inicial do Dev Menu; o subfluxo de bootstrap Android deve lidar com ambos os modos via variável de ambiente/condicional (`when`) sem travar.
- **Limitação de Unicode no `inputText` do Maestro Android:** o Maestro não garante caracteres acentuados em `inputText` no Android; nomes digitados no Fluxo `01` devem usar exclusivamente caracteres ASCII e respeitar a neutralidade temática do projeto.
- **Contagem regressiva pré-turno (`TurnCountdownOverlay` — `3, 2, 1`):** após tocar em `"Estou Pronto!"`, o app exibe a contagem antes de montar as opções do Quiz ou o teclado da Forca; os `extendedWaitUntil` devem cobrir com folga a duração da contagem quando `reduceMotion` estiver desativado no emulador.
- **Partida da Forca terminando com `0 pts` (2 derrotas):** no Fluxo `03`, se ambas as equipes esgotarem as 5 tentativas sem acertar a palavra sorteada, `totalPoints` será `0` e o botão `"Zerar Placar do PG"` estará legitimamente `disabled`; o bloco condicional `when: { notVisible: ".*· 0 pts no encontro" }` deve ser preservado e posicionado após rolar/verificar o resumo do placar.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)

- **`RF-01` (Preservação dos 3 Entrypoints Oficiais e Proibição de Novos Fluxos):** Manter exatamente os 3 fluxos existentes (`01-hub-e-cadastro-equipes`, `02-partida-quiz-ate-placar`, `03-partida-forca-e-reinicio`) sem criar fluxos para outros jogos. Os 3 arquivos na raiz `e2e/01-*.yaml`, `e2e/02-*.yaml` e `e2e/03-*.yaml` permanecem como entrypoints oficiais para **Emulador do Android Studio** (`appId: br.pgplay.app`).
- **`RF-02` (Isolamento via `config.yaml` e Tags Maestro):** Criar `e2e/config.yaml` (limitando `flows` aos 3 entrypoints da raiz `e2e/` com tags `android` / `emulator`) e `e2e/web/config.yaml` (limitando `flows` aos 3 entrypoints de `e2e/web/` com tags `web` / `metro`), impedindo que `maestro test e2e/` execute `e2e/web/` ou `e2e/flows/`.
- **`RF-03` (Separação de Scripts e Comandos de Execução):** Disponibilizar scripts explícitos e separados em `package.json` (ex.: `e2e:android` para Emulador Android Studio e `e2e:web` para Web com Metro) e documentar o pré-requisito de cada modo (emulador Android com APK/Dev Client vs `npm run web` com Metro) no `README.md` e na documentação de testes.
- **`RF-04` (Bootstrap Android Studio Emulator — Release e Dev Client + Metro):** Estruturar a inicialização Android (`e2e/flows/00-inicializar-android.yaml` ou equivalente chamado pelos 3 entrypoints Android) com `launchApp: { clearState: true }` e suporte opcional/condicional a *Development Build* (`expo-dev-client` via deep link `exp+pg-play-app://expo-development-client/?url=http%3A%2F%2F10.0.2.2%3A8081` ou `METRO_ANDROID_URL` e fechamento de modal inicial do Dev Client se visível).
- **`RF-05` (Atualização dos Entrypoints Web com Metro para a Rota `/`):** Atualizar `e2e/web/01-*.yaml`, `e2e/web/02-*.yaml` e `e2e/web/03-*.yaml` para abrir `http://localhost:8081/` (substituindo `/welcome` removido na Spec `082`), mantendo limpeza determinística de estado entre execuções.
- **`RF-06` (Seletores Compatíveis com Android `UIAutomator` e Web DOM):** Atualizar os seletores nos subfluxos `e2e/flows/00..03-*.yaml` para casar tanto com o `accessibilityLabel` composto do Android (`UIAutomator`) quanto com o texto/DOM da Web — incluindo:
  - Filtros do Hub (`"(Filtrar por )?1 Celular"`, `"(Filtrar por )?Multi-Celular"`, `"(Filtrar por )?Todos"`);
  - Cards de jogo (`"Mímica Expressiva.*"`, `"Quiz Relâmpago.*"`, `"Adedonha.*"`, `"Jogo da Forca.*"`);
  - Navegação inferior (`"(Ir para )?Equipes"`);
  - Seção `"Regras da Partida"` (substituindo `"Parâmetros da Partida"`) e progresso `"Pergunta .*/4.*"` no Quiz;
  - Chips de configuração do Quiz (`"5( perguntas)?"`) e da Forca (`"5( tentativas por palavra)?"`, `"1( palavra por equipe)?"`);
  - `testID` / `accessibilityLabel` de `team-name-input`, `quiz-option-A` e `letter-key-${ch}`.
- **`RF-07` (Atualização de Comandos Maestro Nativos):** Substituir `swipe` de coordenadas fixas por `scrollUntilVisible` no Android (com fallback compatível para Web quando necessário), adicionar `hideKeyboard` (`when: { platform: Android }`) após `inputText`/`eraseText` na tela de Equipes e usar `waitForAnimationToEnd` nas transições de modal/tela sem introduzir `sleep` fixo.
- **`RF-08` (Preservação Estrita da Arquitetura MVVM):** Nenhum arquivo de domínio (`model`, `usecase`, `infra`, `di`, `viewmodel`, `app`) deve ser alterado para acomodar testes; qualquer eventual ajuste de `testID` (apenas se comprovadamente indispensável na inspeção real do emulador) restringe-se exclusivamente a `src/view/` sem alterar estilos nem tokens.

### Entidades de Domínio Envolvidas (`src/model/entities/`)
- **Nenhuma entidade nova ou alterada.** Os fluxos exercitam as entidades existentes `Minigame`, `Team`, `QuizQuestion`, `ForcaPuzzle` e `MatchSettings` através da interface real do aplicativo.

### Fora de Escopo
- Criação de novos fluxos E2E para *Mímica Expressiva*, *Quem Sou Eu?*, *Complete a Frase*, *Cidade Dorme*, *Adedonha* ou *Desenho Relâmpago*.
- Alteração de regras de negócio, pontuações, rotas do `expo-router` ou tokens do Design System `PG Play Expressive`.
- Configuração de execução paga em nuvem (Maestro Cloud CI).

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (Execução no Emulador Android Studio):** Os 3 fluxos em `e2e/` (`01`, `02`, `03`) executam do início ao fim com `maestro test e2e/` (`npm run e2e:android`) em AVD do Android Studio com **100% de aprovação (`3/3 PASSED`)**.
- **`CS-02` (Isolamento entre Emulador e Web com Metro):** `maestro test e2e/` executa apenas os 3 fluxos Android (sem varrer `e2e/web/` nem `e2e/flows/`), e `maestro test e2e/web/` (`npm run e2e:web`) executa apenas os 3 fluxos Web contra o Metro em `http://localhost:8081/` com **100% de aprovação (`3/3 PASSED`)**.
- **`CS-03` (Zero Flakiness e Comandos Atualizados):** Nenhum fluxo utiliza `sleep` fixo, `optional: true` mascarando asserções finais, rota `/welcome` ou o rótulo antigo `"Parâmetros da Partida"`.
- **`CS-04` (Acessibilidade e Semântica IHC):** Todos os toques e verificações nos 3 fluxos continuam validando rótulos acessíveis (`accessibilityLabel`) e papéis semânticos compatíveis com TalkBack no Android (`RNF08`).
- **`CS-05` (Portão de Qualidade MVVM):** `npm run check` (`check-arquitetura.mjs` + `check-design-system.mjs` + `tsc --noEmit` + `jest`) executa com **0 violações e 0 erros**.
