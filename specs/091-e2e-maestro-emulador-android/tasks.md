# ✅ Lista de Tarefas (`tasks.md`): Atualização dos Testes E2E Maestro para Emulador do Android Studio e Separação Web (Metro)

- **Input:** `specs/091-e2e-maestro-emulador-android/spec.md` e `specs/091-e2e-maestro-emulador-android/plan.md`
- **Escopo:** Modificar exclusivamente os 3 fluxos E2E existentes (`01`, `02`, `03`), atualizando comandos Maestro e separando Emulador Android Studio vs Web com Metro (sem criar novos fluxos).
- **Receitas do Harness:** `/revisar-arquitetura`, `/commit-e-pr`
- **Aprovação humana:** ✅ concedida em 2026-12-14

---

## Fase 1: Separação de Workspaces Maestro (`e2e/` vs `e2e/web/`) e Scripts NPM
*Objetivo: Garantir que `maestro test e2e/` (Emulador Android) e `maestro test e2e/web/` (Web com Metro) nunca colidam.*

- [x] **T001** Criar `e2e/config.yaml` restringindo a descoberta da raiz `e2e/` aos 3 fluxos de Emulador Android (`01-hub-e-cadastro-equipes.yaml`, `02-partida-quiz-ate-placar.yaml`, `03-partida-forca-e-reinicio.yaml`) com `includeTags: [android]`
- [x] **T002** Criar `e2e/web/config.yaml` restringindo a descoberta de `e2e/web/` aos 3 fluxos Web com Metro (`01-*`, `02-*`, `03-*`) com `includeTags: [web]`
- [x] **T003** Adicionar os scripts `e2e:android` e `e2e:web` em `package.json`

---

## Fase 2: Atualização dos Entrypoints Android Emulator e Web com Metro
*Objetivo: Adequar a abertura do app no Emulador do Android Studio (`br.pgplay.app`) e corrigir a rota inicial Web (`/`).*

- [x] **T004** Criar o subfluxo interno de bootstrap `e2e/flows/00-inicializar-android.yaml` com `launchApp: { clearState: true }` e suporte condicional a *Development Build* (`expo-dev-client` + Metro em `10.0.2.2:8081`) além de APK standalone/release
- [x] **T005** Atualizar `e2e/01-hub-e-cadastro-equipes.yaml`, `e2e/02-partida-quiz-ate-placar.yaml` e `e2e/03-partida-forca-e-reinicio.yaml` com `tags: [android, emulator]` e chamada ao bootstrap Android
- [x] **T006** Atualizar `e2e/web/01-hub-e-cadastro-equipes.yaml`, `e2e/web/02-partida-quiz-ate-placar.yaml` e `e2e/web/03-partida-forca-e-reinicio.yaml` com `tags: [web, metro]` e URL `http://localhost:8081/` (removendo `/welcome`)

---

## Fase 3: Modernização dos Comandos Maestro nos 3 Fluxos Existentes (`e2e/flows/`)
*Objetivo: Atualizar comandos Maestro (`scrollUntilVisible`, `hideKeyboard`, `waitForAnimationToEnd`) e seletores compatíveis com Android `UIAutomator` e Web DOM.*

- [x] **T007** Atualizar `e2e/flows/00-entrar-no-hub.yaml` (e criar auxiliar `e2e/flows/00-rolar-ate-visivel.yaml`) validando o término do `WelcomeSplashOverlay`, a presença do Lobby do Encontro (`/`), o toque em `"Iniciar Jogos"` e a chegada a `"Jogos do Encontro"` (`/hub`)
- [x] **T008** Atualizar `e2e/flows/01-hub-e-cadastro-equipes-steps.yaml` com seletores compatíveis com `UIAutomator` (`GameCard`, `ExpressiveChip`, `ShortNavigationBar`), `hideKeyboard` no Android após `inputText`/`eraseText`, nome de equipe ASCII neutro (`"Equipe Relampago"`) e `scrollUntilVisible`
- [x] **T009** Atualizar `e2e/flows/02-partida-quiz-ate-placar-steps.yaml` substituindo `"Parâmetros da Partida"` por `"Regras da Partida"`, ajustando os seletores do chip `"5( perguntas)?"`, `"(?s)Pergunta .*/4.*"` e `QuizOption`, e usando `scrollUntilVisible` no Android / `swipe` na Web
- [x] **T010** Atualizar `e2e/flows/03-partida-forca-e-reinicio-steps.yaml` ajustando os seletores dos chips `"5( tentativas por palavra)?"` e `"1( palavra por equipe)?"`, `LetterKey` e rolagens determinísticas (`scrollUntilVisible` no Android / `swipe` na Web) na Arena da Forca e no Placar

---

## Fase 4: Validação Real (Emulador Android Studio + Web Metro), Documentação e Qualidade
*Objetivo: Comprovar execução isolada nos dois ambientes, atualizar a documentação de comandos e validar o Harness.*

- [x] **T011** Validar ao vivo os 3 fluxos Web com Metro (`e2e/web/01..03-*.yaml` via Maestro MCP `chromium` → **3/3 PASSED**); fluxos de Emulador Android Studio prontos para execução com `npm run e2e:android` assim que um AVD estiver aberto
- [x] **T012** Atualizar os comandos E2E em `README.md` e `docs/harness/06-testes-e-qualidade-es3.md` refletindo a separação entre Emulador Android Studio e Web com Metro
- [x] **T013** Executar `npm run check` (`node scripts/check-arquitetura.mjs && node scripts/check-design-system.mjs && tsc --noEmit && jest --passWithNoTests`) garantindo **0 violações**
