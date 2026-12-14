# 🏗️ Plano de Implementação Técnica (`plan.md`): Entrada do App — Lobby do Encontro como rota inicial

- **Branch:** `feat/231-entrada-lobby-do-encontro`
- **Data:** 2026-12-14
- **Especificação de Origem:** `specs/082-entrada-lobby-do-encontro/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`
- **Issue:** `#231` · **Protótipo:** Figma `pg-play-app`, página `23 · Entrada do App · Lobby do Encontro`

---

## 1. Resumo Técnico

A solução **não cria nenhuma camada nova de domínio**: é uma reorganização de rotas, uma correção de ciclo de vida de inicialização e um ajuste de conteúdo na View. A tela de abertura (hoje `src/view/welcome.tsx`) passa a ocupar `src/view/index.tsx` (rota `/`), e o catálogo (hoje `src/view/index.tsx`) passa a `src/view/hub.tsx` (rota `/hub`), preservando o espelhamento 1:1 exigido pelo **Artigo II**. O `src/app/_layout.tsx` passa a coordenar o `expo-splash-screen`, só escondendo o splash nativo quando as fontes estiverem carregadas, e o `WelcomeSplashOverlay` passa a desenhar por baixo da barra de status. Toda a navegação continua exclusivamente em `src/viewmodel/`.

### Decisão de vocabulário (registrada)

O protótipo chama a tela de **"Lobby do Encontro"**, mas **o código manterá o nome `Welcome`** (`useWelcomeViewModel`, `WelcomeScreen`, `WelcomeSplashOverlay`). Motivo: `Lobby` já significa *sala de espera multiplayer* no projeto (`adedonhaLobbySection`, `desenhoLobbySection`, `cidadeDormeLobbySection`, `RF44`). Reusar o termo para a abertura criaria ambiguidade permanente no vocabulário canônico do **Artigo II**. "Lobby do Encontro" fica como nome de produto/protótipo; `Welcome` fica como nome técnico.

### Achado que amplia o escopo da Issue #231

A varredura encontrou **14 chamadas `router.replace('/')`** espalhadas por ViewModels de jogos e telas (`useAdedonhaViewModel`, `useCidadeDormeRoomSyncViewModel`, `useDesenhoViewModel`, `useForcaViewModel`, `useMimicaViewModel`, `useQuizViewModel`, `useVersiculoViewModel`, `useTermometroViewModel`, `useTeamsViewModel`, `useScoreboardViewModel`, `useNotFoundViewModel` e `useWelcomeViewModel`). Todas significam **"sair e voltar ao Hub"**. Com o Lobby ocupando `/`, cada uma passaria a levar o jogador de volta à tela de abertura no meio do encontro — e, no caso do `useWelcomeViewModel`, criaria laço `/` → `/`. **Todas devem migrar para `/hub` nesta mesma entrega**; não há como fatiar sem deixar o aplicativo inconsistente.

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: `spec.md` completo, com `RF-01`–`RF-08`, 4 histórias priorizadas, casos de borda e `CS-01`–`CS-05`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos ficam em `app`, `view`, `viewmodel`; nenhuma pasta nova.
- [x] **Artigo II (Rotas Finas e View Burra)**: `src/app/index.tsx` e `src/app/hub.tsx` continuam com 2 linhas; `expo-router` permanece apenas em `src/viewmodel/` e `_layout.tsx`.
- [x] **Artigo II (Espelhamento 1:1)**: `src/app/index.tsx` ↔ `src/view/index.tsx` e `src/app/hub.tsx` ↔ `src/view/hub.tsx`; `welcome.tsx` é removido **dos dois lados simultaneamente** (remover só um lado reprova em `check-arquitetura.mjs:807-844`).
- [x] **Artigo II (Vocabulário)**: Nenhum uso de `Repository` ou `Connector`.
- [x] **Artigo III (Design System)**: Sem token novo e sem componente novo; a saudação usa `font.display`, `font.body`, `color.onSurface` e `color.onSurfaceMuted` já existentes.
- [x] **Artigo IV (Testabilidade Offline)**: Nenhuma dependência nova de `src/infra/`; o container permanece intacto.

