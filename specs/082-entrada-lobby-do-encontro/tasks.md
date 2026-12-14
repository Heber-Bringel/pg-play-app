# ✅ Lista de Tarefas (`tasks.md`): Entrada do App — Lobby do Encontro como rota inicial

- **Input:** `specs/082-entrada-lobby-do-encontro/spec.md` e `specs/082-entrada-lobby-do-encontro/plan.md`
- **Ordem de Execução Obrigatória:** De dentro para fora (`model` → `infra` → `usecase` → `di` → `tests` → `viewmodel` → `view` → `app`)
- **Receitas do Harness:** `/nova-tela`, `/revisar-arquitetura`, `/commit-e-pr`
- **Issue:** `#231` · **Aprovação humana:** ✅ concedida em 2026-12-14 ("pode desenvolver a issue")

---

## Fases 1 a 3 — Domínio, Infraestrutura, Use Case e DI

**Não se aplicam a esta feature.** Conforme o `plan.md` (seção 3), a entrega é de apresentação e inicialização: nenhuma entidade, contrato, `Memory*`, Use Case ou registro no `container.ts` é criado ou alterado. Registrado aqui para deixar explícito que a ausência é intencional, e não um esquecimento do fluxo SDD.

---

## Fase 4: Dependências e Assets de Inicialização
*Objetivo: ter o splash nativo disponível antes de mexer no ciclo de vida do app.*

- [x] **T001** Instalar o pacote com `npx expo install expo-splash-screen` (nunca `npm install` direto, conforme `docs/harness/03-expo-e-react-native.md`)
- [x] **T002** Exportar o emblema do Figma (página `23 · Entrada do App`, frame `00 · Splash nativo`) para `assets/images/splash-emblem.png` via `download_assets`
- [x] **T003** Configurar `app.json`: plugin `expo-splash-screen` (`image`, `imageWidth`, `resizeMode: "contain"`, `backgroundColor` correspondente a `color.action` no claro e `dark.backgroundColor` para o escuro), com comentário de rastreio na spec sobre a cor literal fora de `theme.ts`
  - **`icon` não foi configurado**: a seção "Fora de Escopo" do `spec.md` exclui arte final de loja/produção, e não existe asset de ícone `1024×1024` no projeto. Fica para a entrega de publicação.

---

## Fase 5: Testes (escritos antes da migração, devem falhar primeiro)
*Objetivo: travar o comportamento esperado antes de mover as rotas.*

- [x] **T004** `tests/hooks/useWelcomeViewModel.test.ts`: *cold start* com `splashVisible === true`; `handleStartGames()` → `router.replace('/hub')`; `handleOpenMultiplayer()` → `/hub?modality=Multi-Celular`; sessão já iniciada → `replace('/hub')` e **nenhuma** chamada a `replace('/')`
- [x] **T005** `tests/hooks/useHubViewModel.test.ts`, `useTeamsViewModel.test.ts`, `useScoreboardViewModel.test.ts`: aba **Início** e saídas navegam para `/hub`
- [x] **T006** Testes dos ViewModels de jogo (`mimica`, `quiz`, `forca`, `versiculo`, `adedonha`, `desenho`, `cidade-dorme`, `termometro`, `not-found`): sair da partida chama `router.replace('/hub')`
- [x] **T007** `tests/mocks/welcomeScreen.mock.test.tsx`: saudação `"Boas-vindas ao PG!"` presente, sem `ShortNavigationBar` e sem o segundo indicador de carregamento
- [x] **T008** `tests/components.test.tsx`: `WelcomeSplashOverlay` não soma `insets.top` sobre contêiner já recortado (`RF-03`)

---

## Fase 6: ViewModels (`src/viewmodel/`)
*Objetivo: migrar toda a navegação de saída para `/hub` em uma única passada — estados intermediários deixam o app navegando para a tela errada.*

- [x] **T009** `useWelcomeViewModel.ts`: `replace('/')` → `replace('/hub')` nas 3 ocorrências (foco, `handleStartGames`, `handleOpenMultiplayer`), eliminando o laço `/` → `/`
- [x] **T010** `useHubViewModel.ts`, `useTeamsViewModel.ts`, `useScoreboardViewModel.ts`, `useNotFoundViewModel.ts`: destinos de **Início**/saída → `/hub`
- [x] **T011** ViewModels de jogo (`useMimicaViewModel`, `useQuizViewModel`, `useForcaViewModel`, `useVersiculoViewModel`, `useAdedonhaViewModel`, `useDesenhoViewModel`, `useCidadeDormeRoomSyncViewModel`, `useTermometroViewModel`): saída de partida → `/hub`

