# 🏗️ Plano de Implementação Técnica (`plan.md`): Padronizar e Aprimorar o Feedback de Erros

- **Branch:** `feat/068-ds-feedback-erros` (Fase 1) · `feat/068-ds-feedback-erros-fase-2` (Fase 2)
- **Data:** 2026-12-08
- **Especificação de Origem:** `specs/068-ds-feedback-erros/spec.md`
- **Constituição de Referência:** `.specify/memory/constitution.md`

---

## 1. Resumo Técnico

A solução padroniza todo o ciclo de erro nas 7 camadas do MVVM Sofisticado em **duas entregas revisáveis**:
1. **Domínio (`model/`):** corrige o protótipo de `DomainError` (`Object.setPrototypeOf`), adiciona códigos semânticos (`DUPLICATE_NICKNAME`, `WRONG_GAME`, `PLAYER_KICKED`), desacopla falhas de `STORAGE` de `CONNECTION` e cria os tipos puros `ErrorVisualKind` e `ErrorFieldTarget` em `src/model/entities/errorFeedback.ts` (necessário porque `scripts/check-arquitetura.mjs` permite à View fazer `import type` apenas de `@/model/entities/*`).
2. **Backend mínimo & Infra (`cloudflare/realtime-signaling/src/` e `src/infra/`):** emite `duplicate_nickname`, `wrong_game` com o nome do jogo e `player_kicked` (com encerramento de socket `4403` e HTTP `403` sem downgrade para `guest`), elimina textos técnicos/catch sem CORS, bloqueia *hijack* por apelido duplicado em `MemoryMultiplayerRoomService`, preserva `cause` + `code: 'STORAGE'` em `AsyncStorage*` e sinaliza fallback offline em `HelloAoVerseDataSource`.
3. **Design System & Apresentação (`design-system/`, `view/`, `viewmodel/`, `app/`):** cria `FeedbackBanner` (inline/contextual) e `ErrorStateCard` (tela/seção bloqueante), evolui `ExpressiveTextField` e migra todas as telas em duas fases (Fase 1: Design System + Multiplayer/#198 + Núcleo Global; Fase 2: Jogos em 1 Celular UC03–UC05 e UC09–UC11).

---

## 2. Verificação Constitucional (*Constitution Check*)

- [x] **Artigo I (SDD)**: A especificação `spec.md` está completa e validada com os requisitos `RF-01` a `RF-07` e critérios de aceitação da `#187` e `#198`.
- [x] **Artigo II (MVVM 7 Pastas)**: Todos os arquivos planejados residem apenas em `app`, `view`, `viewmodel`, `usecase`, `model`, `infra` ou `di` (além de `cloudflare/` e `design-system/` já existentes).
- [x] **Artigo II (Rotas Finas e View Burra)**: A nova rota `src/app/+not-found.tsx` terá apenas 2 linhas reexportando `src/view/+not-found.tsx`; nenhuma View importará `@/model/errors`, `expo-router`, `usecase`, `infra` ou `di`, nem conterá `try/catch`.
- [x] **Artigo II (Vocabulário)**: Nenhum arquivo, interface ou classe usa `Repository` ou `Connector` (apenas `DataSource` e `Service`).
- [x] **Artigo III (Design System)**: `FeedbackBanner`, `ErrorStateCard`, `ExpressiveTextField` e todas as telas consomem exclusivamente `useTheme()` de `@/view/theme` (sem números mágicos nem cores literais e sem `borderColor: color.error` direto em telas).
- [x] **Artigo IV (Testabilidade Offline)**: Toda infraestrutura mantém sua contraparte `Memory*` funcional em testes e offline (incluindo detecção de apelido duplicado sem *hijack*).
- [x] **Restrições do Verificador Estático (`scripts/check-arquitetura.mjs` e `scripts/check-design-system.mjs`)**:
  - `src/view/` importa tipos de erro apenas de `@/model/entities/errorFeedback` (`import type`);
  - Componentes em `src/view/components/` usam apenas export nomeado (`export const FeedbackBanner = ...`, `export const ErrorStateCard = ...`), sem `React.FC`, sem `any`, sem imports relativos;
  - Todos os estilos usam tokens (`space.*`, `border.thin`, `banner.*`, `button.minHeight`, `icon.*`, `font.*`) e botões de ação respeitam altura mínima `>= 48 dp` (`component.button.minHeight`).

---

## 3. Mapeamento de Arquivos nas 7 Camadas do MVVM

### Entrega 1 — Fase 1 (Design System + `errors.ts` + Cloudflare Mínimo + Multiplayer/`#198` + Núcleo Global)

```text
cloudflare/realtime-signaling/src/
├─ index.ts                         # Catch global retornando JSON amigável com CORS; rotas 404/500 sem jargão
├─ multiplayerRoomDO.ts             # Parse seguro de request.json(), code 'wrong_game' com nome legível do jogo, token marcado/socket 4403 + HTTP 403 'player_kicked', catch 500 sem err.message cru
├─ roomTypes.ts                     # RoomEngineError com Object.setPrototypeOf e códigos duplicate_nickname/wrong_game/player_kicked
├─ adedonhaEngine.ts                # Apelido duplicado -> code 'duplicate_nickname' + orientação acionável
├─ cidadeDormeEngine.ts             # Apelido duplicado -> code 'duplicate_nickname' + orientação acionável
└─ desenhoEngine.ts                 # Apelido duplicado -> code 'duplicate_nickname' + orientação acionável

design-system/
├─ 04-componentes/banner-de-feedback.md   # Spec do FeedbackBanner (v1.6.0)
├─ 04-componentes/card-de-erro.md         # Spec do ErrorStateCard (v1.6.0)
├─ README.md                              # Atualização para v1.6.0 (19 componentes)
└─ CHANGELOG.md                           # Registro da v1.6.0

src/
├─ model/
│  ├─ entities/
│  │  └─ errorFeedback.ts                 # NOVO: ErrorVisualKind, ErrorFieldTarget, ErrorMetadata
│  └─ errors.ts                           # Object.setPrototypeOf, códigos DUPLICATE_NICKNAME e WRONG_GAME, DataSourceError default 'UNKNOWN'
├─ infra/
│  └─ services/
│     ├─ cloudflareMultiplayerRoomService.ts # Mapeia 'duplicate_nickname'/'wrong_game', protege apelido contra TECHNICAL_JARGON_REGEX
│     └─ memoryMultiplayerRoomService.ts     # Rejeita apelido duplicado com ConflictError('DUPLICATE_NICKNAME') em Adedonha e Cidade Dorme (sem hijack) e alinha Desenho
├─ usecase/
│  ├─ adedonhaUseCases.ts                 # Valida maxLength > 20 de apelido; revisa mensagens técnicas
│  ├─ desenhoUseCases.ts                  # Revisa mensagens técnicas e acionáveis
│  └─ soundPreferenceUseCases.ts          # Substitui texto técnico ("verdadeiro ou falso") por linguagem natural
├─ viewmodel/
│  ├─ useAdedonhaViewModel.ts             # Expõe errorVisualKind/errorFieldTarget/clearError; fecha catch sem else no finalizeOnZero; mensagens acionáveis
│  ├─ useCidadeDormeLobbyViewModel.ts     # Expõe errorFieldTarget/clearError; mensagens acionáveis
│  ├─ useCidadeDormeRoomSyncViewModel.ts  # Abort real de timeout de 10s; expõe errorVisualKind/clearError; mensagens acionáveis
│  ├─ useCidadeDormeViewModel.ts          # Propaga errorVisualKind/errorFieldTarget/clearError
│  ├─ useDesenhoViewModel.ts              # Fecha 3 catch sem else; muda erro de palpite para tone 'error'; expõe errorVisualKind/errorFieldTarget/clearError
│  ├─ useTeamsViewModel.ts                # Separa fieldError (input) de error/errorVisualKind (banner global); revisa mensagens secas
│  ├─ useWelcomeViewModel.ts              # Separa actionError (reset) de error (carga) com clearActionError
│  ├─ useHubViewModel.ts                  # Desacopla erro de getScoreboard() do catálogo; separa filterError de error
│  ├─ useScoreboardViewModel.ts           # Separa actionError (reset) de error (carga) com clearActionError
│  ├─ useThemePreferenceViewModel.ts      # Adiciona clearError e retry
│  └─ useSoundPreferenceViewModel.ts      # Adiciona clearError e retry
├─ view/
│  ├─ components/
│  │  ├─ feedbackBanner.tsx               # NOVO: banner padronizado (inline, ícone, alert/assertive, animação c/ useReduceMotion, retry/dismiss/offline >= 48 dp)
│  │  ├─ errorStateCard.tsx               # NOVO: card bloqueante padronizado (ícone em destaque, título acolhedor, retry + voltar/offline)
│  │  ├─ expressiveTextField.tsx          # liveRegion="assertive" em erro, accessibilityHint/value, maxFontSizeMultiplier
│  │  ├─ multiplayerEntrySection.tsx      # Usa FeedbackBanner, errorText inline em Seu Apelido / PIN, limpa erro ao editar/trocar aba, scroll até o erro
│  │  ├─ adedonhaLobbySection.tsx         # Erro inline em Nova Coluna; FeedbackBanner quando aplicável
│  │  └─ desenhoLobbySection.tsx          # Substitui banner artesanal de categoryWarning por FeedbackBanner; explica mínimo de 2 jogadores
│  ├─ adedonha.tsx                        # Substitui banner artesanal e loading sem saída por FeedbackBanner + ação de fechar/retentar
│  ├─ cidade-dorme.tsx                    # Substitui banner artesanal e loading sem saída por FeedbackBanner + ação de fechar/retentar
│  ├─ desenho.tsx                         # Substitui banner artesanal, erro de palpite azul e loading sem saída por FeedbackBanner
│  ├─ teams.tsx                           # Usa FeedbackBanner para erros globais (com handleRetry/clearError) e ExpressiveTextField só para fieldError
│  ├─ index.tsx                           # Mantém AppHeader e ShortNavigationBar; usa ErrorStateCard / FeedbackBanner
│  ├─ welcome.tsx                         # Usa ErrorStateCard na carga e FeedbackBanner no reset sem esconder o pódio
│  ├─ scoreboard.tsx                      # Mantém AppHeader e ShortNavigationBar; usa ErrorStateCard e FeedbackBanner no reset
│  └─ +not-found.tsx                      # NOVO: tela espelhada com ErrorStateCard e botão "Voltar ao Início"
└─ app/
   ├─ _layout.tsx                         # Exibe FeedbackBanner global para themeState.error / soundState.error; exporta ErrorBoundary
   └─ +not-found.tsx                      # NOVO: rota fina de 2 linhas reexportando @/view/+not-found
```

### Entrega 2 — Fase 2 (Jogos em 1 Celular: UC03, UC04, UC05, UC09, UC10, UC11)

```text
src/
├─ model/
│  └─ datasources/
│     └─ iVerseDataSource.ts              # (ou metadado/callback opcional compatível) para sinalizar origem online vs fallback offline
├─ infra/
│  ├─ datasources/
│  │  ├─ asyncStorageTeamDataSource.ts          # Recuperação segura de JSON corrompido ou code: 'STORAGE' + cause
│  │  ├─ asyncStorageMatchSettingsDataSource.ts # Fallback seguro em falha de leitura + code: 'STORAGE' + cause
│  │  ├─ memoryGameCatalogDataSource.ts         # Degradação graciosa para catálogo local + cause + code: 'STORAGE'
│  │  ├─ memoryIbgeForcaDataSource.ts           # Mensagem acionável + cause + code: 'STORAGE'
│  │  ├─ memoryOpenContentDataSource.ts         # Mensagem acionável + cause + code: 'STORAGE'
│  │  ├─ memoryQuemSouEuDataSource.ts           # Degradação graciosa para DEFAULT_CARDS + cause
│  │  ├─ memoryVerseDataSource.ts               # Try/catch completo + cause + mensagem clara
│  │  └─ helloAoVerseDataSource.ts              # Converte TypeError/AbortError em DataSourceError('CONNECTION'); sinaliza fallback offline e tradução real
│  └─ services/
│     └─ expoSensorsTiltSensorService.ts        # Expõe callback/falha de inscrição sem engolir silenciosamente
├─ usecase/
│  ├─ pgPlayUseCases.ts                   # Validação de lista vazia em Mímica/Quiz/Forca; mensagens acionáveis
│  ├─ quemSouEuUseCases.ts                # Revisão textual acionável
│  ├─ versiculoUseCases.ts                # Validação de teamId + mensagens acionáveis
│  ├─ termometroUseCases.ts               # Limite máximo de participantes + mensagens acionáveis
│  └─ gameFeedbackUseCases.ts             # Não assumir som ligado (true) quando storage falhar; proteger promises
├─ viewmodel/
│  ├─ useMimicaViewModel.ts               # Separa setupWarning/inlineError de error fatal; pausa timer em erro; retry limpo; .catch em feedback
│  ├─ useQuizViewModel.ts                 # Fecha catch sem else em handleSelectOption; separa inlineError de fatalError; valida 0 perguntas
│  ├─ useForcaViewModel.ts                # Fecha catch sem else em handleGuessLetter; corrige handleRetry; separa inlineError de fatalError
│  ├─ useQuemSouEuViewModel.ts            # Expõe falha de sensor para UI (fallback Modo Botões); separa inlineError; limpa load/retry
│  ├─ useVersiculoViewModel.ts            # Expõe aviso offline + tradução real (offlineNotice); separa inlineError; protege reloadTeams
│  └─ useTermometroViewModel.ts           # Fecha 12 catch sem else + 2 handlers de saída; separa inlineError visível em todas as etapas; evita erro em 00:00 no background
└─ view/
   ├─ components/
   │  └─ forcaSetupSection.tsx            # Substitui warningBanner artesanal por FeedbackBanner próximo ao seletor afetado
   ├─ mimica.tsx                          # ErrorStateCard c/ saída + FeedbackBanner inline + back guard desligado em erro
   ├─ quiz.tsx                            # Corrige falso "Equipes Insuficientes", ErrorStateCard + FeedbackBanner próximo à dificuldade
   ├─ forca.tsx                           # Corrige tela em branco, ErrorStateCard (icon refresh + saída) + FeedbackBanner
   ├─ quem-sou-eu.tsx                     # FeedbackBanner visível em todas as fases + fallback Modo Botões + ErrorStateCard em carga de equipes
   ├─ versiculo.tsx                       # FeedbackBanner + aviso de modo offline + ErrorStateCard em carga de equipes
   └─ termometro.tsx                      # FeedbackBanner visível em setup/turn/summary/prayer + ErrorStateCard com "Voltar aos Jogos"
```

---

## 4. Inventário do Design System (`PG Play Expressive`)

| Elemento da Tela | Componente (`@/view/components/`) | Tokens (`@/view/theme`) |
| :--- | :--- | :--- |
| Banner de erro/aviso inline | `FeedbackBanner` (`tone="error" \| "warning"`, `kind`, `onRetry`, `onDismiss`, `onOffline`) | `component.banner.error.*`, `component.banner.warning.*`, `component.banner.radius`, `semantic.border.thin`, `semantic.space.*`, `semantic.icon.*`, `semantic.font.*`, `semantic.motion.duration.short` |
| Card de erro bloqueante | `ErrorStateCard` (`title`, `description`, `kind`, `onRetry`, `onSecondaryAction`) | `component.card.*`, `component.banner.error.*`, `semantic.space.*`, `semantic.icon.lg`, `semantic.typography.maxScale`, `component.button.minHeight` |
| Ações de recuperação (`Tentar novamente`, `Fechar`, `Continuar offline`, `Voltar aos Jogos`) | `ExpressiveButton` (`primary`, `outlined`, `tonal`, `text`, `icon`) | `component.button.minHeight` (`>= 48 dp`), `semantic.space.sm` |
| Campo com validação inline (`Seu Apelido`, `Código PIN da Sala`, `Nome da Equipe`, `Nova Coluna`) | `ExpressiveTextField` (`errorText`) | `component.input.bgError`, `component.input.borderError`, `semantic.color.error`, `semantic.typography.maxScale` |

---

## 5. Estratégia de Testes (`tests/`)

- **Testes de Componentes (`tests/components/`):**
  - `tests/components/feedbackBanner.test.tsx`: `accessibilityRole="alert"`, `accessibilityLiveRegion="assertive"`, ícone automático (`wifi-off` vs `alert-circle`), botões de ação com `minHeight >= 48`, animação `0 ms` com `useReduceMotion` ativo e tema claro/escuro.
  - `tests/components/errorStateCard.test.tsx`: título acolhedor, ícone + borda + cor, botões primário (`refresh`) e secundário (`Voltar aos Jogos` / `Continuar offline`), `useReduceMotion` e `allowFontScaling`.
  - `tests/components/expressiveTextField.test.tsx` e `tests/components/multiplayerEntryAndLobby.test.tsx`: anúncio `assertive` de `errorText`, erro inline em `"Seu Apelido"` ao tentar entrar com apelido duplicado mantendo o PIN preenchido, limpeza ao digitar ou trocar aba.
- **Testes Unitários (`tests/unit/`):**
  - `tests/unit/friendlyErrorMessages.test.ts`: assegura que `DomainError` preserva `instanceof` e códigos (`DUPLICATE_NICKNAME`, `WRONG_GAME`, `STORAGE`, `CONNECTION`), nenhum texto técnico vaza e erros em `AsyncStorage*` têm `code: 'STORAGE'` + `cause`.
  - `tests/unit/cloudflareRoomEngines.test.ts` e `tests/unit/cloudflareMultiplayerRoomService.test.ts`: testa `duplicate_nickname` nos 3 jogos, apelido contendo termo técnico (`"api"`), `wrong_game` citando o nome do jogo e `MemoryMultiplayerRoomService` rejeitando duplicata sem *hijack*.
- **Testes de ViewModels & Telas (`tests/hooks/` e `tests/mocks/`):**
  - Fase 1: `useAdedonhaViewModel.test.ts`, `useCidadeDormeViewModel.test.ts`, `useCidadeDormeSubViewModels.test.ts`, `useDesenhoViewModel.test.ts`, `useTeamsViewModel.test.ts`, `useWelcomeViewModel.test.ts`, `useHubViewModel.test.ts`, `useScoreboardViewModel.test.ts`, `useThemePreferenceViewModel.test.ts`, `useSoundPreferenceViewModel.test.ts`, mais respectivos `tests/mocks/*Screen.mock.test.tsx`.
  - Fase 2: `useMimicaViewModel.test.ts`, `useQuizViewModel.test.ts`, `useForcaViewModel.test.ts`, `useQuemSouEuViewModel.test.ts`, `useVersiculoViewModel.test.ts`, `useTermometroViewModel.test.ts` e respectivos `tests/mocks/*Screen.mock.test.tsx`.
