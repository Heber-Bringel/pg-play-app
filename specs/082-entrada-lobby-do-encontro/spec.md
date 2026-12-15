# 📋 Especificação de Funcionalidade (`spec.md`): Entrada do App — Lobby do Encontro como rota inicial

- **Branch da Feature:** `feat/231-entrada-lobby-do-encontro`
- **Criado em:** 2026-12-14
- **Status:** Em Revisão
- **Caso(s) de Uso / Requisito(s):** `UC00` (Abertura do Encontro) / `UC01` (`RF05`) / `UC02` (`RF01`, `RF02`) / `UC06` (`RF16`, `RF17`) + `RNF04`, `RNF06`, `RNF07` — Ref.: `docs/requisitos/requisitos-e-casos-de-uso-pg-play.md`
- **Issue vinculada:** `#231`
- **Protótipo (Figma):** `pg-play-app` → página [`23 · Entrada do App · Lobby do Encontro (Proposta)`](https://www.figma.com/design/gTeNyC4aTTDBoSORZBLWG3/pg-play-app?node-id=282-13)

---

## 0. Contexto e Problema

A `WelcomeScreen` existe desde a spec `026` e foi protegida contra reexibição na spec `031`, mas **ela não é a primeira tela do aplicativo**. O `src/app/_layout.tsx` declara `unstable_settings = { anchor: 'welcome' }`, e `anchor` (antigo `initialRouteName`) apenas insere a rota no histórico da pilha — quem define a tela renderizada no *cold start* é a URL inicial `/`, que resolve para `src/app/index.tsx` → **Hub de Jogos**. Não existe nenhum `Redirect` nem link para `/welcome` em `src/`.

Resultado atual: a tela de abertura e toda a animação do `WelcomeSplashOverlay` só são alcançadas pelo botão *voltar* do sistema, e o aplicativo abre direto no catálogo, sem momento de marca e sem o painel do encontro.

Esta especificação inverte a relação: o **Lobby do Encontro** passa a ser a rota inicial real (`/`) e o **Hub de Jogos** passa a `/hub`, encadeado a um splash nativo para eliminar a tela branca do *boot*.

---

## 1. Cenários de Usuário & Testes de Aceitação *(Obrigatório)*

### História de Usuário 1 — Abrir o aplicativo e cair no Lobby do Encontro (Prioridade: P1)

Como **Líder do Pequeno Grupo**, ao abrir o aplicativo, quero ver imediatamente o **Lobby do Encontro** — identidade do PG PLAY, pódio das equipes e os dois caminhos para começar — em vez de cair direto no catálogo de jogos.

**Por que esta prioridade:** É o defeito central da Issue `#231`. Sem ela, a tela de abertura permanece inacessível e o aplicativo não tem porta de entrada.

**Como testar independentemente:** Montar a rota `/` e verificar que a tela renderizada é o Lobby; acionar `handleStartGames()` e validar `router.replace('/hub')`.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o aplicativo acabou de ser aberto (*cold start*), **Quando** a rota `/` é carregada, **Então** o sistema exibe o **Lobby do Encontro** com cabeçalho de marca, saudação, pódio (ou estado de borda sem equipes) e os botões `Iniciar Jogos` e `Sala Multiplayer (PIN)`, **sem** a `ShortNavigationBar`.
2. **Dado** que o Líder está no Lobby, **Quando** toca em `Iniciar Jogos`, **Então** a ViewModel marca o encontro como iniciado na sessão e executa `router.replace('/hub')`, abrindo o catálogo de jogos.
3. **Dado** que o Líder está no Hub, Equipes ou Placar, **Quando** toca na aba **Início** da `ShortNavigationBar`, **Então** o destino é `/hub` e **nunca** o Lobby.

---

### História de Usuário 2 — Abertura contínua, sem tela branca e sem troca de fonte (Prioridade: P1)

Como **usuário em qualquer aparelho**, ao tocar no ícone do aplicativo, quero uma abertura contínua: a marca aparece imediatamente e a animação de entrada acontece sem piscar, sem fundo branco e sem o texto mudar de tipografia no meio.

**Por que esta prioridade:** Hoje o `WelcomeSplashOverlay` só começa depois do *bundle* carregar, então o usuário vê a tela branca padrão do Expo antes dele. Além disso, `useFonts(...)` em `src/app/_layout.tsx` tem o retorno ignorado, permitindo que "PG PLAY" renderize com a fonte do sistema e troque para `Plus Jakarta Sans` durante a animação.

**Como testar independentemente:** Abrir o aplicativo em *cold start* e observar a sequência; em teste, validar que `SplashScreen.hideAsync()` só é chamado quando fontes e dados estão prontos.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o aplicativo está iniciando, **Quando** o sistema operacional desenha o splash nativo, **Então** ele usa a mesma cor `color.action` e o mesmo emblema do `WelcomeSplashOverlay`, sem animação própria.
2. **Dado** que as fontes `Plus Jakarta Sans` ainda não carregaram, **Quando** o splash nativo está visível, **Então** ele **não** é escondido — a troca para o overlay só ocorre com as fontes prontas.
3. **Dado** que o splash nativo foi escondido, **Quando** o `WelcomeSplashOverlay` assume, **Então** não há quadro intermediário com fundo `color.surface`, **inclusive na faixa da barra de status**.
4. **Dado** que a preferência *reduzir movimento* do sistema está ativa, **Quando** o overlay monta, **Então** ele é dispensado imediatamente (comportamento atual preservado).

---

### História de Usuário 3 — Saudação acolhedora e independente do relógio (Prioridade: P2)

Como **Líder**, quero uma saudação fixa no topo do Lobby, sem "bom dia / boa noite", para que a tela não dependa do relógio do aparelho nem mude de texto entre um encontro e outro.

**Por que esta prioridade:** Decisão de produto registrada na Issue `#231`. Uma saudação por faixa de horário introduz regra de negócio apenas estética e quebra se o relógio do aparelho estiver incorreto.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o Lobby é exibido em qualquer horário, **Quando** a tela renderiza, **Então** o título é `"Boas-vindas ao PG!"` (`font.display`) com o apoio `"Tudo pronto para abrir o encontro."` (`font.body` em `color.onSurfaceMuted`).
2. **Dado** que o aparelho tem data/hora incorretas, **Quando** o Lobby renderiza, **Então** o texto é exatamente o mesmo — nenhuma leitura de `Date` ocorre na View ou na ViewModel.

---

### História de Usuário 4 — O Lobby não volta durante o encontro (Prioridade: P1 — regressão a proteger)

Como **Líder com o encontro em andamento**, não quero reencontrar o Lobby nem a animação de abertura ao navegar entre telas, usar o botão voltar do sistema ou abrir um *deep link*.

**Por que esta prioridade:** É a garantia conquistada na spec `031` (Issue `#93`) e que a inversão de rotas pode quebrar: com o Lobby em `/`, o antigo `router.replace('/')` de retorno passaria a apontar para o próprio Lobby, criando laço de navegação.

**Cenários de Aceitação (Dado / Quando / Então):**

1. **Dado** que o encontro já foi iniciado nesta sessão, **Quando** `/` recebe foco novamente, **Então** a ViewModel mantém `splashVisible === false` e redireciona imediatamente com `router.replace('/hub')`.
2. **Dado** que o encontro já foi iniciado, **Quando** a tela ganha foco repetidas vezes, **Então** nenhum laço de navegação ocorre (`/` → `/` é proibido).

---

### Casos de Borda (Edge Cases)

- **Placar mais lento que a animação:** se `getScoreboard()` demorar mais que os `2 s` do overlay, o usuário não deve ver dois carregamentos em sequência (overlay → texto "Preparando o Painel do Encontro...").
- **Primeiro uso:** `RF05` já grava `2` equipes padrão na primeira leitura, então o primeiro uso cai no Lobby **com pódio zerado**; o estado "0 equipes" é de borda (líder removeu todas).
- **Falha de armazenamento:** erro ao ler o placar mantém o Lobby utilizável, exibindo `ErrorStateCard` com `Tentar novamente`, sem bloquear `Iniciar Jogos`.
- **Deep link direto para `/hub`:** deve abrir o catálogo sem passar pelo Lobby e sem quebrar o botão voltar.
- **Reduzir movimento ativo:** sem animação de overlay; a transição do splash nativo para o conteúdo continua sem quadro branco.

---

## 2. Requisitos da Funcionalidade *(Obrigatório)*

### Requisitos Funcionais (`RF`)

- **`RF-01`**: O sistema deve renderizar o **Lobby do Encontro** na rota `/` e o **Hub de Jogos** na rota `/hub`, mantendo o espelhamento 1:1 entre `src/app/` e `src/view/`.
- **`RF-02`**: O sistema deve exibir um **splash nativo** (`expo-splash-screen`) com `color.action` e o emblema da marca, escondendo-o apenas quando as fontes e a primeira carga do placar estiverem concluídas.
- **`RF-03`**: O `WelcomeSplashOverlay` deve cobrir a tela inteira, **incluindo a área da barra de status**, sem faixa de `color.surface` no topo e sem aplicar o recuo de `insets.top` duas vezes.
- **`RF-04`**: O Lobby deve exibir saudação fixa `"Boas-vindas ao PG!"`, sem qualquer leitura de data/hora.
- **`RF-05`**: Toda navegação de saída do Lobby (`Iniciar Jogos`, `Sala Multiplayer (PIN)`, `Cadastrar Equipes`, `Ver placar completo`) deve usar `router.replace` e marcar o encontro como iniciado na sessão.
- **`RF-06`**: A aba **Início** da `ShortNavigationBar` deve navegar para `/hub` em todas as telas que a exibem (Hub, Equipes e Placar).
- **`RF-07`**: A tela não deve apresentar dois estados de carregamento em sequência: enquanto o placar não chega, o Lobby mantém um único indicador.
- **`RF-08`**: A interface deve utilizar exclusivamente componentes de `@/view/components/` e tokens de `@/view/theme` (`AppHeader`, `EncounterPodium`, `ExpressiveButton`, `ConfirmModal`, `ErrorStateCard`, `FeedbackBanner`, `FadeThroughView`, `WelcomeSplashOverlay`).

### Entidades de Domínio Envolvidas (`src/model/entities/`)

- **Nenhuma entidade nova.** A funcionalidade reorganiza apresentação e navegação, consumindo `Team` (`src/model/entities/team.ts`) e `Minigame` (`src/model/entities/minigame.ts`) já existentes.
- **`Minigame`**: o campo de rota (`'/quiz'`, `'/forca'`, …) deve continuar coerente após a criação de `/hub` — nenhuma rota de jogo muda nesta spec.

### Fora de Escopo

- Redesenho do `EncounterPodium`, do `AppHeader` ou de qualquer componente do Design System — o visual aprovado é o atual.
- Alteração de curvas, durações ou física das animações existentes (`WelcomeSplashOverlay` e `FadeThroughView` permanecem como estão).
- Ícone e *splash* de loja/produção com arte final — esta spec entrega a configuração, não a arte definitiva.
- Marca e linguagem institucional (`PG PLAY`, "encontro do PG"), tratadas no épico `#232`.

---

## 3. Critérios de Sucesso e Acessibilidade *(Obrigatório)*

- **`CS-01` (IHC / Acessibilidade)**: Alvos interativos com no mínimo `48 dp × 48 dp` (`64 dp` no Jumbo `Iniciar Jogos`); o overlay mantém `accessibilityRole="progressbar"` com rótulo descritivo e respeita *reduzir movimento*.
- **`CS-02` (Arquitetura MVVM)**: `npm run check` (`check-arquitetura.mjs` + `tsc` + `jest`) executa com **0 violações**, preservando o espelhamento `app/` ↔ `view/` e a navegação exclusivamente em `src/viewmodel/`.
- **`CS-03` (Continuidade visual)**: Entre o splash nativo e o conteúdo do Lobby não existe quadro com fundo branco, faixa clara na barra de status ou troca de tipografia.
- **`CS-04` (Sem regressão da spec 031)**: Depois de iniciado o encontro, nenhuma navegação reexibe o Lobby na mesma sessão, e nenhum laço `/` → `/` é possível.
- **`CS-05` (Protótipo)**: O resultado corresponde aos frames `01`, `02` e `03` da página `23` do Figma, incluindo a saudação e a ausência da `ShortNavigationBar` no Lobby.