---

## Fase 7: View e Componentes (`src/view/`)
*Objetivo: trocar as telas de lugar e aplicar as correções de conteúdo e área segura.*

- [x] **T012** Mover o catálogo: criar `src/view/hub.tsx` com o conteúdo atual de `src/view/index.tsx` (componente `HubScreen`, imports `@/` preservados)
- [x] **T013** Mover a abertura: `src/view/index.tsx` passa a conter o conteúdo de `src/view/welcome.tsx` (componente `WelcomeScreen`) e `src/view/welcome.tsx` é removido
- [x] **T014** Em `src/view/index.tsx`: adicionar a saudação fixa (`"Boas-vindas ao PG!"` em `font.display` + `"Tudo pronto para abrir o encontro."` em `font.body`/`color.onSurfaceMuted`), **sem** leitura de `Date`
- [x] **T015** Em `src/view/index.tsx`: remover o bloco `state.loading` inalcançável dentro do `ScrollView` (o `FadeThroughView` já exige `!state.loading`)
- [x] **T016** `src/view/components/welcomeSplashOverlay.tsx`: cobrir a faixa da barra de status e eliminar o `insets.top` duplicado, sem alterar durações, molas ou o atalho de *reduzir movimento*

---

## Fase 8: Rotas e Inicialização (`src/app/`)
*Objetivo: fechar o espelhamento 1:1 e encadear o splash nativo.*

- [x] **T017** Criar `src/app/hub.tsx` (2 linhas, reexportando `@/view/hub`) e remover `src/app/welcome.tsx` **junto** com `src/view/welcome.tsx` (remover um lado só reprova em `check-arquitetura.mjs`)
- [x] **T018** `src/app/index.tsx`: apontar para `@/view/index` (tela de abertura), mantendo as 2 linhas
- [x] **T019** `src/app/_layout.tsx`: `unstable_settings.anchor` → `'index'`; usar o retorno de `useFonts`; `SplashScreen.preventAutoHideAsync()` no módulo e `hideAsync()` apenas com as fontes prontas
- [x] **T020** ~~Ajustar o recorte de área segura no `_layout.tsx`~~ → **resolvido pela alternativa prevista no risco 3 do `plan.md`**: em vez de mexer no `SafeAreaView` da pilha (que afetaria todas as telas), o `WelcomeSplashOverlay` passou a usar deslocamentos negativos (`top: -insets.top`, `left`/`right`) para recuperar a faixa recortada. O `_layout.tsx` segue com `edges={['top','left','right']}` e nenhuma outra tela foi afetada.

---

## Fase 9: Verificação Arquitetural e Pull Request

- [x] **T021** Executar `npm run check` (`node scripts/check-arquitetura.mjs && tsc --noEmit && jest`) e confirmar **0 violações**
- [x] **T022** Validado pelo autor no **Expo Go** em 2026-12-14 ("testei no expo go e está bom") — validar no aplicativo rodando: *cold start* sem tela branca, sem faixa clara no topo, sem troca de fonte; `Iniciar Jogos` abrindo `/hub`; voltar do sistema não reexibindo a abertura
- [x] **T023** Commits convencionais e Pull Request via `/commit-e-pr`, vinculando `Closes #231` e `specs/082-entrada-lobby-do-encontro/`

---

## ⚠️ Pontos de atenção para a implementação

1. **T012/T013 são um movimento só.** Entre criar `hub.tsx` e remover `welcome.tsx`, o verificador acusa espelhamento quebrado — rodar `npm run check` apenas ao final da Fase 8.
2. **Nenhuma animação muda.** As Fases 7 e 8 tocam `welcomeSplashOverlay.tsx` apenas em área coberta/padding. Durações (`2000 ms`, `1700 ms`, `800 ms`, `350 ms`), molas e `FadeThroughView` permanecem idênticas.
3. **T020 é a tarefa de maior raio de alcance.** Mexer no `SafeAreaView` do `_layout` afeta todas as telas do aplicativo; se o custo se mostrar alto, a alternativa é renderizar o overlay fora da pilha, mantendo o recorte atual — decidir durante a execução e registrar no PR.