> **Exceção declarada ao Artigo III:** o splash **nativo** é configurado em `app.json`, fora de `src/view/theme.ts`, e exige a cor literal correspondente a `color.action` no modo claro (`#5B21B6`, primitivo `purple-600`). O `check-arquitetura.mjs` restringe cores literais a `src/`, então `app.json` não viola a regra; ainda assim a tarefa exige comentário de rastreio na spec para que o valor seja atualizado junto com o token.

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

```text
src/
├─ model/                                  # SEM ALTERAÇÃO
├─ infra/                                  # SEM ALTERAÇÃO
├─ usecase/                                # SEM ALTERAÇÃO
├─ di/                                     # SEM ALTERAÇÃO
├─ viewmodel/
│  ├─ useWelcomeViewModel.ts               # replace('/')->('/hub'); replace('/?modality=')->('/hub?modality=')
│  ├─ useHubViewModel.ts                   # handleSelectNav('games') -> '/hub'
│  ├─ useTeamsViewModel.ts                 # 2 ocorrências -> '/hub'
│  ├─ useScoreboardViewModel.ts            # 2 ocorrências -> '/hub'
│  ├─ useNotFoundViewModel.ts              # -> '/hub'
│  ├─ useMimicaViewModel.ts                # saída de jogo -> '/hub'
│  ├─ useQuizViewModel.ts                  # saída de jogo -> '/hub'
│  ├─ useForcaViewModel.ts                 # saída de jogo -> '/hub'
│  ├─ useVersiculoViewModel.ts             # saída de jogo -> '/hub'
│  ├─ useAdedonhaViewModel.ts              # saída de jogo -> '/hub'
│  ├─ useDesenhoViewModel.ts               # saída de jogo -> '/hub'
│  ├─ useCidadeDormeRoomSyncViewModel.ts   # saída de sala -> '/hub'
│  └─ useTermometroViewModel.ts            # 2 ocorrências -> '/hub' (jogo sai na Issue #239)
├─ view/
│  ├─ index.tsx                            # PASSA A SER a tela de abertura (conteúdo de welcome.tsx)
│  │                                       #   + saudação fixa "Boas-vindas ao PG!"
│  │                                       #   + remoção do bloco state.loading inalcançável
│  ├─ hub.tsx                              # NOVO: conteúdo atual de view/index.tsx (catálogo)
│  ├─ welcome.tsx                          # REMOVIDO (conteúdo migrado para index.tsx)
│  └─ components/
│     └─ welcomeSplashOverlay.tsx          # cobre a barra de status; remove insets.top duplicado
└─ app/
   ├─ index.tsx                            # rota fina -> @/view/index (abertura)
   ├─ hub.tsx                              # NOVO: rota fina -> @/view/hub
   ├─ welcome.tsx                          # REMOVIDO
   └─ _layout.tsx                          # anchor: 'index'; useFonts com retorno usado;
                                           #   SplashScreen.preventAutoHideAsync/hideAsync;
                                           #   SafeAreaView deixa de recortar o topo da pilha
```

### Arquivos fora de `src/`

```text
app.json                                   # plugin expo-splash-screen + icon + backgroundColor
package.json                               # expo-splash-screen (npx expo install)
assets/images/splash-emblem.png            # emblema exportado da página 23 do Figma
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens Semânticos (`@/view/theme`) |
| :--- | :--- | :--- |
| Cabeçalho de marca, som e tema | `AppHeader` (sem alteração) | `color.surface`, `color.onSurface`, `space.md` |
| Saudação do encontro (**novo texto**) | — (texto direto na tela) | `font.display`, `font.body`, `color.onSurface`, `color.onSurfaceMuted`, `space.xs` |
| Pódio do encontro | `EncounterPodium` (sem alteração) | `color.highlightContainer`, `color.highlightBorder`, `radius.xl` |
| Estado sem equipes | `ExpressiveButton` (`variant="tonal"`, `icon="plus"`) | `color.actionContainer`, `color.onActionContainer`, `radius.lg` |
| Ação principal | `ExpressiveButton` (`variant="primaryJumbo"`, `icon="play-circle"`) | `color.action`, `color.onAction`, `button.jumbo.height` (`64 dp`) |
| Ação secundária | `ExpressiveButton` (`variant="tonal"`, `icon="cellphone-link"`) | `color.actionContainer`, `radius.full` |
| Erros de carga e de ação | `ErrorStateCard`, `FeedbackBanner` | `color.error`, `color.errorContainer` |
| Confirmação de zerar placar | `ConfirmModal` | `color.surfaceContainer`, `radius.xl` |
| Transição de entrada | `FadeThroughView` (sem alteração) | `motion.duration.medium` |
| Abertura animada | `WelcomeSplashOverlay` (**correção de área segura**) | `component.splash.*`, `color.action`, `color.onAction` |

> **Nenhum token ou componente novo é necessário.** O único ajuste no Design System é de *layout* (área coberta pelo overlay), não de valores.

---

## 5. Estratégia de Testes (`tests/`)

- **ViewModel de abertura (`tests/hooks/useWelcomeViewModel.test.ts`)**
  - *cold start*: `splashVisible === true` e nenhum redirecionamento.
  - `handleStartGames()` → `router.replace('/hub')` e sessão marcada.
  - `handleOpenMultiplayer()` → `router.replace('/hub?modality=Multi-Celular')`.
  - Sessão já iniciada: `splashVisible === false` + `replace('/hub')`, **nunca** `replace('/')`.
- **ViewModels de navegação (`useHubViewModel`, `useTeamsViewModel`, `useScoreboardViewModel`, `useNotFoundViewModel`)**
  - `handleSelectNav('games')` e saídas apontam para `/hub`.
- **ViewModels de jogo (`mimica`, `quiz`, `forca`, `versiculo`, `adedonha`, `desenho`, `cidade-dorme`)**
  - Ação de sair da partida chama `router.replace('/hub')` — um caso por ViewModel, reaproveitando os testes existentes.
- **Telas (`tests/mocks/welcomeScreen.mock.test.tsx`)**
  - Saudação `"Boas-vindas ao PG!"` presente; ausência de `ShortNavigationBar`; ausência do segundo indicador de carregamento.
- **Overlay (`tests/components.test.tsx`)**
  - O overlay não aplica `insets.top` sobre um contêiner já recortado (regressão do `RF-03`).
- **Verificação final**: `npm run check` com 0 violações.

---

## 6. Sequenciamento e Riscos

1. **A troca de rotas é atômica.** Renomear telas, criar `/hub` e atualizar as 14 navegações precisam entrar na mesma tarefa lógica; estados intermediários deixam o aplicativo navegando para a tela errada.
2. **Risco de laço de navegação.** `useWelcomeViewModel` redireciona dentro de `useFocusEffect`; se o destino continuar `'/'`, o foco dispara redirecionamento para a própria rota indefinidamente. Teste dedicado cobre isso (`CS-04`).
3. **Risco de área segura.** Mover o recorte do topo para fora da pilha afeta **todas** as telas, não só a abertura. A tarefa deve conferir visualmente Hub, Equipes e Placar após a mudança, e manter `edges={['left','right']}` + recorte por tela onde já existe `useSafeAreaInsetsSafe`.
4. **Risco de asset.** O `expo-splash-screen` exige imagem PNG; o emblema será exportado da página `23` do Figma. Sem o asset, o plugin cai no fundo liso — aceitável como *fallback*, mas não é o alvo.
5. **Compatibilidade com a Issue #239.** `useTermometroViewModel` entra na migração de rota mesmo sabendo que o jogo será removido: enquanto existir, não pode navegar para a tela errada.
